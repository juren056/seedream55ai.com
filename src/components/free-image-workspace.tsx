import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  ImagePlus,
  LoaderCircle,
  ShieldCheck,
  X,
} from 'lucide-react';

import { trackFunnelEvent } from '@/lib/analytics-events';
import {
  DEFAULT_IMAGE_SETTINGS,
  localImagesZip,
  processLocalImages,
  validateLocalFiles,
  type FreeToolId,
  type ImageSettings,
  type LocalResult,
} from '@/lib/free-image-tools';
import type { FreeToolsCopy } from '@/blocks/free-tools-copy';
import { Button } from '@/components/ui/button';

type Result = LocalResult & { url: string };
const bytes = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(2)} MB`
    : `${(n / 1000).toFixed(1)} KB`;
export function FreeImageWorkspace({
  id,
  copy,
  note,
}: {
  id: FreeToolId;
  copy: FreeToolsCopy;
  note: string;
}) {
  const [files, setFiles] = useState<File[]>([]),
    [previews, setPreviews] = useState<string[]>([]),
    [settings, setSettings] = useState<ImageSettings>({
      ...DEFAULT_IMAGE_SETTINGS,
      format: id.includes('compress') || id === 'webp-to-jpg' ? 'jpeg' : 'png',
      scale: id === 'circle-crop-image' ? 1 : DEFAULT_IMAGE_SETTINGS.scale,
      columns:
        id === 'color-palette-from-image' ? 5 : DEFAULT_IMAGE_SETTINGS.columns,
      width: id === 'sticker-maker' ? 512 : DEFAULT_IMAGE_SETTINGS.width,
    }),
    [results, setResults] = useState<Result[]>([]),
    [error, setError] = useState(''),
    [copiedColor, setCopiedColor] = useState(''),
    [progress, setProgress] = useState<number | null>(null),
    [dirty, setDirty] = useState(false),
    [zipping, setZipping] = useState(false),
    [drag, setDrag] = useState(false);
  const abort = useRef<AbortController | null>(null),
    input = useRef<HTMLInputElement>(null),
    urls = useRef<string[]>([]),
    busy = progress !== null;
  useEffect(() => {
    trackFunnelEvent('free_tool_view', { tool: id });
  }, [id]);
  useEffect(() => {
    const list = files.map((f) => URL.createObjectURL(f));
    setPreviews(list);
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  useEffect(
    () => () => {
      abort.current?.abort();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    []
  );
  const clearResults = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setResults([]);
    setCopiedColor('');
  };
  const add = (list: FileList | File[]) => {
    if (busy) return;
    try {
      const next = [...files, ...Array.from(list)];
      validateLocalFiles(next);
      setFiles(next);
      setError('');
      setDirty(true);
    } catch {
      setError(copy.error);
    }
  };
  const update = <K extends keyof ImageSettings>(
    key: K,
    value: ImageSettings[K]
  ) => {
    setSettings((s) => ({ ...s, [key]: value }));
    setDirty(true);
  };
  const move = (index: number, delta: number) => {
    const next = [...files];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setFiles(next);
    setDirty(true);
  };
  const run = async () => {
    if (busy) return;
    const controller = new AbortController();
    abort.current = controller;
    setProgress(0);
    setError('');
    clearResults();
    trackFunnelEvent('free_tool_start', { tool: id, count: files.length });
    try {
      const output = await processLocalImages(
        id,
        files,
        settings,
        setProgress,
        controller.signal
      );
      if (controller.signal.aborted) return;
      const items = output.map((r) => ({
        ...r,
        url: URL.createObjectURL(r.blob),
      }));
      urls.current = items.map((r) => r.url);
      setResults(items);
      setDirty(false);
      trackFunnelEvent('free_tool_success', { tool: id, count: items.length });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setError(
          e instanceof Error && e.message === 'count' ? copy.count : copy.error
        );
    } finally {
      setProgress(null);
    }
  };
  const downloadZip = async () => {
    setZipping(true);
    try {
      const blob = await localImagesZip(results),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = `${id}.zip`;
      a.click();
      trackFunnelEvent('free_tool_download', {
        tool: id,
        count: results.length,
        format: 'zip',
      });
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError(copy.error);
    } finally {
      setZipping(false);
    }
  };
  const number = (
    key: keyof ImageSettings,
    label: string,
    min: number,
    max: number,
    step = 1
  ) => (
    <label className="grid gap-2 text-sm">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={settings[key] as number}
        onChange={(e) => update(key, Number(e.target.value))}
        className="bg-background min-h-11 min-w-0 rounded-lg border px-3"
      />
    </label>
  );
  const range = (
    key: keyof ImageSettings,
    label: string,
    min: number,
    max: number,
    step: number
  ) => (
    <label className="grid gap-3 text-sm">
      <span className="flex justify-between gap-2">
        {label}
        <output className="text-muted-foreground tabular-nums">
          {Math.round(Number(settings[key]) * 100)}%
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key] as number}
        onChange={(e) => update(key, Number(e.target.value))}
        className="min-h-8 w-full accent-current"
      />
    </label>
  );
  return (
    <section
      className="ft-workspace bg-card overflow-hidden rounded-2xl border"
      aria-label={copy.settings}
    >
      <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 p-5 sm:p-7">
          <h2 className="mb-4 text-lg font-semibold">{copy.settingsIntro}</h2>
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              add(e.dataTransfer.files);
            }}
            className={`flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60 ${drag ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/60'}`}
          >
            <ImagePlus className="text-primary size-8" aria-hidden="true" />
            <span className="font-semibold">{copy.choose}</span>
            <span className="text-muted-foreground text-xs">
              {id === 'webp-to-jpg' ? 'WebP' : 'PNG · JPG · WebP'}
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept={
              id === 'webp-to-jpg'
                ? 'image/webp'
                : 'image/png,image/jpeg,image/webp'
            }
            multiple
            className="sr-only"
            aria-label={copy.choose}
            disabled={busy}
            onChange={(e) => {
              if (e.target.files) add(e.target.files);
              e.target.value = '';
            }}
          />
          <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
            {copy.limits}
          </p>
          {files.length > 0 && (
            <ol
              className="mt-5 max-h-64 space-y-2 overflow-y-auto"
              aria-label={copy.choose}
            >
              {files.map((file, index) => (
                <li
                  key={`${index}-${file.name}`}
                  className="flex items-center gap-2 rounded-lg border p-2"
                >
                  <img
                    src={previews[index]}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{file.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {bytes(file.size)}
                    </p>
                  </div>
                  <button
                    className="hover:bg-muted grid size-10 shrink-0 place-items-center rounded disabled:opacity-30"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`${copy.up}: ${file.name}`}
                  >
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    className="hover:bg-muted grid size-10 shrink-0 place-items-center rounded disabled:opacity-30"
                    disabled={busy || index === files.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`${copy.down}: ${file.name}`}
                  >
                    <ArrowDown className="size-4" />
                  </button>
                  <button
                    className="hover:bg-muted grid size-10 shrink-0 place-items-center rounded"
                    disabled={busy}
                    onClick={() => {
                      setFiles(files.filter((_, i) => i !== index));
                      setDirty(true);
                    }}
                    aria-label={`${copy.remove}: ${file.name}`}
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ol>
          )}
          {id === 'image-color-picker' && previews[0] && (
            <div className="mt-5">
              <p className="mb-3 text-sm">{copy.pickHint}</p>
              <button
                type="button"
                disabled={busy}
                aria-label={copy.pickHint}
                className="relative block w-full cursor-crosshair overflow-hidden rounded-lg border"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  update(
                    'x',
                    Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
                  );
                  update(
                    'y',
                    Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
                  );
                }}
              >
                <img src={previews[0]} alt="" className="block h-auto w-full" />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-black/40"
                  style={{
                    left: `${settings.x * 100}%`,
                    top: `${settings.y * 100}%`,
                  }}
                />
              </button>
            </div>
          )}
          <fieldset
            disabled={busy}
            className="mt-7 space-y-5 disabled:opacity-60"
          >
            <legend className="mb-4 text-base font-semibold">
              {copy.settings}
            </legend>
            <div className="grid grid-cols-2 gap-4">
              {![
                'compress-image-to-100kb',
                'webp-to-jpg',
                'circle-crop-image',
                'sticker-maker',
                'image-color-picker',
                'color-palette-from-image',
              ].includes(id) && (
                <label className="grid gap-2 text-sm">
                  {copy.format}
                  <select
                    value={settings.format}
                    onChange={(e) =>
                      update(
                        'format',
                        e.target.value as ImageSettings['format']
                      )
                    }
                    className="bg-background min-h-11 rounded-lg border px-3"
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPG</option>
                    <option value="webp">WebP</option>
                  </select>
                </label>
              )}
              {![
                'image-splitter',
                'image-color-picker',
                'color-palette-from-image',
              ].includes(id) && number('width', copy.width, 64, 4096)}
              {id === 'color-palette-from-image' &&
                number('columns', copy.paletteCount, 1, 6)}
              {id === 'compress-image-to-100kb' &&
                number('targetKB', copy.target, 10, 10000)}
              {['photo-collage-maker', 'image-splitter'].includes(id) &&
                number('columns', copy.columns, 1, 6)}
              {id === 'image-splitter' && number('rows', copy.rows, 1, 6)}
              {['image-combiner', 'photo-collage-maker'].includes(id) &&
                number('gap', copy.gap, 0, 100)}
              {['add-outline-to-image', 'sticker-maker'].includes(id) &&
                number('outline', copy.outline, 1, 32)}
              {id === 'image-combiner' && (
                <label className="grid gap-2 text-sm">
                  {copy.direction}
                  <select
                    value={settings.direction}
                    onChange={(e) =>
                      update(
                        'direction',
                        e.target.value as ImageSettings['direction']
                      )
                    }
                    className="bg-background min-h-11 rounded-lg border px-3"
                  >
                    <option value="vertical">{copy.vertical}</option>
                    <option value="horizontal">{copy.horizontal}</option>
                  </select>
                </label>
              )}
              {![
                'image-color-picker',
                'color-palette-from-image',
                'circle-crop-image',
              ].includes(id) && (
                <label className="grid gap-2 text-sm">
                  {copy.color}
                  <input
                    type="color"
                    value={settings.color}
                    onChange={(e) => update('color', e.target.value)}
                    className="bg-background h-11 w-full rounded-lg border p-1"
                  />
                </label>
              )}
            </div>
            {settings.format !== 'png' &&
              id !== 'compress-image-to-100kb' &&
              range('quality', copy.quality, 0.1, 1, 0.01)}
            {id === 'image-overlay' && (
              <>
                {range('opacity', copy.opacity, 0, 1, 0.01)}
                {range('scale', copy.scale, 0.05, 1, 0.01)}
                {range('x', copy.x, 0, 1, 0.01)}
                {range('y', copy.y, 0, 1, 0.01)}
              </>
            )}
            {['image-color-picker', 'circle-crop-image'].includes(id) && (
              <>
                {id === 'circle-crop-image' &&
                  range('scale', copy.cropArea, 0.05, 1, 0.01)}
                {range('x', copy.x, 0, 1, 0.01)}
                {range('y', copy.y, 0, 1, 0.01)}
              </>
            )}
          </fieldset>
          <p className="text-muted-foreground mt-5 text-sm leading-relaxed">
            {note}
          </p>
          {error && (
            <p
              role="alert"
              className="border-destructive/40 text-destructive mt-4 rounded-lg border p-3 text-sm"
            >
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              disabled={!files.length || busy}
              onClick={run}
              className="min-h-12 flex-1"
            >
              {busy ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  {copy.processing}
                </>
              ) : (
                copy.run
              )}
            </Button>
            {busy ? (
              <Button
                variant="outline"
                className="min-h-12"
                onClick={() => abort.current?.abort()}
              >
                {copy.cancel}
              </Button>
            ) : (
              <Button
                variant="outline"
                className="min-h-12"
                disabled={!files.length}
                onClick={() => {
                  setFiles([]);
                  clearResults();
                  setError('');
                  setDirty(false);
                }}
              >
                {copy.clear}
              </Button>
            )}
          </div>
          {busy && (
            <progress
              value={progress ?? 0}
              max={1}
              className="mt-3 h-2 w-full"
              aria-label={copy.processing}
            />
          )}
        </div>
        <div className="bg-muted/20 min-w-0 border-t p-5 sm:p-7 lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{copy.results}</h2>
            <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-semibold">
              {copy.badge}
            </span>
          </div>
          {!results.length ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
              {previews[0] ? (
                <figure className="grid w-full justify-items-center gap-2">
                  <img
                    src={previews[0]}
                    alt={files[0]?.name || ''}
                    className="max-h-52 max-w-full rounded-lg object-contain"
                  />
                  <figcaption className="text-muted-foreground text-xs">
                    {copy.original}
                  </figcaption>
                </figure>
              ) : (
                <ImagePlus className="text-muted-foreground/40 size-14" />
              )}
              <p className="text-muted-foreground max-w-xs text-sm">
                {copy.empty}
              </p>
            </div>
          ) : (
            <>
              <p role="status" className="mt-4 text-sm">
                {dirty ? copy.changed : copy.ready}
              </p>
              <dl className="bg-background/50 my-5 grid grid-cols-2 gap-4 rounded-xl border p-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">{copy.original}</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {bytes(files.reduce((n, f) => n + f.size, 0))}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{copy.output}</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {bytes(results.reduce((n, r) => n + r.blob.size, 0))}
                  </dd>
                </div>
              </dl>
              {results.length > 1 && (
                <Button
                  className="mb-5 min-h-11 w-full"
                  disabled={zipping || dirty}
                  onClick={downloadZip}
                >
                  <Download className="size-4" />
                  {copy.zip}
                </Button>
              )}
              <div
                className={`grid gap-4 ${results.length > 1 ? 'sm:grid-cols-2' : ''}`}
              >
                {results.map((r) => (
                  <figure
                    key={r.name}
                    className="bg-background overflow-hidden rounded-xl border"
                  >
                    <div className="ft-checker grid aspect-square place-items-center p-3">
                      <img
                        src={r.url}
                        alt={r.name}
                        width={r.width}
                        height={r.height}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <figcaption className="space-y-2 p-3">
                      {r.colors && (
                        <ul className="space-y-2" aria-label={copy.colorValues}>
                          {r.colors.map((color, j) => (
                            <li
                              key={j}
                              className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-xs"
                            >
                              <span>
                                <strong className="block select-all">
                                  {color.hex.toUpperCase()}
                                </strong>
                                <span className="select-all">{color.rgb}</span>
                                {color.alpha < 100 && (
                                  <span className="block">
                                    {copy.opacity}: {color.alpha}%
                                  </span>
                                )}
                              </span>
                              <button
                                type="button"
                                className="text-primary min-h-11 px-2 font-semibold"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      color.hex
                                    );
                                    setError('');
                                    setCopiedColor(`${r.name}:${j}`);
                                  } catch {
                                    setError(copy.copyFallback);
                                  }
                                }}
                              >
                                {copiedColor === `${r.name}:${j}`
                                  ? copy.copied
                                  : copy.copyHex}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="truncate text-xs">{r.name}</p>
                      <p className="text-muted-foreground text-xs tabular-nums">
                        {r.width} × {r.height} · {bytes(r.blob.size)}
                      </p>
                      {!dirty && (
                        <a
                          href={r.url}
                          download={r.name}
                          onClick={() =>
                            trackFunnelEvent('free_tool_download', {
                              tool: id,
                              count: 1,
                              format: r.blob.type,
                            })
                          }
                          className="text-primary flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
                        >
                          <Download className="size-4" />
                          {copy.download}
                        </a>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
          <p className="text-muted-foreground mt-6 flex items-start gap-2 border-t pt-4 text-xs leading-relaxed">
            <ShieldCheck className="size-4 shrink-0" />
            {copy.privacy}
          </p>
          <p role="status" className="sr-only">
            {copiedColor ? copy.copied : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
