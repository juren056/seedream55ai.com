import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { MAGI2_RATIOS } from '@/config/magi2';
import { apiGet, apiPost } from '@/lib/api-client';
import {
  ImageUploader,
  type ImageUploaderValue,
} from '@/components/image-uploader';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type Task = {
  id: string;
  model?: string;
  status: string;
  images?: { imageUrl?: string }[];
  videos?: { videoUrl?: string }[];
  errorMessage?: string;
};
type Quote = { credits: number; version: string; quoteToken: string };
type Availability = { id?: string; configured: boolean; enabled: boolean };
export function ModelLaunchWorkspace({
  video,
  prompt,
  onPromptChange,
  example,
}: {
  video: boolean;
  prompt: string;
  onPromptChange: (text: string) => void;
  example?: { src: string; title: string };
}) {
  const { data: session } = useSession();
  const [variant, setVariant] = useState('flare');
  const [operation, setOperation] = useState(video ? 'edit' : 'generate');
  const [size, setSize] = useState('square_hd');
  const [quality, setQuality] = useState('low');
  const [duration, setDuration] = useState(5);
  const [ratio, setRatio] = useState('16:9');
  const [audio, setAudio] = useState(true);
  const [images, setImages] = useState<ImageUploaderValue[]>([]);
  const [taskId, setTaskId] = useState<string>();
  const [quoted, setQuoted] = useState<{
    input: string;
    intent: string;
    quote: Quote;
  }>();
  const lock = useRef(false);
  const model = video ? 'magi-2' : `gpt-image-2.6-${variant}`;
  const path = video ? '/magi-2' : '/gpt-image-2-6';
  const storageKey = session?.user
    ? `model-launch:${session.user.id}:${path}`
    : '';
  useEffect(() => {
    setTaskId(undefined);
    if (!storageKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (
        typeof saved?.id === 'string' &&
        /^[a-zA-Z0-9_-]{1,100}$/.test(saved.id)
      )
        setTaskId(saved.id);
    } catch {
      /* Storage is optional. */
    }
  }, [storageKey]);
  const availability = useQuery({
    queryKey: ['launch-availability', video],
    queryFn: () => apiGet<Availability | Availability[]>('/api/model-launch'),
  });
  const availabilityData = availability.data;
  const available: Availability | undefined = Array.isArray(availabilityData)
    ? (availabilityData as Availability[]).find((item) => item.id === model)
    : (availabilityData as Availability | undefined);
  const ready = available?.configured && available.enabled;
  const task = useQuery({
    queryKey: ['launch-task', video, taskId, session?.user.id],
    queryFn: () => apiGet<Task>(`/api/model-launch/${taskId}`),
    enabled: Boolean(taskId && session?.user),
    refetchInterval: (query) =>
      ['success', 'failed', 'canceled'].includes(query.state.data?.status || '')
        ? false
        : 2500,
  });
  const busy = Boolean(
    taskId &&
    !task.isError &&
    !['success', 'failed', 'canceled'].includes(task.data?.status || '')
  );
  const input = useMemo(
    () => ({
      model,
      operation,
      prompt,
      imageUrls:
        operation === 'edit'
          ? images
              .filter((item) => item.status === 'uploaded' && item.url)
              .map((item) => item.url!)
          : [],
      ...(video
        ? { duration, aspectRatio: ratio, generateAudio: audio }
        : { size, quality, outputFormat: 'png', outputCount: 1 }),
    }),
    [
      model,
      operation,
      prompt,
      images,
      video,
      duration,
      ratio,
      audio,
      size,
      quality,
    ]
  );
  const serialized = JSON.stringify(input);
  const currentQuote = quoted?.input === serialized ? quoted : undefined;
  const quoteMutation = useMutation({
    mutationFn: async () => {
      const intent = crypto.randomUUID();
      const quote = await apiPost<Quote>('/api/model-launch', {
        ...input,
        clientIntentId: intent,
        action: 'quote',
      });
      return { input: serialized, intent, quote };
    },
    onSuccess: setQuoted,
  });
  const runMutation = useMutation({
    mutationFn: async () => {
      if (!currentQuote || lock.current)
        throw new Error('Review the current quote first');
      lock.current = true;
      try {
        return await apiPost<Task>('/api/model-launch', {
          ...input,
          clientIntentId: currentQuote.intent,
          quoteToken: currentQuote.quote.quoteToken,
          action: 'run',
        });
      } finally {
        lock.current = false;
      }
    },
    onSuccess: (result) => {
      setTaskId(result.id);
      try {
        if (storageKey)
          localStorage.setItem(storageKey, JSON.stringify({ id: result.id }));
      } catch {
        /* server history remains available */
      }
    },
  });
  const working = busy || runMutation.isPending;
  const valid =
    prompt.trim() &&
    (operation !== 'edit' || input.imageUrls.length > 0) &&
    !images.some((item) => item.status === 'uploading');
  const output = video
    ? task.data?.videos?.[0]?.videoUrl
    : task.data?.images?.[0]?.imageUrl;
  const error = runMutation.error || quoteMutation.error || task.error;
  const reset = () => {
    setTaskId(undefined);
    setQuoted(undefined);
    runMutation.reset();
    quoteMutation.reset();
    try {
      if (storageKey) localStorage.removeItem(storageKey);
    } catch {
      /* optional */
    }
  };
  return (
    <section
      id="model-workspace"
      aria-label={
        video ? 'MAGI-2 video workspace' : 'GPT Image 2.6 image workspace'
      }
      className="bg-card scroll-mt-24 overflow-hidden rounded-2xl border lg:grid lg:grid-cols-[1fr_1fr]"
    >
      <div className="min-w-0 space-y-5 p-5 sm:p-8">
        <h2 className="text-xl font-semibold">
          {video ? 'Create your video' : 'Create or edit an image'}
        </h2>
        <fieldset disabled={working} className="space-y-5 disabled:opacity-60">
          <div className="flex flex-wrap gap-2">
            {['generate', 'edit'].map((mode) => (
              <Button
                key={mode}
                variant={operation === mode ? 'default' : 'outline'}
                aria-pressed={operation === mode}
                onClick={() => setOperation(mode)}
              >
                {video
                  ? mode === 'generate'
                    ? 'Text to video'
                    : 'Image to video'
                  : mode === 'generate'
                    ? 'Generate'
                    : 'Edit a photo'}
              </Button>
            ))}
          </div>
          {!video && (
            <label className="block text-sm">
              Version
              <select
                className="bg-background mt-2 block min-h-11 w-full rounded-lg border px-3"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
              >
                <option value="flare">Flare</option>
                <option value="sunburst">Sunburst</option>
              </select>
            </label>
          )}
          {operation === 'edit' && session?.user && (
            <ImageUploader
              allowMultiple
              maxImages={video ? 2 : 4}
              maxSizeMB={10}
              title={
                video
                  ? 'First frame, then optional last frame'
                  : 'Reference images'
              }
              onChange={setImages}
            />
          )}
          {operation === 'edit' && !session?.user && (
            <p className="text-muted-foreground text-sm">
              Sign in to upload reference images.
            </p>
          )}
          <label htmlFor="model-prompt" className="block text-sm font-medium">
            Your prompt
          </label>
          <Textarea
            id="model-prompt"
            value={prompt}
            maxLength={video ? 15000 : 4000}
            onChange={(e) => onPromptChange(e.target.value)}
            className="min-h-36 text-base"
            placeholder={
              video
                ? 'Describe motion, camera movement and sound…'
                : 'Describe what to create or change…'
            }
          />
          <div className="grid grid-cols-2 gap-4">
            {video ? (
              <>
                <label className="text-sm">
                  Duration (seconds)
                  <input
                    className="bg-background mt-2 min-h-11 w-full rounded-lg border px-3"
                    type="number"
                    min={4}
                    max={30}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                  />
                </label>
                <label className="text-sm">
                  {operation === 'edit'
                    ? 'From the first frame'
                    : 'Aspect ratio'}
                  <select
                    disabled={operation === 'edit'}
                    className="bg-background mt-2 min-h-11 w-full rounded-lg border px-3"
                    value={ratio}
                    onChange={(e) => setRatio(e.target.value)}
                  >
                    {MAGI2_RATIOS.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="text-sm">
                  Shape
                  <select
                    className="bg-background mt-2 min-h-11 w-full rounded-lg border px-3"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                  >
                    <option value="square_hd">Square</option>
                    <option value="landscape_4_3">Landscape</option>
                    <option value="portrait_4_3">Portrait</option>
                  </select>
                </label>
                <label className="text-sm">
                  Quality
                  <select
                    className="bg-background mt-2 min-h-11 w-full rounded-lg border px-3"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                  >
                    {['low', 'medium', 'high'].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          {video ? (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={audio}
                onChange={(e) => setAudio(e.target.checked)}
              />
              Generate sound · 1080p
            </label>
          ) : (
            <p className="text-muted-foreground text-xs">
              One PNG image · low reasoning. GIF and SVG examples are available
              below; these output modes are not enabled in this workspace.
            </p>
          )}
        </fieldset>
        {!ready && (
          <p
            role="status"
            className="text-muted-foreground rounded-xl border p-3 text-sm"
          >
            {availability.isError
              ? 'Availability could not be checked. Please try again.'
              : 'Generation is awaiting activation. You can prepare your prompt and explore the examples.'}
          </p>
        )}
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error.message}
          </p>
        )}
        {!session?.user ? (
          <Link
            href={`/sign-in?callbackUrl=${encodeURIComponent(path)}`}
            className="text-primary inline-flex min-h-11 items-center underline"
          >
            Sign in to continue →
          </Link>
        ) : (
          <div className="space-y-3">
            <Button
              disabled={!valid || working || quoteMutation.isPending}
              onClick={() => quoteMutation.mutate()}
              variant="outline"
            >
              {quoteMutation.isPending
                ? 'Checking cost…'
                : 'Review credit cost'}
            </Button>
            {currentQuote && (
              <div className="flex flex-wrap items-center gap-4">
                <strong>{currentQuote.quote.credits} credits</strong>
                <Button
                  disabled={!ready || working || !valid}
                  onClick={() => runMutation.mutate()}
                >
                  {working
                    ? 'Processing…'
                    : video
                      ? 'Generate video'
                      : 'Generate image'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
      <div
        className="bg-muted/20 flex min-h-80 min-w-0 flex-col justify-center gap-5 border-t p-5 sm:p-8 lg:border-t-0 lg:border-l"
        aria-live="polite"
      >
        {output && task.data?.status === 'success' ? (
          <>
            {video ? (
              <video
                src={output}
                controls
                playsInline
                preload="metadata"
                className="max-h-96 w-full rounded-xl"
              />
            ) : (
              <img
                src={output}
                alt="Your generated result"
                className="max-h-96 w-full rounded-xl object-contain"
              />
            )}
            <a
              className="text-primary underline"
              href={
                video
                  ? `/api/media-tools/magi-2-download?id=${encodeURIComponent(taskId!)}`
                  : `/api/images/${taskId}/download`
              }
            >
              Download {video ? 'video' : 'image'}
            </a>
            <Button variant="outline" onClick={reset}>
              Create another
            </Button>
          </>
        ) : (
          <>
            {example && !taskId && !working && (
              <figure className="bg-card overflow-hidden rounded-xl border">
                <img
                  src={example.src}
                  alt={example.title}
                  width={800}
                  height={500}
                  className="bg-muted/40 aspect-[16/10] w-full object-contain"
                />
                <figcaption className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <span>Official example · {example.title}</span>
                  <a href="#model-examples" className="text-primary underline">
                    Explore examples
                  </a>
                </figcaption>
              </figure>
            )}
            <h3 className="text-xl font-semibold">
              {working
                ? task.data?.status === 'pending'
                  ? 'Your task is waiting'
                  : 'Your task is processing'
                : task.data?.status === 'failed'
                  ? 'Generation could not finish'
                  : 'Your result appears here'}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {working
                ? task.data?.errorMessage ||
                  'You can leave this page and return. Your task is saved in your account.'
                : task.data?.errorMessage ||
                  'Choose your settings, review the credit cost, then generate. Selecting a prompt never starts a paid task.'}
            </p>
            {taskId && !working && (
              <Button variant="outline" onClick={reset}>
                Prepare a new task
              </Button>
            )}
          </>
        )}
        <Link
          href="/settings/assets"
          className="text-muted-foreground text-sm underline"
        >
          View saved creations
        </Link>
      </div>
    </section>
  );
}
