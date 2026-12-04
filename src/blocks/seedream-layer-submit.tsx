import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { apiGet, apiPost } from '@/lib/api-client';
import { localizeNotice } from '@/lib/localized-notice';
import { seedreamLayerizeSubmissionEnabled } from '@/lib/seedream-workflow-flags';
import { m } from '@/paraglide/messages.js';
import { OwnedLayerReview } from '@/blocks/seedream-layer-review';
import { ImageUploader } from '@/components/image-uploader';

type Quote = { credits: number; version: string; quoteToken: string };
type Pending = {
  id: string;
  input: Record<string, unknown>;
  quote?: Quote;
  taskId?: string;
  submitted?: boolean;
};
export function SeedreamLayerSubmit() {
  const { data: session } = useSession();
  const [image, setImage] = useState('');
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('auto_1.5K');
  const [maxImages, setMaxImages] = useState(6);
  const [ocr, setOcr] = useState(true);
  const [pending, setPending] = useState<Pending>();
  const [message, setMessage] = useState('');
  const userId = session?.user?.id;
  const key = userId ? `layer-task:${userId}` : '';
  const currentKey = useRef(key);
  currentKey.current = key;
  const previews = useMemo(
    () =>
      Array.isArray(pending?.input.imageUrls)
        ? pending.input.imageUrls.filter(
            (url): url is string => typeof url === 'string'
          )
        : [],
    [pending?.input.imageUrls]
  );
  useEffect(() => {
    setPending(undefined);
    setMessage('');
    setImage('');
    if (!key) return;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (
        (saved?.taskId || saved?.id) &&
        saved?.input?.operation === 'layerize'
      ) {
        setPending(saved);
        setPrompt(String(saved.input.prompt || ''));
        setSize(String(saved.input.size || 'auto_1.5K'));
        setMaxImages(saved.input.maxImages === 15 ? 15 : 6);
        setOcr(saved.input.recognizeText === true);
      }
    } catch {
      /* no saved task */
    }
  }, [key]);
  const save = (value: Pending | undefined) => {
    if (currentKey.current !== key) return;
    if (key) {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    }
    setPending(value);
  };
  const quote = useMutation({
    mutationFn: async () => {
      const value: Pending = {
        id: crypto.randomUUID(),
        input: {
          model: 'seedream-5.5',
          operation: 'layerize',
          prompt,
          imageUrls: [image],
          size,
          maxImages,
          recognizeText: ocr,
          outputCount: 1,
          outputFormat: 'png',
        },
      };
      const quoted = await apiPost<Quote>('/api/studio/quote', {
        ...value.input,
        clientIntentId: value.id,
      });
      if (currentKey.current !== key) return;
      save({ ...value, quote: quoted });
      setMessage('');
    },
    onError: (e: Error) => setMessage(e.message),
  });
  const submit = useMutation({
    mutationFn: async () => {
      if (!pending) return;
      // Refresh the signature for the same intent after a lost response/reload.
      const quoted = await apiPost<Quote>('/api/studio/quote', {
        ...pending.input,
        clientIntentId: pending.id,
      });
      if (currentKey.current !== key) return;
      if (quoted.credits !== pending.quote?.credits) {
        save({ ...pending, quote: quoted });
        throw new Error(m['workflow.layer_submit.changed']());
      }
      save({ ...pending, quote: quoted, submitted: true });
      const task = await apiPost<{ id: string }>('/api/studio/run', {
        ...pending.input,
        clientIntentId: pending.id,
        quoteToken: quoted.quoteToken,
        confirmedCredits: quoted.credits,
        pricingVersion: quoted.version,
      });
      save({ ...pending, quote: quoted, submitted: true, taskId: task.id });
      setMessage('');
    },
    onError: (e: Error) => setMessage(e.message),
  });
  const task = useQuery({
    queryKey: ['layer-submit-task', userId, pending?.taskId],
    enabled: Boolean(userId && pending?.taskId),
    queryFn: () =>
      apiGet<{ status: string; costCredits: number; errorMessage?: string }>(
        `/api/images/${encodeURIComponent(pending!.taskId!)}`
      ),
    refetchInterval: (q) =>
      ['success', 'failed', 'canceled'].includes(q.state.data?.status || '')
        ? false
        : 4000,
    retry: 1,
  });
  if (!seedreamLayerizeSubmissionEnabled) return null;
  const terminal = ['success', 'failed', 'canceled'].includes(
    task.data?.status || ''
  );
  const busy = quote.isPending || submit.isPending;
  return (
    <section
      className="mx-auto my-8 w-full max-w-6xl px-4"
      aria-labelledby="layer-submit-title"
    >
      <div className="bg-card overflow-hidden rounded-2xl border border-cyan-300/25">
        <header className="border-border border-b px-6 py-5">
          <h2 id="layer-submit-title" className="text-2xl font-semibold">
            {m['workflow.layer_submit.title']()}
          </h2>
          <p className="text-muted-foreground mt-2 max-w-3xl text-sm">
            {m['workflow.layer_submit.description']()}
          </p>
        </header>
        {!userId ? (
          <div className="p-6">
            <Link href="/sign-in" className="text-primary underline">
              {m['workflow.layer_submit.signin']()}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <fieldset
              disabled={busy || Boolean(pending)}
              className="min-w-0 space-y-4 disabled:opacity-60"
            >
              <ImageUploader
                key={userId}
                privateUpload
                defaultPreviews={previews}
                copy={{
                  previewAlt: m['tools.matcha_filter.uploader_preview_alt'](),
                  replaceImage: m['tools.matcha_filter.uploader_replace'](),
                  uploading: m['tools.matcha_filter.uploader_uploading'](),
                  failed: m['tools.matcha_filter.uploader_failed'](),
                  removeImage: m['tools.matcha_filter.uploader_remove'](),
                  upload: m['tools.matcha_filter.uploader_upload'](),
                  maxSize: (size) =>
                    m['tools.matcha_filter.uploader_max_size']({ size }),
                }}
                maxImages={1}
                maxSizeMB={10}
                title={m['workflow.layer_submit.upload']()}
                onChange={(items) =>
                  setImage(
                    items.find((i) => i.status === 'uploaded')?.url || ''
                  )
                }
              />
              <label className="block text-sm">
                {m['workflow.layer_submit.instructions']()}
                <textarea
                  className="border-border bg-background mt-2 min-h-24 w-full rounded-lg border p-3"
                  maxLength={4000}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="text-sm">
                  {m['workflow.layer_submit.size']()}
                  <select
                    className="border-border bg-background mt-2 w-full rounded-lg border p-3"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                  >
                    <option value="auto_1K">1K</option>
                    <option value="auto_1.5K">1.5K</option>
                    <option value="auto_2K">2K</option>
                  </select>
                </label>
                <label className="text-sm">
                  {m['workflow.layer_submit.limit']()}
                  <select
                    className="border-border bg-background mt-2 w-full rounded-lg border p-3"
                    value={maxImages}
                    onChange={(e) => setMaxImages(Number(e.target.value))}
                  >
                    <option value={6}>6</option>
                    <option value={15}>15</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={ocr}
                  onChange={(e) => setOcr(e.target.checked)}
                />
                {m['workflow.layer_submit.ocr']()}
              </label>
            </fieldset>
            <div className="bg-background/70 flex min-w-0 flex-col justify-center gap-4 rounded-xl p-5">
              <p className="text-muted-foreground text-sm">
                {m['workflow.layer_submit.billing']()}
              </p>
              {!pending ? (
                <button
                  type="button"
                  className="bg-primary text-primary-foreground rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
                  disabled={!image || busy}
                  onClick={() => quote.mutate()}
                >
                  {m['workflow.layer_submit.quote']()}
                </button>
              ) : (
                <>
                  <p className="text-sm">
                    {m['workflow.layer_submit.reserved']()}{' '}
                    <strong className="text-primary block text-4xl">
                      {pending.quote?.credits}
                    </strong>
                  </p>
                  {!pending.taskId ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        className="bg-primary text-primary-foreground rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
                        onClick={() => submit.mutate()}
                      >
                        {busy
                          ? m['workflow.layer_submit.submitting']()
                          : m['workflow.layer_submit.confirm']()}
                      </button>
                      <p className="text-muted-foreground text-xs">
                        {m['workflow.layer_submit.retry']()}
                      </p>
                    </>
                  ) : (
                    <>
                      <p role="status">
                        {task.data?.status === 'success'
                          ? m['workflow.layer_submit.done']()
                          : terminal
                            ? m['workflow.layer_submit.failed']()
                            : m['workflow.layer_submit.processing']()}
                      </p>
                      {terminal && (
                        <p>
                          {m['workflow.layer_submit.charged']()}{' '}
                          <strong>{task.data?.costCredits}</strong>
                        </p>
                      )}
                    </>
                  )}
                  {(!pending.submitted || terminal) && !submit.isPending && (
                    <button
                      type="button"
                      className="self-start text-sm underline"
                      onClick={() => save(undefined)}
                    >
                      {m['workflow.layer_submit.new']()}
                    </button>
                  )}
                </>
              )}
              {(message || task.error) && (
                <p role="alert" className="text-sm text-red-400">
                  {localizeNotice(
                    message || task.error?.message,
                    undefined,
                    'error'
                  )}
                </p>
              )}
              <p className="text-muted-foreground text-xs leading-relaxed">
                {m['workflow.layer_submit.note']()}
              </p>
            </div>
          </div>
        )}
      </div>
      {userId && pending?.taskId && task.data?.status === 'success' && (
        <OwnedLayerReview key={pending.taskId} taskId={pending.taskId} />
      )}
    </section>
  );
}
