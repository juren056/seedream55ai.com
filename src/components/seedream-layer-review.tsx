import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';

import type { StudioProjectState } from '@/modules/creative-projects/service';
import { apiGet, apiGetBlob, apiPost } from '@/lib/api-client';
import { claimLocalArtworkExport } from '@/lib/artwork-download';
import { createEmptyStudioState } from '@/lib/creative-canvas';
import { editableOcrLines, wrapOcrText } from '@/lib/layer-editor';
import { boundedLayerZip, buildLayerManifest } from '@/lib/layer-export';
import type { LayerReviewState } from '@/lib/layer-review-state';
import {
  defaultLayerTransform,
  layerMatrix,
  orderedLayerIds,
  updateLayerTransform,
} from '@/lib/layer-transform';
import { layerPlacement, seedream55Layer } from '@/lib/seedream55-contract';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';

/** Owner-authenticated result review; this component never starts inference. */
export function SeedreamLayerReview({
  taskId,
  copy,
  canvasCopy = {
    x: 'Horizontal',
    y: 'Vertical',
    scale: 'Scale',
    rotation: 'Rotation',
    opacity: 'Opacity',
    locked: 'Lock',
    group: 'Group',
    up: 'Raise layer',
    down: 'Lower layer',
  },
}: {
  canvasCopy?: Record<
    | 'x'
    | 'y'
    | 'scale'
    | 'rotation'
    | 'opacity'
    | 'locked'
    | 'group'
    | 'up'
    | 'down',
    string
  >;
  taskId: string;
  copy: Record<
    | 'title'
    | 'empty'
    | 'font'
    | 'overflow'
    | 'export'
    | 'loading'
    | 'error'
    | 'save'
    | 'saved'
    | 'color'
    | 'size'
    | 'align',
    string
  >;
}) {
  useEffect(() => {
    trackWorkflowEvent('workflow_open', { workflow: 'layer_review' });
    return () =>
      trackWorkflowEvent('workflow_exit', { workflow: 'layer_review' });
  }, [taskId]);
  const task = useQuery({
    queryKey: ['owned-layer-result', taskId],
    queryFn: () =>
      apiGet<{ status: string; layers?: unknown[] }>(
        `/api/images/${encodeURIComponent(taskId)}`
      ),
  });
  const layers = useMemo(() => {
    const parsed = (task.data?.layers || []).map((layer) =>
      seedream55Layer.safeParse(layer)
    );
    return parsed.some((item) => !item.success)
      ? []
      : parsed.flatMap((item) => (item.success ? [item.data] : []));
  }, [task.data]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [text, setText] = useState<Record<string, string>>({});
  const [styles, setStyles] = useState<LayerReviewState['styles']>({});
  const [transforms, setTransforms] = useState<LayerReviewState['transforms']>(
    {}
  );
  const [order, setOrder] = useState<string[]>([]);
  const ordered = orderedLayerIds(layers.length, order);
  const [projectId, setProjectId] = useState('');
  const restoredProject = useRef('');
  useEffect(() => {
    const id =
      new URLSearchParams(window.location.search).get('layerProject') || '';
    if (/^[a-zA-Z0-9_-]{1,100}$/.test(id)) setProjectId(id);
  }, []);
  const project = useQuery({
    queryKey: ['layer-review-project', projectId],
    enabled: Boolean(projectId),
    queryFn: () =>
      apiGet<{ state: StudioProjectState }>(
        `/api/studio/projects/${encodeURIComponent(projectId)}`
      ),
  });
  useEffect(() => {
    const review = project.data?.state.layerReview;
    if (review?.taskId === taskId && restoredProject.current !== projectId) {
      setText(review.editedText);
      setHidden(review.hidden);
      setStyles(review.styles || {});
      setTransforms(review.transforms || {});
      setOrder(review.order || []);
      restoredProject.current = projectId;
    }
  }, [project.data, projectId, taskId]);
  const save = useMutation({
    onError: () =>
      trackWorkflowEvent('workflow_error', { workflow: 'layer_review' }),
    mutationFn: () =>
      apiPost<{ id: string }>('/api/studio/projects', {
        id: projectId || undefined,
        title: copy.title,
        state: {
          ...(project.data?.state || createEmptyStudioState()),
          canvas: {
            width: layers[0]?.image.width || 1080,
            height: layers[0]?.image.height || 1080,
            background: 'transparent',
          },
          layerReview: {
            taskId,
            editedText: text,
            hidden,
            styles,
            transforms,
            order,
          },
        },
      }),
    onSuccess: ({ id }) => {
      trackWorkflowEvent('workflow_saved', {
        workflow: 'layer_review',
        count: layers.length,
      });
      restoredProject.current = id;
      setProjectId(id);
      const url = new URL(window.location.href);
      url.searchParams.set('layerProject', id);
      window.history.replaceState(null, '', url);
    },
  });
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const base = layers[0]?.image;
  async function exportZip() {
    if (!base?.width || !base.height || base.width * base.height > 5_000_000)
      return;
    setExporting(true);
    setExportError(false);
    try {
      const manifest = buildLayerManifest(layers);
      const files: Array<{ name: string; bytes: Uint8Array }> = [];
      const canvas = document.createElement('canvas');
      canvas.width = base.width;
      canvas.height = base.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      let totalBytes = 0;
      for (const id of ordered) {
        const index = Number(id);
        if (index) await new Promise((resolve) => setTimeout(resolve, 800));
        const blob = await apiGetBlob(
          `/api/images/${encodeURIComponent(taskId)}/preview?index=${index}`
        );
        totalBytes += blob.size;
        if (blob.size > 30 * 1024 * 1024 || totalBytes > 80 * 1024 * 1024)
          throw new Error('Export budget exceeded');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (
          bytes[0] !== 137 ||
          bytes[1] !== 80 ||
          bytes[2] !== 78 ||
          bytes[3] !== 71
        )
          throw new Error('Layer must be PNG');
        files.push({ name: `layers/layer-${index}.png`, bytes });
        const layer = layers[index],
          box = layerPlacement(layer, base);
        if (!box || hidden.includes(String(index))) continue;
        const transform = transforms[id] || defaultLayerTransform();
        context.save();
        context.transform(...layerMatrix(transform, base.width, base.height));
        context.globalAlpha = transform.opacity;
        const lines = editableOcrLines(layer, base);
        if (
          lines.some(
            (_, lineIndex) =>
              text[`${index}:${lineIndex}`] !== undefined ||
              styles[`${index}:${lineIndex}`]
          )
        ) {
          for (const [lineIndex, line] of lines.entries()) {
            if (!line.box) continue;
            context.save();
            context.beginPath();
            context.rect(
              line.box.x,
              line.box.y,
              line.box.width,
              line.box.height
            );
            context.clip();
            const style = styles[`${index}:${lineIndex}`] || {};
            context.fillStyle = style.color || line.color;
            context.font = `${line.italic ? 'italic ' : ''}${line.bold ? '700 ' : ''}${style.fontSize || line.fontSize}px sans-serif`;
            context.textBaseline = 'top';
            context.textAlign = style.align || 'left';
            const textBox = line.box;
            const wrapped = wrapOcrText(
              text[`${index}:${lineIndex}`] ?? line.text,
              textBox.width,
              (value) => context.measureText(value).width
            );
            wrapped.forEach((value, row) =>
              context.fillText(
                value,
                textBox.x +
                  (style.align === 'center'
                    ? textBox.width / 2
                    : style.align === 'right'
                      ? textBox.width
                      : 0),
                textBox.y + row * (style.fontSize || line.fontSize) * 1.2
              )
            );
            context.restore();
          }
        } else {
          const bitmap = await createImageBitmap(blob);
          context.drawImage(bitmap, box.x, box.y, box.width, box.height);
          bitmap.close();
        }
        context.restore();
      }
      const composite = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) =>
            blob ? resolve(blob) : reject(new Error('PNG export failed')),
          'image/png'
        )
      );
      files.push({
        name: 'composite.png',
        bytes: new Uint8Array(await composite.arrayBuffer()),
      });
      files.push({
        name: 'manifest.json',
        bytes: new TextEncoder().encode(
          JSON.stringify({
            ...manifest,
            taskId,
            hidden,
            transforms,
            order: ordered,
            generatedAt: new Date().toISOString(),
            files: await Promise.all(
              files.map(async (file) => ({
                path: file.name,
                sha256: Array.from(
                  new Uint8Array(
                    await crypto.subtle.digest(
                      'SHA-256',
                      new Uint8Array(file.bytes)
                    )
                  )
                )
                  .map((byte) => byte.toString(16).padStart(2, '0'))
                  .join(''),
              }))
            ),
          })
        ),
      });
      files.push({
        name: 'ocr.json',
        bytes: new TextEncoder().encode(
          JSON.stringify({
            original: layers.map((layer) => layer.text_recognition),
            editedText: text,
            styles,
          })
        ),
      });
      const url = URL.createObjectURL(boundedLayerZip(files)),
        link = document.createElement('a');
      link.href = url;
      await claimLocalArtworkExport();
      link.download = `layers-${taskId}-v1.zip`;
      link.click();
      trackWorkflowEvent('workflow_export', {
        workflow: 'layer_review',
        count: layers.length,
        format: 'zip',
      });
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      trackWorkflowEvent('workflow_export_failed', {
        workflow: 'layer_review',
        format: 'zip',
      });
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }
  if (task.isPending) return <p role="status">{copy.loading}</p>;
  if (task.isError) return <p role="alert">{copy.error}</p>;
  if (!base?.width || !base.height || layers.length > 15)
    return <p>{copy.empty}</p>;
  return (
    <section
      className="my-6 grid gap-4 rounded-xl border p-4 lg:grid-cols-[minmax(0,1fr)_18rem]"
      aria-label={copy.title}
    >
      <div className="min-w-0">
        <h3 className="mb-3 font-semibold">{copy.title}</h3>
        <div
          className="relative w-full overflow-hidden rounded-lg border"
          style={{
            containerType: 'inline-size',
            aspectRatio: `${base.width}/${base.height}`,
            background:
              'repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 0 0 / 16px 16px',
          }}
        >
          {ordered.map((id) => {
            const index = Number(id),
              layer = layers[index];
            const transform = transforms[id] || defaultLayerTransform();
            const box = layerPlacement(layer, base);
            if (hidden.includes(id) || !box) return null;
            const lines = editableOcrLines(layer, base),
              edited = lines.some(
                (_, line) =>
                  text[`${id}:${line}`] !== undefined || styles[`${id}:${line}`]
              );
            return (
              <div
                key={id}
                data-layer-id={id}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: transform.opacity,
                  transformOrigin: '50% 50%',
                  transform: `translate(${transform.x}%, ${transform.y}%) rotate(${transform.rotation}deg) scale(${transform.scale})`,
                }}
              >
                {!edited && (
                  <img
                    alt={layer.name || `Layer ${index}`}
                    src={layer.image.url}
                    style={{
                      position: 'absolute',
                      left: `${(box.x / base.width!) * 100}%`,
                      top: `${(box.y / base.height!) * 100}%`,
                      width: `${(box.width / base.width!) * 100}%`,
                      height: `${(box.height / base.height!) * 100}%`,
                    }}
                  />
                )}
                {edited &&
                  lines.map(
                    (line, lineIndex) =>
                      line.box && (
                        <div
                          key={lineIndex}
                          style={{
                            position: 'absolute',
                            left: `${(line.box.x / base.width!) * 100}%`,
                            top: `${(line.box.y / base.height!) * 100}%`,
                            width: `${(line.box.width / base.width!) * 100}%`,
                            height: `${(line.box.height / base.height!) * 100}%`,
                            color:
                              styles[`${id}:${lineIndex}`]?.color || line.color,
                            fontFamily: line.fontFamily,
                            fontSize: `${((styles[`${id}:${lineIndex}`]?.fontSize || line.fontSize) / base.width!) * 100}cqw`,
                            textAlign:
                              styles[`${id}:${lineIndex}`]?.align || 'left',
                            lineHeight: 1.2,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-all',
                            fontWeight: line.bold ? 700 : 400,
                            fontStyle: line.italic ? 'italic' : 'normal',
                            overflow: 'hidden',
                          }}
                        >
                          {text[`${id}:${lineIndex}`] ?? line.text}
                        </div>
                      )
                  )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        <button
          type="button"
          className="rounded border px-4 py-2"
          disabled={
            save.isPending ||
            Boolean(projectId && (project.isPending || project.isError))
          }
          onClick={() => save.mutate()}
        >
          {save.isPending ? copy.loading : copy.save}
        </button>
        {save.isSuccess && <p role="status">{copy.saved}</p>}
        {(save.isError || project.isError) && <p role="alert">{copy.error}</p>}
        <button
          type="button"
          className="rounded border px-4 py-2"
          disabled={exporting}
          onClick={() => void exportZip()}
        >
          {exporting ? copy.loading : 'ZIP + PNG + OCR'}
        </button>
        {exportError && <p role="alert">{copy.error}</p>}
        <p className="text-muted-foreground text-sm">{copy.font}</p>
        {layers.map((layer, index) => (
          <div key={index} className="rounded-lg border p-3">
            <label className="flex gap-2 text-sm">
              <input
                type="checkbox"
                checked={!hidden.includes(String(index))}
                onChange={(event) =>
                  setHidden((old) =>
                    event.target.checked
                      ? old.filter((id) => id !== String(index))
                      : [...old, String(index)]
                  )
                }
              />
              {layer.name || `Layer ${index}`}
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label={`${canvasCopy.locked} ${index}`}
                  checked={transforms[String(index)]?.locked || false}
                  onChange={(event) =>
                    setTransforms((old) =>
                      updateLayerTransform(old, String(index), {
                        locked: event.target.checked,
                      })
                    )
                  }
                />
                {canvasCopy.locked}
              </label>
              <label>
                {canvasCopy.group}
                <input
                  className="bg-background w-full rounded border p-1"
                  aria-label={`${canvasCopy.group} ${index}`}
                  maxLength={32}
                  disabled={transforms[String(index)]?.locked}
                  value={transforms[String(index)]?.group || ''}
                  onChange={(event) =>
                    setTransforms((old) =>
                      updateLayerTransform(old, String(index), {
                        group: event.target.value,
                      })
                    )
                  }
                />
              </label>
              {(['x', 'y', 'scale', 'rotation', 'opacity'] as const).map(
                (key) => (
                  <label key={key}>
                    {canvasCopy[key]}
                    <input
                      type="number"
                      className="bg-background w-full rounded border p-1"
                      aria-label={`${canvasCopy[key]} ${index}`}
                      disabled={transforms[String(index)]?.locked}
                      min={
                        key === 'scale'
                          ? 0.1
                          : key === 'opacity'
                            ? 0
                            : key === 'rotation'
                              ? -180
                              : -100
                      }
                      max={
                        key === 'scale'
                          ? 3
                          : key === 'opacity'
                            ? 1
                            : key === 'rotation'
                              ? 180
                              : 100
                      }
                      step={key === 'scale' || key === 'opacity' ? 0.1 : 1}
                      value={
                        (transforms[String(index)] || defaultLayerTransform())[
                          key
                        ]
                      }
                      onChange={(event) => {
                        const value = event.target.valueAsNumber;
                        if (
                          !Number.isFinite(value) ||
                          !event.target.validity.valid
                        )
                          return;
                        setTransforms((old) =>
                          updateLayerTransform(old, String(index), {
                            [key]: value,
                          })
                        );
                      }}
                    />
                  </label>
                )
              )}
              {([-1, 1] as const).map((direction) => (
                <button
                  key={direction}
                  type="button"
                  className="rounded border p-1"
                  aria-label={`${direction === 1 ? canvasCopy.up : canvasCopy.down} ${index}`}
                  disabled={
                    Boolean(transforms[String(index)]?.locked) ||
                    ordered.indexOf(String(index)) + direction < 0 ||
                    ordered.indexOf(String(index)) + direction >= ordered.length
                  }
                  onClick={() => {
                    const next = [...ordered],
                      position = next.indexOf(String(index));
                    const target = position + direction;
                    if (transforms[next[target]]?.locked) return;
                    [next[position], next[target]] = [
                      next[target],
                      next[position],
                    ];
                    setOrder(next);
                  }}
                >
                  {direction === 1 ? '↑' : '↓'}
                </button>
              ))}
            </div>
            {editableOcrLines(layer, base).map((line, lineIndex) => (
              <label key={lineIndex} className="mt-2 block text-xs">
                {lineIndex + 1}
                <textarea
                  className="bg-background mt-1 w-full rounded border p-2"
                  value={text[`${index}:${lineIndex}`] ?? line.text}
                  disabled={transforms[String(index)]?.locked}
                  maxLength={2000}
                  onChange={(event) =>
                    setText((old) => ({
                      ...old,
                      [`${index}:${lineIndex}`]: event.target.value,
                    }))
                  }
                />
                <span className="mt-2 flex flex-wrap gap-2">
                  <input
                    disabled={transforms[String(index)]?.locked}
                    type="color"
                    aria-label={`${copy.color} ${lineIndex + 1}`}
                    value={styles[`${index}:${lineIndex}`]?.color || line.color}
                    onChange={(event) =>
                      setStyles((old) => ({
                        ...old,
                        [`${index}:${lineIndex}`]: {
                          ...old[`${index}:${lineIndex}`],
                          color: event.target.value,
                        },
                      }))
                    }
                  />
                  <input
                    type="number"
                    className="bg-background w-16 rounded border"
                    disabled={transforms[String(index)]?.locked}
                    min={8}
                    max={200}
                    aria-label={`${copy.size} ${lineIndex + 1}`}
                    value={
                      styles[`${index}:${lineIndex}`]?.fontSize || line.fontSize
                    }
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      if (value >= 8 && value <= 200)
                        setStyles((old) => ({
                          ...old,
                          [`${index}:${lineIndex}`]: {
                            ...old[`${index}:${lineIndex}`],
                            fontSize: value,
                          },
                        }));
                    }}
                  />
                  <select
                    className="bg-background rounded border"
                    disabled={transforms[String(index)]?.locked}
                    aria-label={`${copy.align} ${lineIndex + 1}`}
                    value={styles[`${index}:${lineIndex}`]?.align || 'left'}
                    onChange={(event) =>
                      setStyles((old) => ({
                        ...old,
                        [`${index}:${lineIndex}`]: {
                          ...old[`${index}:${lineIndex}`],
                          align: event.target.value as
                            | 'left'
                            | 'center'
                            | 'right',
                        },
                      }))
                    }
                  >
                    <option value="left">⇤</option>
                    <option value="center">↔</option>
                    <option value="right">⇥</option>
                  </select>
                </span>
                {(text[`${index}:${lineIndex}`]?.length || 0) >
                  line.text.length && (
                  <span role="status">{copy.overflow}</span>
                )}
              </label>
            ))}
          </div>
        ))}
        <button
          type="button"
          className="rounded border px-4 py-2"
          onClick={() => {
            const blob = new Blob(
              [
                JSON.stringify(
                  {
                    version: 1,
                    taskId,
                    original: layers,
                    editedText: text,
                    styles,
                    hidden,
                    transforms,
                    order: ordered,
                  },
                  null,
                  2
                ),
              ],
              { type: 'application/json' }
            );
            const url = URL.createObjectURL(blob),
              link = document.createElement('a');
            link.href = url;
            link.download = 'ocr.json';
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          {copy.export}
        </button>
      </div>
    </section>
  );
}
