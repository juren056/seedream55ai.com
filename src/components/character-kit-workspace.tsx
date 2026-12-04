import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import { apiGet, apiGetBlob, apiPost } from '@/lib/api-client';
import { claimLocalArtworkExport } from '@/lib/artwork-download';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { createEmptyStudioState } from '@/lib/creative-canvas';
import type { GenerationQuote } from '@/lib/generation-quote';
import {
  executeImageKit,
  KitTaskFailed,
  type CharacterKitState,
} from '@/lib/image-kit';
import { boundedLayerZip } from '@/lib/layer-export';
import { transparentInstruction } from '@/lib/transparent-image';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';
import { ImageUploader } from '@/components/image-uploader';

const poses = ['wave', 'celebrate', 'think', 'sleep'] as const;
export type CharacterKitCopy = Record<
  | 'title'
  | 'notice'
  | 'quote'
  | 'run'
  | 'resume'
  | 'download'
  | 'use'
  | 'busy'
  | 'error'
  | 'total'
  | 'saved'
  | 'wave'
  | 'celebrate'
  | 'think'
  | 'sleep',
  string
>;
/** Existing upload, quote/run, project and authenticated download services; no new charging endpoint. */
export function CharacterKitWorkspace({
  copy,
  initialSource,
  emptyPreview,
  onBusyChange,
}: {
  copy: CharacterKitCopy;
  initialSource?: string;
  emptyPreview?: ReactNode;
  onBusyChange?: (busy: boolean) => void;
}) {
  useEffect(() => {
    trackWorkflowEvent('workflow_open', { workflow: 'character_set' });
    return () =>
      trackWorkflowEvent('workflow_exit', { workflow: 'character_set' });
  }, []);
  const [sourceUrl, setSourceUrl] = useState(initialSource || '');
  const [kit, setKit] = useState<CharacterKitState>();
  const [projectId, setProjectId] = useState('');
  const currentProject = useRef('');
  const restored = useRef(false);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('characterProject');
    if (id && /^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
      currentProject.current = id;
      setProjectId(id);
    }
  }, []);
  const project = useQuery({
    queryKey: ['character-kit-project', projectId],
    enabled: Boolean(projectId),
    queryFn: () =>
      apiGet<{ state: { characterKit?: CharacterKitState } }>(
        `/api/studio/projects/${encodeURIComponent(projectId)}`
      ),
  });
  useEffect(() => {
    if (!restored.current && project.data?.state.characterKit) {
      restored.current = true;
      setKit(project.data.state.characterKit);
      setSourceUrl(project.data.state.characterKit.sourceUrl);
    }
  }, [project.data]);
  const input = (scene: string) => ({
    model: 'seedream-5.5',
    operation: 'edit',
    prompt: `Create one sticker of the original authorized character in Image 1. Pose: ${scene}. Preserve its recognizable design and colors; consistency must be reviewed. ${transparentInstruction}`,
    imageUrls: [sourceUrl],
    size: 'auto_1K',
    outputFormat: 'png',
    outputCount: 1,
  });
  async function persist(next: CharacterKitState) {
    if (currentProject.current && !restored.current)
      throw new Error(copy.error);
    const result = await apiPost<{ id: string }>('/api/studio/projects', {
      id: currentProject.current || undefined,
      title: copy.title,
      state: { ...createEmptyStudioState(), characterKit: next },
    });
    currentProject.current = result.id;
    restored.current = true;
    setProjectId(result.id);
    setKit(next);
    const url = new URL(location.href);
    url.searchParams.set('characterProject', result.id);
    history.replaceState(null, '', url);
  }
  const quote = useMutation({
    onError: () =>
      trackWorkflowEvent('workflow_error', { workflow: 'character_set' }),
    mutationFn: async () => {
      const jobs: CharacterKitState['jobs'] = [];
      for (const scene of poses) {
        if (jobs.length)
          await new Promise((resolve) => setTimeout(resolve, 600));
        const price = await apiPost<GenerationQuote>(
          '/api/studio/quote',
          input(scene)
        );
        const previous =
          kit?.sourceUrl === sourceUrl
            ? kit.jobs.find((job) => job.scene === scene)
            : undefined;
        jobs.push(
          previous && previous.status !== 'failed'
            ? { ...previous, credits: price.credits, version: price.version }
            : {
                scene,
                intent: crypto.randomUUID(),
                credits: price.credits,
                version: price.version,
                status: 'ready',
              }
        );
      }
      return { sourceUrl, signature: sourceUrl, jobs };
    },
    onSuccess: setKit,
  });
  const run = useMutation({
    onError: () =>
      trackWorkflowEvent('workflow_error', { workflow: 'character_set' }),
    mutationFn: async () => {
      if (!kit || kit.sourceUrl !== sourceUrl) throw new Error(copy.error);
      await persist(kit);
      await executeImageKit(kit, {
        submit: (job) =>
          apiPost<{ id: string }>('/api/studio/run', {
            ...input(job.scene),
            clientIntentId: job.intent,
            confirmedCredits: job.credits,
            pricingVersion: job.version,
          }),
        result: async (id) => {
          for (let attempt = 0; attempt < 90; attempt++) {
            const task = await apiGet<{
              status: string;
              images?: Array<{ imageUrl?: string }>;
            }>(`/api/images/${encodeURIComponent(id)}`);
            if (task.status === 'failed')
              throw new KitTaskFailed('Confirmed failure');
            if (task.status === 'success' && task.images?.[0]?.imageUrl)
              return task.images[0].imageUrl;
            await new Promise((resolve) => setTimeout(resolve, 2000));
          }
          throw new Error('Task requires reconciliation');
        },
        changed: (next) =>
          persist({
            ...next,
            sourceUrl,
            jobs: next.jobs as CharacterKitState['jobs'],
          }),
      });
    },
  });
  const download = useMutation({
    onError: () =>
      trackWorkflowEvent('workflow_export_failed', {
        workflow: 'character_set',
        format: 'zip',
      }),
    mutationFn: async () => {
      const files: Array<{ name: string; bytes: Uint8Array }> = [];
      for (const job of kit?.jobs || [])
        if (job.status === 'success' && job.taskId) {
          if (files.length)
            await new Promise((resolve) => setTimeout(resolve, 800));
          await apiGet(
            `/api/images/${encodeURIComponent(job.taskId)}/download?verifyAlpha=1`
          );
          const blob = await apiGetBlob(
            `/api/images/${encodeURIComponent(job.taskId)}/preview`
          );
          files.push({
            name: `layers/${job.scene}.png`,
            bytes: new Uint8Array(await blob.arrayBuffer()),
          });
        }
      if (!files.length) throw new Error(copy.error);
      const url = URL.createObjectURL(
        new Blob([boundedLayerZip(files)], { type: 'application/zip' })
      );
      const link = document.createElement('a');
      link.href = url;
      await claimLocalArtworkExport();
      link.download = 'character-stickers.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackWorkflowEvent('workflow_export', {
        workflow: 'character_set',
        count: files.length,
        format: 'zip',
      });
    },
  });
  const busy = quote.isPending || run.isPending || download.isPending;
  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);
  if (projectId && !restored.current)
    return (
      <p role="status">
        {project.isError || (project.data && !project.data.state.characterKit)
          ? copy.error
          : copy.busy}
      </p>
    );
  return (
    <section
      className="bg-card my-8 space-y-4 rounded-2xl border p-5"
      aria-label={copy.title}
    >
      <h2 className="text-xl font-semibold">{copy.title}</h2>
      <p className="text-muted-foreground text-sm">{copy.notice}</p>
      <div
        className={emptyPreview && !kit ? 'home-character-layout' : undefined}
      >
        <div>
          <fieldset disabled={busy}>
            <ImageUploader
              key={projectId || 'new'}
              maxImages={1}
              defaultPreviews={sourceUrl ? [sourceUrl] : undefined}
              onChange={(items) => {
                const url =
                  items.find((item) => item.status === 'uploaded')?.url || '';
                if (url !== sourceUrl) {
                  setSourceUrl(url);
                  setKit(undefined);
                }
              }}
            />
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-lg border px-4 py-2"
              disabled={!sourceUrl || busy}
              onClick={() => quote.mutate()}
            >
              {copy.quote}
            </button>
            <button
              className="bg-primary text-primary-foreground rounded-lg px-4 py-2"
              disabled={!kit || kit.sourceUrl !== sourceUrl || busy}
              onClick={() => run.mutate()}
            >
              {busy
                ? copy.busy
                : kit?.jobs.some((job) => job.taskId)
                  ? copy.resume
                  : copy.run}
            </button>
            <button
              className="rounded-lg border px-4 py-2"
              disabled={
                busy || !kit?.jobs.some((job) => job.status === 'success')
              }
              onClick={() => download.mutate()}
            >
              {copy.download}
            </button>
          </div>
        </div>
        {!kit && emptyPreview}
      </div>
      {kit && (
        <>
          <p>
            {copy.total}:{' '}
            {kit.jobs
              .filter((job) => !job.taskId && job.status !== 'success')
              .reduce((sum, job) => sum + job.credits, 0)}{' '}
            credits
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {kit.jobs.map((job) => (
              <article key={job.scene} className="rounded-lg border p-3">
                <h3>
                  {copy[job.scene]} · {job.credits} credits
                </h3>
                <p className="text-xs">{job.status}</p>
                {job.status === 'success' && job.url && (
                  <>
                    <img
                      src={job.url}
                      alt={copy[job.scene]}
                      className="mt-2 aspect-square w-full rounded object-contain"
                    />
                    <button
                      className="mt-2 underline"
                      onClick={() =>
                        prepareBananaGenerator({
                          model: 'seedream-5.5',
                          mode: 'edit',
                          prompt: '',
                          imageUrls: [job.url!],
                        })
                      }
                    >
                      {copy.use}
                    </button>
                  </>
                )}
              </article>
            ))}
          </div>
        </>
      )}
      {projectId && <p className="text-xs">{copy.saved}</p>}
      {(quote.isError ||
        run.isError ||
        download.isError ||
        project.isError) && <p role="alert">{copy.error}</p>}
    </section>
  );
}
