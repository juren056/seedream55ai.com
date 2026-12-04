import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type SetStateAction,
} from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LockOpen,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import {
  CREATIVE_MODELS,
  SELECTABLE_CREATIVE_MODELS,
} from '@/config/creative-studio';
import type { CreativeToolId } from '@/config/creative-tools';
import { contentLocale } from '@/config/locale/content';
import {
  findPublicTool,
  PUBLIC_TOOL_PAGES,
  type PublicPanelType,
} from '@/config/public-creative';
import {
  publicToolReview,
  publicToolTranslation,
  publicToolWorkspaceCopy,
} from '@/config/public-tool-localization';
import { apiGet, apiGetBlob, apiPost } from '@/lib/api-client';
import { claimLocalArtworkExport } from '@/lib/artwork-download';
import {
  createEmptyStudioState,
  sanitizeSvgMarkup,
} from '@/lib/creative-canvas';
import type { GenerationQuote } from '@/lib/generation-quote';
import {
  executeImageKit,
  KitTaskFailed,
  productScenes,
  reusableProductJobs,
  type ImageKit,
  type ProductKitState,
} from '@/lib/image-kit';
import { boundedLayerZip } from '@/lib/layer-export';
import { referencePrompt } from '@/lib/reference-sets';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { spanishPublicLabel } from '@/lib/spanish-public-label';
import {
  safeStudioSource,
  STUDIO_TOOL_LAYOUTS,
  type StudioDeskContext,
  type StudioToolDraft,
} from '@/lib/studio-desk';
import { toast } from '@/lib/toast';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';
import { m } from '@/paraglide/messages.js';
import { getLocale, localizeHref } from '@/paraglide/runtime.js';
import { AccountStatusNotice } from '@/blocks/account-status';
import { CreativeToolTile } from '@/components/creative-visuals';
import {
  GeneratorGuideSections,
  GeneratorPageHero,
} from '@/components/generator-page-sections';
import {
  ImageUploader,
  uploadImageFile,
  type ImageUploaderValue,
} from '@/components/image-uploader';
import { ModelPicker } from '@/components/model-picker';
import { SiteSelect } from '@/components/site-select';
import { StudioToolStage } from '@/components/studio-tool-stage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type Task = {
  id: string;
  status: string;
  images?: Array<{ imageUrl?: string }>;
  errorMessage?: string;
};
type Layer = {
  id: string;
  name: string;
  src: string;
  opacity: number;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  scale: number;
  rotation: number;
};
type BatchDownload = { name: string; url: string; taskId?: string };

const PANEL_GUIDANCE: Record<
  PublicPanelType,
  { input: string; output: string; tip: string; limitation: string }
> = {
  generate: {
    input:
      'Write the subject first, then add setting, composition, light, and the details that must be preserved.',
    output:
      'A newly generated image in the selected shape, ready to download or refine in another tool.',
    tip: 'Describe one clear focal point before adding style words.',
    limitation:
      'A prompt describes intent, not an exact layout contract. Check small text, hands, labels, and repeated details before publishing.',
  },
  edit: {
    input:
      'Upload a clean reference and describe both the requested change and what must remain untouched.',
    output:
      'A revised image that uses the uploaded reference as the visual starting point.',
    tip: 'Separate the change from the preservation instruction in two short sentences.',
    limitation:
      'Large changes can alter identity, geometry, or typography. Compare the output against the source at full size.',
  },
  upload: {
    input:
      'Upload one well-exposed PNG, JPEG, or WebP with a clear subject and visible edges.',
    output:
      'A processed image with an immediate preview and the appropriate downloadable file.',
    tip: 'Use the highest-quality original available; avoid screenshots with compression artifacts.',
    limitation:
      'Hair, glass, reflections, motion blur, and low-contrast edges may require cleanup after automatic processing.',
  },
  background: {
    input:
      'Upload the subject, then choose a local color treatment or describe a generated scene.',
    output:
      'A new composition with the subject placed over the selected background.',
    tip: 'Match background direction and brightness to the light already present on the subject.',
    limitation:
      'A generated scene may not match the original perspective or contact shadow perfectly. Inspect the subject boundary before export.',
  },
  shadow: {
    input:
      'Upload a cutout or product image and set shadow direction, softness, opacity, and offset.',
    output: 'A local PNG composition with an adjustable grounding shadow.',
    tip: 'Keep the darkest part close to the contact point and soften the shadow as it travels away.',
    limitation:
      'The shadow is a controlled visual layer, not a full physical lighting simulation.',
  },
  relight: {
    input:
      'Choose a lighting setup and describe the mood while naming important colors and materials to preserve.',
    output: 'A relit version of the source image using the selected model.',
    tip: 'Ask for one dominant light direction instead of mixing several lighting styles.',
    limitation:
      'Strong relighting can change subtle material colors or facial detail. Review critical brand and identity features.',
  },
  mask: {
    input:
      'Upload the image, paint only the editable region, and describe the removal or replacement.',
    output: 'A revised image where processing is focused on the painted mask.',
    tip: 'Include a small margin around the object so the model can rebuild surrounding texture.',
    limitation:
      'A mask guides the edit but does not guarantee pixel-perfect boundaries on complex overlaps.',
  },
  outpaint: {
    input:
      'Upload an image, set a larger canvas, choose the anchor, and describe the surroundings to extend.',
    output:
      'An expanded composition that keeps the original image inside the new boundary.',
    tip: 'Mention architecture, horizon, light direction, and repeating textures visible near the original edge.',
    limitation:
      'New areas are generated guesses. Do not treat invented details as a factual continuation of a real scene.',
  },
  layers: {
    input:
      'Add multiple images, then order, move, rotate, hide, lock, and fade each layer.',
    output: 'A flattened composition exported from the visible layer stack.',
    tip: 'Lock finished layers before adjusting another element to avoid accidental movement.',
    limitation:
      'The exported image is flattened; keep source files if you expect to rebuild the composition later.',
  },
  text: {
    input:
      'Upload an image and enter the exact text, size, color, alignment, and position.',
    output:
      'A raster export with independently positioned browser-rendered text.',
    tip: 'Keep important copy inside a safe margin and preview it at mobile size.',
    limitation:
      'The exported text becomes part of the image and is no longer editable after download.',
  },
  canvas: {
    input:
      'Upload an image, then crop, rotate, zoom, or flip it in the local editor.',
    output: 'A locally rendered edit without starting a paid AI task.',
    tip: 'Set the final crop before fine alignment so you do not repeat positioning work.',
    limitation:
      'Local transforms do not reconstruct missing pixels or increase real image detail.',
  },
  batch: {
    input:
      'Upload a group of supported images and review the queued operation before processing.',
    output:
      'Individual optimized files with item-level status and failed-only retry.',
    tip: 'Group files with similar dimensions and purpose so the same operation is appropriate for all of them.',
    limitation:
      'Browser memory limits vary. Split very large batches rather than risking a failed tab.',
  },
  resize: {
    input:
      'Upload one source, choose an output set, and select contain, cover, or padded fit.',
    output: 'Multiple platform-ready dimensions derived from the same source.',
    tip: 'Use contain when nothing may be cropped; use cover when edge cropping is acceptable.',
    limitation:
      'Resizing changes dimensions but cannot recover detail that is missing from a small original.',
  },
  brand: {
    input:
      'Add the approved brand name, logo, colors, and font direction you want to reuse.',
    output:
      'A reusable browser-side brand reference for supported design workflows.',
    tip: 'Use exact color values and one approved logo asset instead of several near-duplicates.',
    limitation:
      'A brand kit organizes inputs; it does not replace a formal identity system or trademark review.',
  },
  'product-set': {
    input:
      'Upload one clear product reference, select the required scenes, and add a concise campaign direction.',
    output:
      'Separate white, studio, lifestyle, or ad-layout tasks with visible per-image cost.',
    tip: 'Use a reference where the silhouette, material, and important product details are easy to inspect.',
    limitation:
      'Generated product imagery can alter labels or geometry. Verify every commercial detail against the real product.',
  },
  vectorize: {
    input:
      'Upload flat artwork with distinct edges and a limited number of colors.',
    output:
      'A traced SVG containing editable shapes rather than an embedded bitmap.',
    tip: 'Logos, icons, and flat illustrations trace more cleanly than photographs or textured art.',
    limitation:
      'Complex texture and fine photographic detail can create noisy paths that still need manual cleanup in a vector editor.',
  },
  svg: {
    input:
      'Paste or upload safe SVG markup, then adjust its primary color and export width.',
    output: 'Sanitized SVG markup that can be previewed and downloaded.',
    tip: 'Use simple paths and viewBox-based sizing so the artwork scales predictably.',
    limitation:
      'Unsafe scripts and active content are removed; unsupported SVG features may not survive sanitization.',
  },
  logo: {
    input:
      'Define the brand name, industry, logo type, and a restrained visual direction.',
    output:
      'A generated logo concept that can be reviewed as a starting point.',
    tip: 'Ask for a simple silhouette and test it at favicon size before adding detail.',
    limitation:
      'Generated marks require originality, trademark, spelling, and small-size checks before business use.',
  },
  templates: {
    input:
      'Choose a design pattern and replace its project fields with your own content.',
    output: 'A prepared handoff into the matching generator or editor.',
    tip: 'Pick the template by communication goal, not just by decoration.',
    limitation:
      'Templates speed up structure but still need copy, accessibility, and brand review.',
  },
  sketch: {
    input:
      'Draw or upload a readable sketch, then describe materials, style, and the intended finished scene.',
    output: 'A generated image guided by the supplied sketch structure.',
    tip: 'Use bold, unambiguous shapes and remove construction marks that should not influence the result.',
    limitation:
      'Sketch guidance is approximate; small spatial relationships can shift during generation.',
  },
  annotate: {
    input:
      'Add arrows, boxes, or brush marks and match each annotation to a numbered edit instruction.',
    output: 'An edited image guided by the marked areas and written request.',
    tip: 'Give each mark one job and write instructions in the same numeric order.',
    limitation:
      'Overlapping marks or vague instructions make it harder to associate an edit with the correct region.',
  },
  prompt: {
    input:
      'Choose a recipe, fill only the reusable variables, and write the stable creative direction.',
    output:
      'A structured prompt recipe that can be copied without private variable values.',
    tip: 'Keep variable names concrete, such as product, audience, setting, and required text.',
    limitation:
      'A prompt recipe improves consistency but cannot remove variation between model runs.',
  },
  workflow: {
    input:
      'Arrange the image steps in order and review the maximum credit estimate before running.',
    output:
      'A visible sequence with inspectable results at each completed stage.',
    tip: 'Put destructive or generative steps before final text and export operations.',
    limitation:
      'Each AI step can introduce variation. Inspect intermediate outputs instead of assuming the whole chain succeeded.',
  },
};

const AI_TOOL_OPERATION: Partial<Record<CreativeToolId, string>> = {
  T01: 'generate',
  T02: 'edit',
  T04: 'replace-background',
  T06: 'relight',
  T07: 'remove-object',
  T08: 'repaint',
  T09: 'outpaint',
  T20: 'generate',
  T22: 'edit',
  T23: 'edit',
};
const UTILITY_OPERATION: Partial<
  Record<CreativeToolId, 'remove-background' | 'upscale' | 'vectorize'>
> = {
  T03: 'remove-background',
  T10: 'upscale',
  T18: 'vectorize',
};

async function downloadBlob(content: BlobPart, type: string, filename: string) {
  await claimLocalArtworkExport();
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function safeSvgPreview(markup: string) {
  try {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      sanitizeSvgMarkup(markup)
    )}`;
  } catch {
    return '';
  }
}

function dataUrlToFile(dataUrl: string, filename: string) {
  const [metadata, encoded] = dataUrl.split(',');
  const mime = metadata.match(/data:([^;]+)/)?.[1] || 'image/png';
  const bytes = atob(encoded);
  const buffer = new Uint8Array(bytes.length);
  for (let index = 0; index < bytes.length; index += 1)
    buffer[index] = bytes.charCodeAt(index);
  return new File([buffer], filename, { type: mime });
}

async function loadImage(src: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = src;
  await image.decode();
  return image;
}

async function canvasBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Export failed'))),
      'image/png'
    )
  );
}

async function triggerDownload(url: string, filename: string) {
  await claimLocalArtworkExport();
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
}

export function DedicatedToolWorkspace({
  toolId,
  studio,
  initialModel,
  authReturnPath,
  initialSource,
  initialPrompt,
  emptyPreview,
  promptPreset,
  onBusyChange,
}: {
  toolId: CreativeToolId;
  studio?: StudioDeskContext;
  initialModel?: string;
  authReturnPath?: string;
  initialSource?: string;
  initialPrompt?: string;
  emptyPreview?: ReactNode;
  promptPreset?: { prompt: string; version: number };
  onBusyChange?: (busy: boolean) => void;
}) {
  const initial = useRef<NonNullable<StudioDeskContext['initialDraft']>>(
    studio?.initialDraft || {
      modelId: initialModel,
      uploadUrls: initialSource ? [initialSource] : undefined,
      prompt: initialPrompt,
    }
  ).current;
  const studioRef = useRef(studio);
  studioRef.current = studio;
  const tool = findPublicTool(toolId)!;
  const locale = contentLocale(getLocale());
  const translated = studio ? undefined : publicToolTranslation(toolId, locale);
  const display = (en: string, zh: string, ja: string) =>
    !translated ? en : locale === 'zh' ? zh : ja;
  const words =
    translated && locale !== 'en' ? publicToolWorkspaceCopy[locale] : undefined;
  const { data: session } = useSession();
  const [uploads, setUploads] = useState<ImageUploaderValue[]>(() => {
    const urls = initial.uploadUrls?.length
      ? initial.uploadUrls
      : studio?.sourceUrl
        ? [studio.sourceUrl]
        : [];
    return urls.map((url, index) => ({
      id: `preset-${url}-${index}`,
      preview: url,
      url,
      status: 'uploaded',
    }));
  });
  const [handoffPreview, setHandoffPreview] = useState<string | undefined>(
    initial.uploadUrls?.[0] || studio?.sourceUrl
  );
  const [exampleVersion, setExampleVersion] = useState(0);
  const [prompt, setPrompt] = useState(initial.prompt ?? '');
  useEffect(() => {
    if (promptPreset) setPrompt(promptPreset.prompt);
  }, [promptPreset]);
  const [modelId, setModelId] = useState(
    initial.modelId ??
      (studio || AI_TOOL_OPERATION[toolId]
        ? TARGET_IMAGE_MODEL_ID
        : 'gpt-image-2.5-sunburst')
  );
  const [taskId, setTaskId] = useState<string | undefined>(
    initial.resultTaskId
  );
  const [color, setColor] = useState(initial.color ?? '#6d4aff');
  const [color2, setColor2] = useState(initial.color2 ?? '#f5efe8');
  const [amount, setAmount] = useState(initial.amount ?? 45);
  const [amount2, setAmount2] = useState(initial.amount2 ?? 24);
  const [x, setX] = useState(initial.x ?? 50);
  const [y, setY] = useState(initial.y ?? 78);
  const [text, setText] = useState(initial.text ?? 'Your headline');
  const [fontSize, setFontSize] = useState(initial.fontSize ?? 48);
  const [rotation, setRotation] = useState(initial.rotation ?? 0);
  const [flipX, setFlipX] = useState(initial.flipX ?? false);
  const [flipY, setFlipY] = useState(initial.flipY ?? false);
  const [crop, setCrop] = useState(initial.crop ?? 100);
  const [fit, setFit] = useState<'contain' | 'cover' | 'extend'>(
    initial.fit ?? 'contain'
  );
  const [outputSet, setOutputSet] = useState(initial.outputSet ?? 'social');
  const [scale, setScale] = useState<2 | 4>(initial.scale ?? 2);
  const [svgWidth, setSvgWidth] = useState(initial.svgWidth ?? 640);
  const [lighting, setLighting] = useState(
    initial.lighting ?? 'Warm window light'
  );
  const [selectionMode, setSelectionMode] = useState<'brush' | 'eraser'>(
    initial.selectionMode ?? 'brush'
  );
  const [drawingData, setDrawingData] = useState(initial.drawingData ?? '');
  const [svg, setSvg] = useState(
    initial.svg ??
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><path fill="#6d4aff" d="M32 32h256v116H32z"/><circle fill="#fff" cx="160" cy="90" r="38"/></svg>'
  );
  const [brand, setBrand] = useState(
    initial.brand ?? {
      name: '',
      font: 'Inter',
      primary: '#6d4aff',
      secondary: '#f5efe8',
    }
  );
  const [brandLogoUploads, setBrandLogoUploads] = useState<
    ImageUploaderValue[]
  >(() =>
    initial.brandLogoUrl
      ? [
          {
            id: 'saved-brand-logo',
            preview: initial.brandLogoUrl,
            url: initial.brandLogoUrl,
            status: 'uploaded',
          },
        ]
      : []
  );

  useEffect(() => {
    if (studio) return;
    if (
      ['T01', 'T16', 'T19', 'T20', 'T21', 'T24'].includes(toolId) ||
      new URLSearchParams(window.location.search).get('source') !==
        'last-output'
    )
      return;
    try {
      const saved = JSON.parse(
        window.sessionStorage.getItem('image-studio:last-output') || 'null'
      ) as { imageUrl?: string; createdAt?: number } | null;
      if (
        !saved?.imageUrl ||
        !/^https?:\/\//.test(saved.imageUrl) ||
        Date.now() - (saved.createdAt || 0) > 86_400_000
      )
        return;
      const preset = {
        id: 'last-output',
        preview: saved.imageUrl,
        url: saved.imageUrl,
        status: 'uploaded' as const,
      };
      setHandoffPreview(saved.imageUrl);
      setUploads([preset]);
    } catch {
      // Ignore stale or malformed session handoff data.
    }
  }, [toolId]);
  const [selectedOutputs, setSelectedOutputs] = useState(
    initial.selectedOutputs ??
      (seedreamWorkflowsV2Enabled
        ? [...productScenes]
        : ['Studio', 'Lifestyle'])
  );
  const [productKit, setProductKit] = useState<ImageKit | undefined>(
    initial.productKit
  );
  const productRunning = useRef(false);
  const [productExporting, setProductExporting] = useState(false);
  const productProjectId = useRef('');
  const [productRestoreId, setProductRestoreId] = useState('');
  const productRestored = useRef(false);
  useEffect(() => {
    if (!seedreamWorkflowsV2Enabled || toolId !== 'T17') return;
    const id = new URLSearchParams(location.search).get('productProject');
    if (id && /^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
      productProjectId.current = id;
      setProductRestoreId(id);
    }
  }, [toolId]);
  const productProject = useQuery({
    queryKey: ['product-kit-project', productRestoreId],
    enabled: Boolean(productRestoreId),
    queryFn: () =>
      apiGet<{ state: { productKit?: ProductKitState } }>(
        `/api/studio/projects/${encodeURIComponent(productRestoreId)}`
      ),
  });
  useEffect(() => {
    const saved = productProject.data?.state.productKit;
    if (!saved || productRestored.current) return;
    productRestored.current = true;
    setProductKit(saved);
    setHandoffPreview(saved.imageUrls[0]);
    setPrompt(saved.prompt);
    setModelId(saved.modelId);
    setSelectedOutputs(saved.jobs.map((job) => job.scene));
    setUploads(
      saved.imageUrls.map((url, index) => ({
        id: `restored-product-${index}`,
        url,
        preview: url,
        status: 'uploaded' as const,
      }))
    );
    setBatchDownloads(
      saved.jobs
        .filter((job) => job.status === 'success' && job.url)
        .map((job) => ({
          name: `${job.scene}.png`,
          url: job.url!,
          taskId: job.taskId,
        }))
    );
  }, [productProject.data]);
  const [steps, setSteps] = useState(
    initial.steps ?? ['Remove background', 'Upscale']
  );
  const [statuses, setStatuses] = useState<string[]>(initial.statuses ?? []);
  const [batchDownloads, setBatchDownloads] = useState<BatchDownload[]>(
    initial.outputs ?? []
  );
  const [failedBatchItems, setFailedBatchItems] = useState<number[]>([]);
  const batchQueueSignature = JSON.stringify(
    uploads.map((item) => [item.id, item.url, item.preview])
  );
  const previousBatchQueue = useRef(batchQueueSignature);
  useEffect(() => {
    if (previousBatchQueue.current !== batchQueueSignature) {
      previousBatchQueue.current = batchQueueSignature;
      setFailedBatchItems([]);
      // A changed queue requires a fresh run; completed exports remain downloadable.
      setStatuses([]);
    }
  }, [batchQueueSignature]);
  const [flowBusy, setFlowBusy] = useState(false);
  const [layers, setLayers] = useState<Layer[]>(initial.layers ?? []);
  const [noteMode, setNoteMode] = useState<'arrow' | 'box' | 'brush'>(
    initial.noteMode ?? 'arrow'
  );
  const [template, setTemplate] = useState(
    initial.template ?? 'Product launch'
  );
  const [industry, setIndustry] = useState(initial.industry ?? '');
  const [logoStyle, setLogoStyle] = useState(initial.logoStyle ?? 'Wordmark');
  const previewRef = useRef<HTMLDivElement>(null);

  const source = uploads.find((item) => item.status === 'uploaded' && item.url);
  const preview = source?.preview || source?.url;
  const taskQuery = useQuery({
    queryKey: ['dedicated-tool-task', taskId],
    queryFn: () => apiGet<Task>(`/api/images/${taskId}`),
    enabled: Boolean(taskId),
    refetchInterval: (query) =>
      ['success', 'failed'].includes(query.state.data?.status || '')
        ? false
        : 1500,
  });
  const resultUrl =
    taskQuery.data?.images?.[0]?.imageUrl ||
    (taskId === initial.resultTaskId && taskQuery.data?.status !== 'failed'
      ? initial.resultUrl
      : undefined);
  const operation = AI_TOOL_OPERATION[toolId];
  const utility = UTILITY_OPERATION[toolId];
  const utilityAvailability = useQuery({
    queryKey: ['creative-utility-availability'],
    queryFn: () =>
      apiGet<Record<string, { enabled: boolean; credits: number }>>(
        '/api/studio/utility'
      ),
    enabled: Boolean(utility),
  });
  const utilityStatus = utility
    ? utilityAvailability.data?.[utility]
    : undefined;
  const compatibleModels = useMemo(
    () =>
      SELECTABLE_CREATIVE_MODELS.filter(
        (model) => !operation || model.operations.includes(operation as never)
      ),
    [operation]
  );
  const activeModel =
    compatibleModels.find((model) => model.id === modelId) ||
    compatibleModels[0];

  useEffect(() => {
    if (activeModel && activeModel.id !== modelId) setModelId(activeModel.id);
  }, [activeModel, modelId]);

  useEffect(() => {
    if (toolId !== 'T11') return;
    const mapped = uploads
      .filter((item) => item.status === 'uploaded' && item.url)
      .map((item, index) => ({
        id: item.id,
        name: `Image ${index + 1}`,
        src: item.preview || item.url!,
        opacity: 100,
        visible: true,
        locked: false,
        x: 50,
        y: 50,
        scale: 100,
        rotation: 0,
      }));
    setLayers((current) =>
      mapped.map((layer) => {
        const previous =
          current.find((item) => item.src === layer.src) ||
          initial.layers?.find((item) => item.src === layer.src);
        return previous ? { ...previous, id: layer.id } : layer;
      })
    );
  }, [toolId, uploads]);

  useEffect(() => {
    if (taskQuery.data?.status === 'failed')
      toast.error(taskQuery.data.errorMessage || 'The operation failed.');
  }, [taskQuery.data?.errorMessage, taskQuery.data?.status]);

  const runMutation = useMutation({
    mutationFn: async () => {
      if (!session?.user)
        throw new Error('Sign in to run paid image processing.');
      if (utility) {
        if (!source?.url) throw new Error('Upload an image first.');
        const imageUrl = new URL(source.url, window.location.origin).href;
        return apiPost<{ id: string }>('/api/studio/utility', {
          operation: utility,
          imageUrl,
          scale,
        });
      }
      if (operation && activeModel) {
        let sourceUrl = source?.url;
        let maskUrl: string | undefined;
        if (['T07', 'T08', 'T23'].includes(toolId) && !drawingData)
          throw new Error('Draw the editable area before submitting.');
        if (drawingData && toolId === 'T22' && !sourceUrl) {
          sourceUrl = await uploadImageFile(
            dataUrlToFile(drawingData, 'sketch.png')
          );
        }
        if (drawingData && ['T07', 'T08', 'T23'].includes(toolId)) {
          maskUrl = await uploadImageFile(
            dataUrlToFile(drawingData, 'selection-mask.png')
          );
        }
        if (operation !== 'generate' && !sourceUrl)
          throw new Error('Upload an image first.');
        if (sourceUrl)
          sourceUrl = new URL(sourceUrl, window.location.origin).href;
        const finalPrompt =
          toolId === 'T20'
            ? `${logoStyle} logo for ${brand.name || 'a new brand'} in ${industry || 'a modern industry'}. ${prompt}`
            : toolId === 'T06'
              ? `${lighting}. ${prompt}`
              : toolId === 'T09'
                ? `Extend the image to a ${x * 20} by ${y * 20} canvas. Preserve the original image exactly. ${prompt}`
                : toolId === 'T22'
                  ? `Follow the sketch structure at ${amount}% strength. ${prompt}`
                  : prompt;
        if (!finalPrompt.trim())
          throw new Error('Describe the result you want.');
        const references = seedreamWorkflowsV2Enabled
          ? studioRef.current?.references
          : undefined;
        if (
          references &&
          (operation !== 'edit' || activeModel.id !== 'seedream-5.5')
        )
          throw new Error(
            'Saved reference sets currently require Seedream 5.5 editing.'
          );
        const rolePrompt = references
          ? referencePrompt(references.set, Boolean(sourceUrl))
          : '';
        return apiPost<{ id: string }>('/api/studio/run', {
          model: activeModel.id,
          operation,
          prompt: rolePrompt ? `${finalPrompt}\n${rolePrompt}` : finalPrompt,
          imageUrls: [
            ...(sourceUrl ? [sourceUrl] : []),
            ...(references?.urls || []),
          ],
          size: activeModel.sizes[0],
          outputFormat: 'png',
          maskUrl,
        });
      }
      throw new Error(
        'This operation runs locally; use its export or save action.'
      );
    },
    onSuccess: ({ id }) => setTaskId(id),
    onError: (error: Error) => toast.error(error.message),
  });
  const isWorking =
    runMutation.isPending ||
    flowBusy ||
    (Boolean(taskId) &&
      !['success', 'failed'].includes(taskQuery.data?.status || ''));

  useEffect(() => {
    onBusyChange?.(isWorking || productExporting);
    return () => onBusyChange?.(false);
  }, [isWorking, productExporting, onBusyChange]);
  function runRemote() {
    if (!session?.user) {
      window.sessionStorage.setItem(
        'image-studio:tool-draft',
        JSON.stringify({ toolId, prompt, modelId })
      );
      window.location.href = `${localizeHref('/sign-up')}?callbackUrl=${encodeURIComponent(localizeHref(authReturnPath || tool.path))}`;
      return;
    }
    setTaskId(undefined);
    runMutation.mutate();
  }

  async function waitForTask(id: string) {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const task = await apiGet<Task>(`/api/images/${id}`);
      if (task.status === 'success') {
        const url = task.images?.[0]?.imageUrl;
        if (!url)
          throw new Error('The completed task did not return an image.');
        return url;
      }
      if (task.status === 'failed')
        throw new KitTaskFailed(task.errorMessage || 'The image task failed.');
      await new Promise((resolve) => window.setTimeout(resolve, 2000));
    }
    throw new Error(
      'The task is still running. Check your history for the result.'
    );
  }

  function requireSignIn() {
    if (session?.user) return false;
    window.sessionStorage.setItem(
      'image-studio:tool-draft',
      JSON.stringify({ toolId, prompt, modelId })
    );
    window.location.href = `${localizeHref('/sign-up')}?callbackUrl=${encodeURIComponent(localizeHref(authReturnPath || tool.path))}`;
    return true;
  }

  async function exportProductKit() {
    if (productExporting) return;
    setProductExporting(true);
    try {
      const jobs =
        productKit?.jobs.filter(
          (job) => job.status === 'success' && job.taskId
        ) || [];
      if (!jobs.length || jobs.length > 4)
        throw new Error('No completed product images');
      const files = [];
      for (const job of jobs) {
        if (files.length)
          await new Promise((resolve) => setTimeout(resolve, 800));
        const blob = await apiGetBlob(
          `/api/images/${encodeURIComponent(job.taskId!)}/preview`
        );
        if (blob.size > 30 * 1024 * 1024)
          throw new Error('Image exceeds export budget');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (
          bytes[0] !== 137 ||
          bytes[1] !== 80 ||
          bytes[2] !== 78 ||
          bytes[3] !== 71
        )
          throw new Error('Expected PNG output');
        files.push({
          name: `product-${productScenes.indexOf(job.scene as (typeof productScenes)[number]) + 1}.png`,
          bytes,
        });
      }
      const url = URL.createObjectURL(boundedLayerZip(files)),
        link = document.createElement('a');
      link.href = url;
      await claimLocalArtworkExport();
      link.download = 'product-kit.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackWorkflowEvent('workflow_export', {
        workflow: 'product_set',
        format: 'zip',
        count: jobs.length,
      });
    } catch (error) {
      trackWorkflowEvent('workflow_export_failed', {
        workflow: 'product_set',
        format: 'zip',
      });
      toast.error(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setProductExporting(false);
    }
  }
  async function runProductSet() {
    if (requireSignIn() || !source?.url) {
      if (session?.user) toast.error('Upload a product image first.');
      return;
    }
    if (!selectedOutputs.length) {
      toast.error('Choose at least one output.');
      return;
    }
    const model =
      CREATIVE_MODELS.find(
        (item) => item.id === modelId && item.operations.includes('edit')
      ) || CREATIVE_MODELS.find((item) => item.operations.includes('edit'))!;
    if (seedreamWorkflowsV2Enabled) {
      if (productRunning.current) return;
      trackWorkflowEvent('workflow_open', { workflow: 'product_set' });
      productRunning.current = true;
      setFlowBusy(true);
      try {
        if (productProjectId.current && !productRestored.current)
          throw new Error(
            display(
              'Wait for the saved project to load before continuing.',
              '请等待已保存的项目加载完成后再继续。',
              spanishPublicLabel(
                '保存済みプロジェクトの読み込み完了をお待ちください。',
                getLocale()
              )
            )
          );
        const scenes = productScenes.filter((scene) =>
          selectedOutputs.includes(scene)
        );
        if (scenes.length !== selectedOutputs.length)
          throw new Error('Invalid product scenes');
        const imageUrls = [new URL(source.url, window.location.origin).href];
        const signature = JSON.stringify({
          model: model.id,
          prompt,
          imageUrls,
          scenes,
        });
        const requestFor = (scene: string) => ({
          model: model.id,
          operation: 'edit',
          prompt: `Create a ${scene.toLowerCase()} product image. Image 1 is the authorized product reference. Preserve its shape, label, and proportions; consistency must be inspected. ${prompt}`,
          imageUrls,
          size: model.sizes[0],
          outputFormat: 'png',
          outputCount: 1,
        });
        const parentAssetId = imageUrls[0].match(
          /\/api\/studio\/assets\/(asset_[a-f0-9]{40})$/
        )?.[1];
        const referenceSetId = parentAssetId
          ? `product-${parentAssetId}`
          : undefined;
        const persistProduct = async (next: ImageKit) => {
          if (parentAssetId)
            next = {
              ...next,
              jobs: next.jobs.map((job) => ({
                ...job,
                parentAssetId,
                referenceSetId,
              })),
            };
          const referenceState = parentAssetId
            ? {
                assets: [
                  {
                    id: parentAssetId,
                    url: imageUrls[0],
                    version: 1,
                    operation: 'upload',
                    createdAt: new Date().toISOString(),
                  },
                  ...next.jobs
                    .filter(
                      (job) => job.status === 'success' && job.url && job.taskId
                    )
                    .map((job) => ({
                      id: job.taskId!,
                      url: job.url!,
                      sourceTaskId: job.taskId,
                      parentAssetId,
                      version: 2,
                      operation: 'edit',
                      createdAt: new Date().toISOString(),
                    })),
                ],
                referenceSets: [
                  {
                    id: referenceSetId!,
                    name: 'Product reference',
                    items: [
                      { assetId: parentAssetId, role: 'Product' as const },
                    ],
                  },
                ],
                activeReferenceSetId: referenceSetId,
              }
            : {};

          const saved = await apiPost<{ id: string }>('/api/studio/projects', {
            id: productProjectId.current || undefined,
            title: 'Product image set',
            state: {
              ...createEmptyStudioState(),
              ...referenceState,
              productKit: { ...next, modelId: model.id, prompt, imageUrls },
            },
          });
          trackWorkflowEvent('workflow_saved', {
            workflow: 'product_set',
            count: next.jobs.length,
          });
          productProjectId.current = saved.id;
          productRestored.current = true;
          const url = new URL(location.href);
          url.searchParams.set('productProject', saved.id);
          history.replaceState(null, '', url);
          setProductKit(next);
          setStatuses(next.jobs.map((job) => `${job.scene}: ${job.status}`));
          setBatchDownloads(
            next.jobs
              .filter((job) => job.status === 'success' && job.url)
              .map((job) => ({
                name: `${job.scene}.png`,
                url: job.url!,
                taskId: job.taskId,
              }))
          );
        };
        let plan: ImageKit;
        {
          const jobs: ImageKit['jobs'] = reusableProductJobs(
            productKit,
            signature,
            scenes
          );
          for (const scene of scenes) {
            if (jobs.some((job) => job.scene === scene)) continue;
            if (jobs.length)
              await new Promise((resolve) => setTimeout(resolve, 600));
            const quote = await apiPost<GenerationQuote>(
              '/api/studio/quote',
              requestFor(scene)
            );
            jobs.push({
              scene,
              intent: crypto.randomUUID(),
              status: 'ready',
              credits: quote.credits,
              version: quote.version,
            });
          }
          plan = { signature, jobs };
          setProductKit(plan);
        }
        plan = {
          ...plan,
          jobs: plan.jobs.map((job) =>
            job.status === 'failed'
              ? {
                  ...job,
                  taskId: undefined,
                  intent: crypto.randomUUID(),
                  status: 'ready',
                }
              : job
          ),
        };
        const pending = plan.jobs.filter((job) => job.status !== 'success');
        if (!pending.length) {
          await persistProduct(plan);
          return;
        }
        const total = pending
          .filter((job) => !job.taskId)
          .reduce((sum, job) => sum + job.credits, 0);
        const details = pending
          .map(
            (job) =>
              `${job.scene}: ${job.taskId ? m['notice_ui.resume']() : m['notice_ui.credits']({ count: job.credits })}`
          )
          .join('\n');
        if (
          !window.confirm(
            `${details}\n${m['notice_ui.charge']()}: ${m['notice_ui.credits']({ count: total })}\n${m['notice_ui.continue']()}`
          )
        )
          return;
        setProductKit(plan);
        await new Promise((resolve) => setTimeout(resolve, 600));
        await executeImageKit(plan, {
          submit: (job) =>
            apiPost<{ id: string }>('/api/studio/run', {
              ...requestFor(job.scene),
              clientIntentId: job.intent,
              confirmedCredits: job.credits,
              pricingVersion: job.version,
            }),
          result: waitForTask,
          changed: async (next) => {
            // Durable intent journal must succeed before executeImageKit submits.
            await persistProduct(next);
            for (const job of next.jobs)
              if (job.status === 'success' && job.url)
                studioRef.current?.onResult(job.url, job.taskId);
            setStatuses(next.jobs.map((job) => `${job.scene}: ${job.status}`));
            setBatchDownloads(
              next.jobs
                .filter((job) => job.status === 'success' && job.url)
                .map((job) => ({
                  name: `${job.scene}.png`,
                  url: job.url!,
                  taskId: job.taskId,
                }))
            );
          },
        });
      } catch (error) {
        trackWorkflowEvent('workflow_error', { workflow: 'product_set' });
        toast.error(
          error instanceof Error ? error.message : 'Image set failed.'
        );
      } finally {
        trackWorkflowEvent('workflow_exit', { workflow: 'product_set' });
        productRunning.current = false;
        setFlowBusy(false);
      }
      return;
    }
    setFlowBusy(true);
    setStatuses([]);
    setBatchDownloads([]);
    const completed: BatchDownload[] = [];
    try {
      for (let index = 0; index < selectedOutputs.length; index += 1) {
        const output = selectedOutputs[index];
        setStatuses((current) => [...current, `${output}: submitted`]);
        const task = await apiPost<{ id: string }>('/api/studio/run', {
          model: model.id,
          operation: 'edit',
          prompt: `Create a ${output.toLowerCase()} product image. Keep the product identity, shape, label, and proportions unchanged. ${prompt}`,
          imageUrls: [new URL(source.url, window.location.origin).href],
          size: model.sizes[0],
          outputFormat: 'png',
        });
        const url = await waitForTask(task.id);
        completed.push({ name: `${output}.png`, url, taskId: task.id });
        setBatchDownloads([...completed]);
        studioRef.current?.onResult(url, task.id);
        setStatuses((current) => [
          ...current.filter((status) => !status.startsWith(`${output}:`)),
          `${output}: completed`,
        ]);
      }
    } catch (error) {
      const failedOutput = selectedOutputs[completed.length];
      setStatuses((current) => [
        ...current.filter((status) => !status.startsWith(`${failedOutput}:`)),
        `${failedOutput}: failed`,
      ]);
      toast.error(error instanceof Error ? error.message : 'Image set failed.');
    } finally {
      setFlowBusy(false);
    }
  }

  async function addTextAsset(imageUrl: string) {
    const image = await loadImage(imageUrl);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable.');
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = color;
    ctx.font = `700 ${Math.max(12, fontSize)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, (x / 100) * canvas.width, (y / 100) * canvas.height);
    return uploadImageFile(
      new File([await canvasBlob(canvas)], 'workflow-text.png', {
        type: 'image/png',
      })
    );
  }

  async function runWorkflow() {
    if (requireSignIn() || !source?.url) {
      if (session?.user) toast.error('Upload an image first.');
      return;
    }
    if (!steps.length) {
      toast.error('Add at least one step.');
      return;
    }
    const relightModel =
      CREATIVE_MODELS.find(
        (item) => item.id === modelId && item.operations.includes('relight')
      ) || CREATIVE_MODELS.find((item) => item.operations.includes('relight'))!;
    setFlowBusy(true);
    setStatuses([]);
    setBatchDownloads([]);
    const completed: BatchDownload[] = [];
    let currentUrl = new URL(source.url, window.location.origin).href;
    try {
      for (let index = 0; index < steps.length; index += 1) {
        const step = steps[index];
        let stepTaskId: string | undefined;
        const prefix = `Step ${index + 1}: ${step}`;
        setStatuses((current) => [...current, `${prefix} · running`]);
        if (step === 'Remove background' || step === 'Upscale') {
          const task = await apiPost<{ id: string }>('/api/studio/utility', {
            operation: step === 'Upscale' ? 'upscale' : 'remove-background',
            imageUrl: currentUrl,
            scale,
          });
          currentUrl = await waitForTask(task.id);
          stepTaskId = task.id;
        } else if (step === 'Relight') {
          const task = await apiPost<{ id: string }>('/api/studio/run', {
            model: relightModel.id,
            operation: 'relight',
            prompt: `${lighting}. Keep subject identity and geometry unchanged. ${prompt}`,
            imageUrls: [currentUrl],
            size: relightModel.sizes[0],
            outputFormat: 'png',
          });
          currentUrl = await waitForTask(task.id);
          stepTaskId = task.id;
        } else if (step === 'Add text') {
          currentUrl = await addTextAsset(currentUrl);
        } else if (step !== 'Export') {
          throw new Error(`Unsupported workflow step: ${step}`);
        }
        completed.push({
          name: `${index + 1}-${step}.png`,
          url: currentUrl,
          taskId: stepTaskId,
        });
        setBatchDownloads([...completed]);
        studioRef.current?.onResult(currentUrl, stepTaskId);
        setStatuses((current) => [
          ...current.filter((status) => !status.startsWith(prefix)),
          `${prefix} · completed`,
        ]);
      }
    } catch (error) {
      const failedPrefix = `Step ${completed.length + 1}: ${steps[completed.length]}`;
      setStatuses((current) => [
        ...current.filter((status) => !status.startsWith(failedPrefix)),
        `${failedPrefix} · failed`,
      ]);
      toast.error(error instanceof Error ? error.message : 'Workflow failed.');
    } finally {
      setFlowBusy(false);
    }
  }

  async function exportLocal() {
    if (toolId === 'T19') {
      const safe = sanitizeSvgMarkup(svg)
        .replace(/\swidth\s*=\s*(?:"[^"]*"|'[^']*')/i, '')
        .replace(/<svg\b/i, `<svg width="${Math.max(1, svgWidth)}"`);
      await downloadBlob(safe, 'image/svg+xml', 'edited-artwork.svg');
      return;
    }
    if (!preview) {
      toast.error('Upload an image first.');
      return;
    }
    if (toolId === 'T11') {
      const visibleLayers = layers.filter((layer) => layer.visible);
      if (!visibleLayers.length) {
        toast.error('Keep at least one layer visible.');
        return;
      }
      const images = await Promise.all(
        visibleLayers.map((layer) => loadImage(layer.src))
      );
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(...images.map((image) => image.naturalWidth));
      canvas.height = Math.max(...images.map((image) => image.naturalHeight));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      images.forEach((image, index) => {
        const layer = visibleLayers[index];
        ctx.save();
        ctx.globalAlpha = visibleLayers[index].opacity / 100;
        ctx.translate(
          (layer.x / 100) * canvas.width,
          (layer.y / 100) * canvas.height
        );
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.scale(layer.scale / 100, layer.scale / 100);
        ctx.drawImage(
          image,
          -canvas.width / 2,
          -canvas.height / 2,
          canvas.width,
          canvas.height
        );
        ctx.restore();
      });
      const url = URL.createObjectURL(await canvasBlob(canvas));
      await triggerDownload(url, 'layer-composite.png');
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const image = await loadImage(preview);
    const canvas = document.createElement('canvas');
    const resizePresets: Record<string, Array<[string, number, number]>> = {
      social: [
        ['instagram-post', 1080, 1080],
        ['instagram-story', 1080, 1920],
      ],
      youtube: [
        ['youtube-thumbnail', 1280, 720],
        ['youtube-community', 1080, 1080],
      ],
      store: [
        ['store-square', 1200, 1200],
        ['store-landscape', 1600, 900],
      ],
    };
    if (toolId === 'T15') {
      for (const [name, width, height] of resizePresets[outputSet]) {
        canvas.width = width;
        canvas.height = height;
        const resized = canvas.getContext('2d');
        if (!resized) continue;
        resized.clearRect(0, 0, width, height);
        const ratio =
          fit === 'cover'
            ? Math.max(width / image.naturalWidth, height / image.naturalHeight)
            : Math.min(
                width / image.naturalWidth,
                height / image.naturalHeight
              );
        const drawWidth = image.naturalWidth * ratio;
        const drawHeight = image.naturalHeight * ratio;
        if (fit === 'extend') {
          resized.fillStyle = color2;
          resized.fillRect(0, 0, width, height);
        }
        resized.drawImage(
          image,
          (width - drawWidth) / 2,
          (height - drawHeight) / 2,
          drawWidth,
          drawHeight
        );
        const url = URL.createObjectURL(await canvasBlob(canvas));
        await triggerDownload(url, `${name}.png`);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      return;
    }
    canvas.width = Math.max(1, image.naturalWidth);
    canvas.height = Math.max(1, image.naturalHeight);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (toolId === 'T04') {
      const gradient = ctx.createLinearGradient(
        0,
        0,
        canvas.width,
        canvas.height
      );
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color2);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.save();
    if (toolId === 'T05') {
      ctx.shadowColor = `rgba(0,0,0,${amount / 100})`;
      ctx.shadowBlur = amount2;
      ctx.shadowOffsetX = Math.round((x - 50) / 2);
      ctx.shadowOffsetY = Math.round((y - 50) / 2);
    }
    if (toolId === 'T13') {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      const cropScale = 100 / crop;
      ctx.scale(cropScale, cropScale);
      ctx.translate(-canvas.width / 2, -canvas.height / 2);
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    if (toolId === 'T12') {
      ctx.fillStyle = color;
      ctx.font = `700 ${Math.max(12, fontSize)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(text, (x / 100) * canvas.width, (y / 100) * canvas.height);
    }
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    if (blob)
      await downloadBlob(blob, 'image/png', `${tool.path.slice(1)}.png`);
  }

  async function runLocalFlow(retryFailed = false) {
    if (toolId === 'T16') {
      window.localStorage.setItem(
        'image-studio:brand-kit',
        JSON.stringify({
          ...brand,
          logo: brandLogoUploads.find((item) => item.url)?.url || null,
        })
      );
      toast.success('Brand kit saved in this browser.');
      return;
    }
    if (toolId === 'T24') {
      window.localStorage.setItem(
        'image-studio:prompt-recipe',
        JSON.stringify({ template, brand: brand.name, industry, prompt })
      );
      toast.success('A private recipe copy was saved in this browser.');
      return;
    }
    if (toolId === 'T14') {
      setFlowBusy(true);
      if (!retryFailed) {
        setStatuses([]);
        setBatchDownloads((items) => {
          items.forEach((item) => URL.revokeObjectURL(item.url));
          return [];
        });
      }
      const failed: number[] = [];
      try {
        const completed: BatchDownload[] = retryFailed
          ? [...batchDownloads]
          : [];
        for (let index = 0; index < uploads.length; index += 1) {
          if (retryFailed && !failedBatchItems.includes(index)) continue;
          const item = uploads[index];
          setStatuses((current) => [
            ...current.filter(
              (status) => !status.startsWith(`Image ${index + 1}:`)
            ),
            `Image ${index + 1}: processing`,
          ]);
          try {
            const image = await loadImage(item.preview || item.url!);
            const canvas = document.createElement('canvas');
            const ratio = Math.min(1, 1600 / image.naturalWidth);
            canvas.width = Math.round(image.naturalWidth * ratio);
            canvas.height = Math.round(image.naturalHeight * ratio);
            canvas
              .getContext('2d')
              ?.drawImage(image, 0, 0, canvas.width, canvas.height);
            completed.push({
              name: `optimized-${index + 1}.png`,
              url: URL.createObjectURL(await canvasBlob(canvas)),
            });
            setBatchDownloads([...completed]);
            setStatuses((current) => [
              ...current.filter(
                (status) => !status.startsWith(`Image ${index + 1}:`)
              ),
              `Image ${index + 1}: completed`,
            ]);
          } catch {
            failed.push(index);
            setStatuses((current) => [
              ...current.filter(
                (status) => !status.startsWith(`Image ${index + 1}:`)
              ),
              `Image ${index + 1}: failed`,
            ]);
          }
        }
        setFailedBatchItems(failed);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Batch processing failed.'
        );
      } finally {
        setFlowBusy(false);
      }
      return;
    }
    if (toolId === 'T21') {
      window.sessionStorage.setItem(
        'image-studio:selected-template',
        JSON.stringify({ template, brand: brand.name, prompt })
      );
      const destinations: Record<string, string> = {
        'Product launch': '/ai-product-photo-generator',
        'Event poster': '/ai-poster-generator',
        'Video cover': '/ai-youtube-thumbnail-generator',
        'Minimal logo': '/ai-logo-generator',
      };
      window.location.href = destinations[template] || '/ai-image-generator';
      return;
    }
    void exportLocal();
  }

  async function copyRedactedRecipe() {
    const shareCopy = {
      template,
      variables: ['brand', 'audience'],
      direction: prompt,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(shareCopy, null, 2));
      toast.success('A redacted recipe was copied without private values.');
    } catch {
      toast.error('Clipboard access is unavailable in this browser.');
    }
  }

  const draft: StudioToolDraft = useMemo(
    () => ({
      prompt,
      modelId,
      color,
      color2,
      amount,
      amount2,
      x,
      y,
      text,
      fontSize,
      rotation,
      flipX,
      flipY,
      crop,
      fit,
      outputSet,
      scale,
      svgWidth,
      lighting,
      svg,
      brand,
      selectedOutputs,
      productKit,
      steps,
      template,
      industry,
      logoStyle,
      layers,
      drawingData,
      drawingSourceUrl:
        toolId === 'T22' ? '' : preview || studio?.sourceUrl || '',
      selectionMode,
      noteMode,
      uploadUrls: uploads
        .filter((item) => item.status === 'uploaded' && item.url)
        .map((item) => item.url!),
      brandLogoUrl:
        brandLogoUploads.find((item) => item.status === 'uploaded')?.url || '',
      resultUrl,
      resultTaskId: taskId,
      outputs: batchDownloads.filter((item) =>
        Boolean(safeStudioSource(item.url))
      ),
      statuses,
    }),
    [
      prompt,
      modelId,
      color,
      color2,
      amount,
      amount2,
      x,
      y,
      text,
      fontSize,
      rotation,
      flipX,
      flipY,
      crop,
      fit,
      outputSet,
      scale,
      svgWidth,
      lighting,
      svg,
      brand,
      selectedOutputs,
      productKit,
      steps,
      template,
      industry,
      logoStyle,
      layers,
      drawingData,
      selectionMode,
      noteMode,
      uploads,
      brandLogoUploads,
      preview,
      studio?.sourceUrl,
      resultUrl,
      taskId,
      batchDownloads,
      statuses,
    ]
  );
  useEffect(() => {
    studioRef.current?.onDraft(draft);
  }, [draft]);
  useEffect(() => {
    studioRef.current?.onBusy(isWorking);
  }, [isWorking]);
  const reportedResult = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (
      resultUrl &&
      taskQuery.data?.status === 'success' &&
      reportedResult.current !== resultUrl
    ) {
      reportedResult.current = resultUrl;
      studioRef.current?.onResult(resultUrl, taskId);
    }
  }, [resultUrl, taskId, taskQuery.data?.status]);

  const needsUpload = !['T01', 'T16', 'T19', 'T20', 'T21', 'T24'].includes(
    toolId
  );
  const allowsMultiple = ['T11', 'T14'].includes(toolId);
  // Keep defaults stable during uploads/removals. Recreating this array on each
  // render makes the uploader restore a deleted example over a new local file.
  const uploadDefaults = useMemo(
    () =>
      exampleVersion
        ? [tool.image]
        : allowsMultiple && initial.uploadUrls?.length
          ? initial.uploadUrls
          : toolId === 'T11' && initial.layers?.length
            ? initial.layers.map((layer) => layer.src)
            : handoffPreview
              ? [handoffPreview]
              : undefined,
    [
      exampleVersion,
      tool.image,
      allowsMultiple,
      initial,
      toolId,
      handoffPreview,
    ]
  );

  return (
    <div
      className={
        studio
          ? `studio-tool-workspace studio-layout-${STUDIO_TOOL_LAYOUTS[toolId]}`
          : 'border-border bg-card shadow-foreground/5 mt-10 grid max-w-full overflow-hidden rounded-[2rem] border shadow-2xl lg:grid-cols-[minmax(0,26rem)_1fr]'
      }
    >
      <AccountStatusNotice />
      <div
        className={
          studio ? 'studio-tool-controls' : 'min-w-0 space-y-5 p-4 sm:p-7'
        }
      >
        {studio ? (
          <h2 className="studio-controls-label">{studio.copy.controls}</h2>
        ) : (
          <div className="border-border bg-muted/20 -mx-4 -mt-4 flex items-center justify-between gap-3 border-b px-4 py-4 sm:-mx-7 sm:-mt-7 sm:px-7 sm:py-5">
            <div className="flex items-center gap-3">
              <CreativeToolTile toolId={toolId} />
              <div>
                <p className="text-sm font-semibold">
                  {translated?.[0] ?? tool.name}
                </p>
                <p className="text-muted-foreground text-xs">
                  {words?.controls || 'Configure the input'}
                </p>
              </div>
            </div>
            <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[.12em] uppercase">
              {words ? '01' : 'Step 01'}
            </span>
          </div>
        )}
        {needsUpload ? (
          <div className="space-y-2">
            <ImageUploader
              key={`${toolId}-${exampleVersion}-${handoffPreview || 'upload'}`}
              allowMultiple={allowsMultiple}
              maxImages={allowsMultiple ? 20 : 1}
              maxSizeMB={10}
              title={
                studio?.copy.upload ||
                (allowsMultiple
                  ? words?.uploadMany || 'Upload images'
                  : words?.upload || m['tool_flow.empty_title']())
              }
              emptyHint={
                words?.fileHint || 'PNG, JPG or WebP, up to 10MB each.'
              }
              defaultPreviews={uploadDefaults}
              onChange={(items) => {
                setUploads(items);
                const url = items.find(
                  (item) => item.status === 'uploaded' && item.url
                )?.url;
                if (url) studioRef.current?.onSource?.(url);
              }}
            />
            <button
              type="button"
              onClick={() => {
                const url = new URL(tool.image, window.location.origin).href;
                setHandoffPreview(url);
                setUploads([
                  {
                    id: `example-${toolId}`,
                    preview: url,
                    url,
                    status: 'uploaded',
                  },
                ]);
                studioRef.current?.onSource?.(url);
                setExampleVersion((version) => version + 1);
              }}
              className="text-primary min-h-10 text-xs font-semibold"
            >
              {studio?.copy.tryExample ||
                words?.example ||
                'Use an example image'}
            </button>
          </div>
        ) : null}

        {[
          'T01',
          'T02',
          'T06',
          'T07',
          'T08',
          'T09',
          'T20',
          'T22',
          'T23',
        ].includes(toolId) ? (
          <div>
            <p className="mb-2 text-sm font-semibold">Model</p>
            <ModelPicker
              value={activeModel?.id}
              options={compatibleModels.map((model) => ({
                id: model.id,
                label: model.label,
                credits:
                  model.credits[
                    (operation || 'generate') as keyof typeof model.credits
                  ],
              }))}
              onChange={setModelId}
              ariaLabel={display(
                'Model',
                '模型',
                spanishPublicLabel('モデル', getLocale())
              )}
            />
          </div>
        ) : null}

        {toolId === 'T04' ? (
          <>
            <FieldTitle>
              {display(
                'Background',
                spanishPublicLabel('背景', getLocale()),
                spanishPublicLabel('背景', getLocale())
              )}
            </FieldTitle>
            <div className="grid grid-cols-2 gap-3">
              <Color
                label={display(
                  'Start color',
                  '起始颜色',
                  spanishPublicLabel('開始色', getLocale())
                )}
                value={color}
                onChange={setColor}
              />
              <Color
                label={display(
                  'End color',
                  '结束颜色',
                  spanishPublicLabel('終了色', getLocale())
                )}
                value={color2}
                onChange={setColor2}
              />
            </div>
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={display(
                'Optional: describe a generated scene instead of a local gradient',
                '如需生成背景，可描述场景',
                spanishPublicLabel(
                  '背景を生成する場合は場面を入力',
                  getLocale()
                )
              )}
            />
          </>
        ) : null}
        {toolId === 'T05' ? (
          <>
            <FieldTitle>
              {display(
                'Shadow controls',
                '阴影设置',
                spanishPublicLabel('影の設定', getLocale())
              )}
            </FieldTitle>
            <Range
              label={display(
                'Opacity',
                spanishPublicLabel('不透明度', getLocale()),
                spanishPublicLabel('不透明度', getLocale())
              )}
              value={amount}
              onChange={setAmount}
            />
            <Range
              label={display(
                'Blur',
                '模糊',
                spanishPublicLabel('ぼかし', getLocale())
              )}
              value={amount2}
              max={80}
              onChange={setAmount2}
            />
            <Range
              label={display(
                'Horizontal offset',
                '水平偏移',
                spanishPublicLabel('水平オフセット', getLocale())
              )}
              value={x}
              onChange={setX}
            />
            <Range
              label={display(
                'Vertical offset',
                '垂直偏移',
                spanishPublicLabel('垂直オフセット', getLocale())
              )}
              value={y}
              onChange={setY}
            />
          </>
        ) : null}
        {toolId === 'T06' ? (
          <>
            <FieldTitle>
              {display(
                'Lighting setup',
                '布光设置',
                spanishPublicLabel('照明設定', getLocale())
              )}
            </FieldTitle>
            <SiteSelect
              value={lighting}
              onChange={(event) => setLighting(event.target.value)}
              className="border-border bg-background min-h-11 w-full rounded-xl border px-3"
            >
              <option value="Warm window light">
                {display(
                  'Warm window light',
                  '暖色窗光',
                  spanishPublicLabel('暖かい窓明かり', getLocale())
                )}
              </option>
              <option value="Clean product studio">
                {display(
                  'Clean product studio',
                  '简洁商品棚拍',
                  spanishPublicLabel('すっきりした商品撮影照明', getLocale())
                )}
              </option>
              <option value="Soft overcast daylight">
                {display(
                  'Soft overcast daylight',
                  '柔和阴天光',
                  spanishPublicLabel('曇りの日のやわらかな光', getLocale())
                )}
              </option>
            </SiteSelect>
          </>
        ) : null}
        {['T07', 'T08'].includes(toolId) ? (
          <>
            <FieldTitle>
              {display(
                'Selection',
                '选区',
                spanishPublicLabel('選択範囲', getLocale())
              )}
            </FieldTitle>
            <div className="grid grid-cols-2 gap-2">
              {(['brush', 'eraser'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectionMode(item)}
                  className={`min-h-11 rounded-xl border text-sm capitalize ${selectionMode === item ? 'border-primary bg-primary/10' : 'border-border'}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <Range
              label={display(
                'Brush size',
                '画笔大小',
                spanishPublicLabel('ブラシサイズ', getLocale())
              )}
              value={amount2}
              max={80}
              onChange={setAmount2}
            />
            {!studio && (
              <DrawingCanvas
                mode={selectionMode}
                brushSize={amount2}
                onChange={setDrawingData}
                label={display(
                  'Paint the editable area in white',
                  '用白色涂出编辑区域',
                  spanishPublicLabel('編集する範囲を白で塗る', getLocale())
                )}
              />
            )}
          </>
        ) : null}
        {toolId === 'T09' ? (
          <>
            <FieldTitle>
              {display(
                'New canvas boundary',
                '新画布边界',
                spanishPublicLabel('拡張後のキャンバス', getLocale())
              )}
            </FieldTitle>
            <div className="grid grid-cols-2 gap-3">
              <NumberInput
                label={display(
                  'Width',
                  '宽度',
                  spanishPublicLabel('幅', getLocale())
                )}
                value={x * 20}
                onChange={(value) =>
                  setX(Math.max(32, Math.min(204, Math.round(value / 20))))
                }
              />
              <NumberInput
                label={display(
                  'Height',
                  '高度',
                  spanishPublicLabel('高さ', getLocale())
                )}
                value={y * 20}
                onChange={(value) =>
                  setY(Math.max(32, Math.min(204, Math.round(value / 20))))
                }
              />
            </div>
            <p className="text-muted-foreground text-xs">
              The original image remains protected in the selected anchor
              position.
            </p>
          </>
        ) : null}
        {toolId === 'T10' ? (
          <>
            <FieldTitle>
              {display(
                'Upscale size',
                '放大倍数',
                spanishPublicLabel('拡大倍率', getLocale())
              )}
            </FieldTitle>
            <div className="grid grid-cols-2 gap-2">
              {([2, 4] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setScale(value)}
                  className={`min-h-11 rounded-xl border text-sm font-semibold ${scale === value ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}
                >
                  {value}×
                </button>
              ))}
            </div>
          </>
        ) : null}
        {toolId === 'T11' ? (
          <LayerControls
            layers={layers}
            setLayers={setLayers}
            display={display}
          />
        ) : null}
        {toolId === 'T12' ? (
          <>
            <FieldTitle>
              {display(
                'Text style',
                '文字样式',
                spanishPublicLabel('文字の書式', getLocale())
              )}
            </FieldTitle>
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Color
                label={display(
                  'Text color',
                  '文字颜色',
                  spanishPublicLabel('文字色', getLocale())
                )}
                value={color}
                onChange={setColor}
              />
              <label className="text-xs font-semibold">
                {display(
                  'Font size',
                  '字号',
                  spanishPublicLabel('文字サイズ', getLocale())
                )}
                <Input
                  type="number"
                  value={fontSize}
                  onChange={(event) => setFontSize(Number(event.target.value))}
                  className="mt-2"
                />
              </label>
            </div>
            <Range
              label={display(
                'Horizontal position',
                spanishPublicLabel('水平位置', getLocale()),
                spanishPublicLabel('水平位置', getLocale())
              )}
              value={x}
              onChange={setX}
            />
            <Range
              label={display(
                'Vertical position',
                spanishPublicLabel('垂直位置', getLocale()),
                spanishPublicLabel('垂直位置', getLocale())
              )}
              value={y}
              onChange={setY}
            />
          </>
        ) : null}
        {toolId === 'T13' ? (
          <>
            <FieldTitle>
              {display(
                'Quick edits',
                '快速编辑',
                spanishPublicLabel('簡易編集', getLocale())
              )}
            </FieldTitle>
            <Range
              label={display(
                'Rotation',
                '旋转',
                spanishPublicLabel('回転', getLocale())
              )}
              value={rotation + 180}
              max={360}
              onChange={(value) => setRotation(value - 180)}
            />
            <Range
              label={display(
                'Crop / zoom',
                '裁切和缩放',
                spanishPublicLabel('切り抜き・拡大', getLocale())
              )}
              value={crop}
              min={50}
              onChange={setCrop}
            />
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFlipX((value) => !value)}
                className={`min-h-11 rounded-xl border text-sm ${flipX ? 'border-primary bg-primary/10' : 'border-border'}`}
              >
                {display(
                  'Flip X',
                  '水平翻转',
                  spanishPublicLabel('左右反転', getLocale())
                )}
              </button>
              <button
                type="button"
                onClick={() => setFlipY((value) => !value)}
                className={`min-h-11 rounded-xl border text-sm ${flipY ? 'border-primary bg-primary/10' : 'border-border'}`}
              >
                {display(
                  'Flip Y',
                  '垂直翻转',
                  spanishPublicLabel('上下反転', getLocale())
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRotation(0);
                  setFlipX(false);
                  setFlipY(false);
                  setCrop(100);
                }}
                className="border-border min-h-11 rounded-xl border text-sm"
              >
                {display(
                  'Reset',
                  '重置',
                  spanishPublicLabel('リセット', getLocale())
                )}
              </button>
            </div>
          </>
        ) : null}
        {toolId === 'T14' ? (
          <>
            <FieldTitle>
              {display(
                'Batch operation',
                '批量操作',
                spanishPublicLabel('一括操作', getLocale())
              )}
            </FieldTitle>
            <div className="border-border bg-muted/40 rounded-xl border p-3 text-sm">
              Resize oversized images to a maximum width of 1,600 px and export
              optimized PNG files locally.
            </div>
            <p className="text-muted-foreground text-xs">
              {uploads.length} items · item-level progress and failed-only retry
            </p>
          </>
        ) : null}
        {toolId === 'T15' ? (
          <>
            <FieldTitle>
              {display(
                'Output set',
                '输出尺寸组合',
                spanishPublicLabel('出力サイズの組み合わせ', getLocale())
              )}
            </FieldTitle>
            <SiteSelect
              value={outputSet}
              onChange={(event) => setOutputSet(event.target.value)}
              className="border-border bg-background min-h-11 w-full rounded-xl border px-3"
            >
              <option value="social">
                {display(
                  'Instagram post + story',
                  'Instagram 帖子与限时动态',
                  spanishPublicLabel(
                    'Instagram 投稿とストーリーズ',
                    getLocale()
                  )
                )}
              </option>
              <option value="youtube">
                {display(
                  'YouTube thumbnail + community',
                  'YouTube 缩略图与社区帖子',
                  spanishPublicLabel(
                    'YouTube サムネイルとコミュニティ投稿',
                    getLocale()
                  )
                )}
              </option>
              <option value="store">
                {display(
                  'Store square + landscape',
                  '店铺用方图与横图',
                  spanishPublicLabel('ストア用の正方形と横長', getLocale())
                )}
              </option>
            </SiteSelect>
            <div className="grid grid-cols-3 gap-2">
              {(['contain', 'cover', 'extend'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFit(value)}
                  className={`min-h-11 rounded-xl border text-xs capitalize ${fit === value ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}
                >
                  {value === 'extend' ? 'Pad' : value}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs leading-5">
              Pad adds canvas without inventing pixels. For generative
              extension, use the{' '}
              <Link
                href="/ai-image-extender"
                className="text-primary font-semibold"
              >
                AI Image Extender
              </Link>
              .
            </p>
          </>
        ) : null}
        {toolId === 'T16' ? (
          <>
            <ImageUploader
              maxImages={1}
              maxSizeMB={5}
              title={display(
                'Optional brand logo',
                '品牌标志（可选）',
                spanishPublicLabel('ブランドロゴ（任意）', getLocale())
              )}
              emptyHint="PNG, JPG or WebP. Signed-in uploads can be reused."
              defaultPreviews={
                initial.brandLogoUrl ? [initial.brandLogoUrl] : undefined
              }
              onChange={setBrandLogoUploads}
            />
            <BrandFields brand={brand} setBrand={setBrand} display={display} />
          </>
        ) : null}
        {toolId === 'T17' ? (
          <>
            <FieldTitle>
              {display(
                'Choose the image set',
                '选择商品图组合',
                spanishPublicLabel('商品画像の組み合わせを選ぶ', getLocale())
              )}
            </FieldTitle>
            <CheckList
              values={['White background', 'Studio', 'Lifestyle', 'Ad layout']}
              selected={selectedOutputs}
              setSelected={setSelectedOutputs}
            />
            <p className="text-muted-foreground text-xs">
              Estimated tasks: {selectedOutputs.length}. Estimated cost:{' '}
              {(CREATIVE_MODELS.find(
                (item) =>
                  item.id === modelId && item.operations.includes('edit')
              )?.credits.edit || 0) * selectedOutputs.length}{' '}
              credits.
            </p>
            <label className="block text-sm font-semibold">
              Model
              <SiteSelect
                value={modelId}
                onChange={(event) => setModelId(event.target.value)}
                className="border-border bg-background mt-2 min-h-11 w-full rounded-xl border px-3"
              >
                {SELECTABLE_CREATIVE_MODELS.filter((model) =>
                  model.operations.includes('edit')
                ).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label} · {model.credits.edit} credits minimum each
                  </option>
                ))}
              </SiteSelect>
            </label>
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={display(
                'Optional campaign direction; product identity remains locked',
                '可补充宣传方向，并保留商品原有特征',
                spanishPublicLabel(
                  '商品の特徴を維持したまま販促イメージを指定（任意）',
                  getLocale()
                )
              )}
            />
          </>
        ) : null}
        {toolId === 'T18' ? (
          <div className="border-border bg-muted/40 rounded-xl border p-3 text-sm leading-6">
            The vector service traces the uploaded artwork and returns an SVG.
            Detail and path smoothing are selected automatically by the
            provider.
          </div>
        ) : null}
        {toolId === 'T19' ? (
          <>
            <FieldTitle>
              {display(
                'SVG source',
                'SVG 源码',
                spanishPublicLabel('SVG ソース', getLocale())
              )}
            </FieldTitle>
            <Textarea
              value={svg}
              onChange={(event) => setSvg(event.target.value)}
              rows={8}
              className="font-mono text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <Color
                label={display(
                  'Primary color',
                  '主色',
                  spanishPublicLabel('メインカラー', getLocale())
                )}
                value={color}
                onChange={(value) => {
                  setColor(value);
                  setSvg((current) => current.replace(/#[0-9a-f]{6}/i, value));
                }}
              />
              <NumberInput
                label={display(
                  'Export width',
                  '导出宽度',
                  spanishPublicLabel('書き出し幅', getLocale())
                )}
                value={svgWidth}
                onChange={setSvgWidth}
              />
            </div>
          </>
        ) : null}
        {toolId === 'T20' ? (
          <>
            <BrandFields brand={brand} setBrand={setBrand} display={display} />
            <label className="block text-sm font-semibold">
              Industry
              <Input
                value={industry}
                onChange={(event) => setIndustry(event.target.value)}
                className="mt-2"
              />
            </label>
            <label className="block text-sm font-semibold">
              Logo type
              <SiteSelect
                value={logoStyle}
                onChange={(event) => setLogoStyle(event.target.value)}
                className="border-border bg-background mt-2 min-h-11 w-full rounded-xl border px-3"
              >
                <option value="Wordmark">
                  {display(
                    'Wordmark',
                    '文字标志',
                    spanishPublicLabel('文字ロゴ', getLocale())
                  )}
                </option>
                <option value="Icon">
                  {display(
                    'Icon',
                    '图标',
                    spanishPublicLabel('アイコン', getLocale())
                  )}
                </option>
                <option value="Combination mark">
                  {display(
                    'Combination mark',
                    '组合标志',
                    spanishPublicLabel('文字と図形のロゴ', getLocale())
                  )}
                </option>
              </SiteSelect>
            </label>
          </>
        ) : null}
        {toolId === 'T21' ? (
          <>
            <FieldTitle>
              {display(
                'Choose a template',
                '选择模板',
                spanishPublicLabel('テンプレートを選ぶ', getLocale())
              )}
            </FieldTitle>
            <div className="grid gap-2">
              {[
                'Product launch',
                'Event poster',
                'Video cover',
                'Minimal logo',
              ].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTemplate(item)}
                  className={`min-h-11 rounded-xl border px-3 text-left text-sm ${template === item ? 'border-primary bg-primary/10' : 'border-border'}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <Input
              value={brand.name}
              onChange={(event) =>
                setBrand((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              placeholder={display(
                'Brand or project name',
                '品牌或项目名称',
                spanishPublicLabel(
                  'ブランド名またはプロジェクト名',
                  getLocale()
                )
              )}
            />
          </>
        ) : null}
        {toolId === 'T22' ? (
          <>
            <FieldTitle>
              {display(
                'Sketch input',
                '草图输入',
                spanishPublicLabel('スケッチ入力', getLocale())
              )}
            </FieldTitle>
            {!studio && (
              <DrawingCanvas
                mode="brush"
                brushSize={Math.max(2, amount2)}
                onChange={setDrawingData}
                label={display(
                  'Draw a sketch, or upload one above',
                  '绘制草图，或在上方上传',
                  spanishPublicLabel(
                    'スケッチを描くか、上でアップロード',
                    getLocale()
                  )
                )}
                light
              />
            )}
            <Range
              label={display(
                'Follow sketch structure',
                '遵循草图结构',
                spanishPublicLabel('スケッチの構図に従う', getLocale())
              )}
              value={amount}
              onChange={setAmount}
            />
          </>
        ) : null}
        {toolId === 'T23' ? (
          <>
            <FieldTitle>
              {display(
                'Annotation tools',
                '标注工具',
                spanishPublicLabel('注釈ツール', getLocale())
              )}
            </FieldTitle>
            <div className="grid grid-cols-3 gap-2">
              {(['arrow', 'box', 'brush'] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setNoteMode(value)}
                  className={`min-h-11 rounded-xl border text-sm capitalize ${noteMode === value ? 'border-primary bg-primary/10' : 'border-border'}`}
                >
                  {value}
                </button>
              ))}
            </div>
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={display(
                '1. Replace the marked label. 2. Remove the boxed item...',
                '1. 替换标出的标签。2. 移除框内物体……',
                spanishPublicLabel(
                  '1. 印を付けたラベルを変更。2. 枠内の物を削除…',
                  getLocale()
                )
              )}
            />
            {!studio && (
              <DrawingCanvas
                mode={noteMode}
                brushSize={
                  noteMode === 'box' ? 22 : noteMode === 'arrow' ? 12 : amount2
                }
                onChange={setDrawingData}
                label={`Draw the ${noteMode} annotation area in white`}
              />
            )}
          </>
        ) : null}
        {toolId === 'T24' ? (
          <>
            <FieldTitle>
              {display(
                'Prompt recipe',
                '提示词方案',
                spanishPublicLabel('プロンプトの構成', getLocale())
              )}
            </FieldTitle>
            <SiteSelect
              value={template}
              onChange={(event) => setTemplate(event.target.value)}
              className="border-border bg-background min-h-11 w-full rounded-xl border px-3"
            >
              <option value="Product campaign">
                {display(
                  'Product campaign',
                  '商品推广',
                  spanishPublicLabel('商品キャンペーン', getLocale())
                )}
              </option>
              <option value="Poster">
                {display(
                  'Poster',
                  '海报',
                  spanishPublicLabel('ポスター', getLocale())
                )}
              </option>
              <option value="Editorial scene">
                {display(
                  'Editorial scene',
                  '编辑插图',
                  spanishPublicLabel('記事用のイメージ', getLocale())
                )}
              </option>
            </SiteSelect>
            <Input
              value={brand.name}
              onChange={(event) =>
                setBrand((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              placeholder="{brand}"
            />
            <Input
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              placeholder="{audience}"
            />
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={display(
                'Describe reusable visual directions',
                '描述可复用的视觉方向',
                spanishPublicLabel(
                  '繰り返し使う見た目の指示を入力',
                  getLocale()
                )
              )}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void copyRedactedRecipe()}
              className="min-h-11 w-full rounded-full"
            >
              Copy redacted share recipe
            </Button>
          </>
        ) : null}
        {toolId === 'T25' ? (
          <>
            <WorkflowFields steps={steps} setSteps={setSteps} />
            <p className="border-border bg-muted/40 rounded-xl border p-3 text-xs leading-5">
              Estimated maximum charge:{' '}
              {steps.reduce((total, step) => {
                if (step === 'Remove background') return total + 3;
                if (step === 'Upscale') return total + (scale === 4 ? 8 : 5);
                if (step === 'Relight') {
                  const model =
                    CREATIVE_MODELS.find(
                      (item) =>
                        item.id === modelId &&
                        item.operations.includes('relight')
                    ) ||
                    CREATIVE_MODELS.find((item) =>
                      item.operations.includes('relight')
                    );
                  return total + (model?.credits.relight || 0);
                }
                return total;
              }, 0)}{' '}
              credits. Local text and export steps cost 0 credits.
            </p>
            {steps.includes('Relight') ? (
              <label className="block text-sm font-semibold">
                Relight model
                <SiteSelect
                  value={modelId}
                  onChange={(event) => setModelId(event.target.value)}
                  className="border-border bg-background mt-2 min-h-11 w-full rounded-xl border px-3"
                >
                  {SELECTABLE_CREATIVE_MODELS.filter((model) =>
                    model.operations.includes('relight')
                  ).map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label} · {model.credits.relight} credits
                    </option>
                  ))}
                </SiteSelect>
              </label>
            ) : null}
            {steps.includes('Add text') ? (
              <Input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={display(
                  'Text added by the workflow',
                  '工作流添加的文字',
                  spanishPublicLabel('手順で追加する文字', getLocale())
                )}
              />
            ) : null}
          </>
        ) : null}

        {operation && !['T04'].includes(toolId) ? (
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={
              toolId === 'T20'
                ? 'Optional visual direction'
                : 'Describe the exact result while naming what must stay unchanged'
            }
            rows={4}
          />
        ) : null}

        {toolId === 'T17' ? (
          <>
            <Button
              type="button"
              onClick={() => void runProductSet()}
              disabled={isWorking || !source || !selectedOutputs.length}
              className="min-h-12 w-full rounded-full"
            >
              {isWorking ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {session?.user
                ? `Generate ${selectedOutputs.length} images`
                : 'Sign in to continue'}
            </Button>
            {seedreamWorkflowsV2Enabled &&
              productKit?.jobs.some((job) => job.status === 'success') && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={productExporting || isWorking}
                  onClick={() => void exportProductKit()}
                >
                  {display(
                    'Download product ZIP',
                    '下载商品套图 ZIP',
                    spanishPublicLabel(
                      '商品画像 ZIP をダウンロード',
                      getLocale()
                    )
                  )}
                </Button>
              )}
          </>
        ) : toolId === 'T25' ? (
          <Button
            type="button"
            onClick={() => void runWorkflow()}
            disabled={isWorking || !source || !steps.length}
            className="min-h-12 w-full rounded-full"
          >
            {isWorking ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {session?.user ? 'Run reviewed workflow' : 'Sign in to continue'}
          </Button>
        ) : toolId === 'T04' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void exportLocal()}
              disabled={!source}
              className="min-h-12 rounded-full"
            >
              <Download className="size-4" />
              Export local background
            </Button>
            <Button
              type="button"
              onClick={runRemote}
              disabled={isWorking || !prompt.trim()}
              className="min-h-12 rounded-full"
            >
              {isWorking ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {session?.user
                ? `Generate scene · from ${activeModel?.credits['replace-background']} credits`
                : 'Sign in for AI scene'}
            </Button>
          </div>
        ) : operation || utility ? (
          <Button
            type="button"
            onClick={runRemote}
            disabled={
              isWorking ||
              Boolean(utility && (!source || !utilityStatus?.enabled)) ||
              Boolean(
                operation &&
                operation !== 'generate' &&
                !source &&
                !(toolId === 'T22' && drawingData)
              ) ||
              Boolean(
                operation &&
                !['T06', 'T09', 'T20', 'T22'].includes(toolId) &&
                !prompt.trim()
              ) ||
              Boolean(['T07', 'T08', 'T23'].includes(toolId) && !drawingData)
            }
            className="min-h-12 w-full rounded-full"
          >
            {isWorking ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {utility && utilityAvailability.isLoading
              ? words?.checking || 'Checking availability…'
              : utility && !utilityStatus?.enabled
                ? words?.offline || 'Awaiting production acceptance'
                : session?.user
                  ? [
                      words?.run ?? tool.action,
                      utilityStatus
                        ? (words?.cost(utilityStatus.credits) ??
                          `${utilityStatus.credits} credits`)
                        : activeModel?.credits[
                              operation as keyof typeof activeModel.credits
                            ]
                          ? (words?.fromCost(
                              activeModel.credits[
                                operation as keyof typeof activeModel.credits
                              ]!
                            ) ??
                            `from ${activeModel.credits[operation as keyof typeof activeModel.credits]} credits`)
                          : undefined,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : words?.signIn || 'Sign in to continue'}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => void runLocalFlow()}
            disabled={
              isWorking ||
              (toolId === 'T14' && uploads.length === 0) ||
              (needsUpload && toolId !== 'T14' && !source)
            }
            className="min-h-12 w-full rounded-full"
          >
            <Download className="size-4" />
            {words?.run || tool.action}
          </Button>
        )}
        <p className="text-muted-foreground text-xs leading-5">
          {words?.localNote ||
            'Local previews and exports do not start a paid generation. Paid operations show their model and credit quote before submission.'}
        </p>
      </div>

      <div
        ref={previewRef}
        className={
          studio
            ? 'studio-tool-stage'
            : 'bg-muted/35 border-border min-h-80 min-w-0 border-t p-4 sm:p-7 lg:min-h-[36rem] lg:border-t-0 lg:border-l'
        }
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[.14em] uppercase">
              {studio?.copy.stage || words?.stage || 'Result preview'}
            </p>
            {!studio && (
              <p className="text-muted-foreground mt-1 text-xs">
                {words?.inspect ||
                  'Inspect the output before downloading or continuing.'}
              </p>
            )}
          </div>
          <span className="border-border bg-background rounded-full border px-2.5 py-1 text-[10px] font-semibold">
            {studio ? studio.copy.output : words ? '02' : 'Step 02'}
          </span>
        </div>
        {studio ? (
          <StudioToolStage
            toolId={toolId}
            copy={studio.copy}
            source={preview || studio.sourceUrl}
            result={resultUrl}
            draft={draft}
            outputs={batchDownloads}
            statuses={statuses}
            isWorking={isWorking}
            queuedInputs={uploads.map((item, index) => ({
              name: `Image ${index + 1}`,
              url: item.preview || item.url || '',
            }))}
            onPrompt={(value) => {
              if (isWorking) return;
              setPrompt(value);
              toast.success(studio.copy.exampleApplied);
              requestAnimationFrame(() => {
                const input = previewRef.current
                  ?.closest('.studio-tool-workspace')
                  ?.querySelector<HTMLTextAreaElement>(
                    '.studio-tool-controls textarea'
                  );
                input?.focus({ preventScroll: true });
                if (window.matchMedia('(max-width: 980px)').matches)
                  input?.scrollIntoView({
                    block: 'center',
                    behavior: 'instant',
                  });
              });
            }}
            drawing={
              ['T07', 'T08', 'T22', 'T23'].includes(toolId) ? (
                <DrawingCanvas
                  key={
                    toolId === 'T22'
                      ? 'sketch'
                      : preview || studio.sourceUrl || 'empty'
                  }
                  mode={toolId === 'T23' ? noteMode : selectionMode}
                  brushSize={Math.max(2, amount2)}
                  onChange={setDrawingData}
                  initialData={
                    toolId === 'T22' ||
                    initial.drawingSourceUrl ===
                      (preview || studio.sourceUrl || '')
                      ? initial.drawingData
                      : undefined
                  }
                  label={studio.copy.draw}
                  light={toolId === 'T22'}
                  backdrop={
                    toolId === 'T22' ? undefined : preview || studio.sourceUrl
                  }
                />
              ) : undefined
            }
          >
            <Preview
              toolId={toolId}
              preview={resultUrl || preview}
              color={color}
              color2={color2}
              amount={amount}
              amount2={amount2}
              x={x}
              y={y}
              text={text}
              fontSize={fontSize}
              rotation={rotation}
              fit={fit}
              svg={svg}
              layers={layers}
              noteMode={noteMode}
              template={template}
              brand={brand.name}
              statuses={statuses}
              downloads={batchDownloads}
              flipX={flipX}
              flipY={flipY}
              crop={crop}
              isWorking={isWorking}
            />
          </StudioToolStage>
        ) : emptyPreview && !resultUrl && !statuses.length ? (
          emptyPreview
        ) : (
          <Preview
            toolId={toolId}
            preview={resultUrl || preview}
            color={color}
            color2={color2}
            amount={amount}
            amount2={amount2}
            x={x}
            y={y}
            text={text}
            fontSize={fontSize}
            rotation={rotation}
            fit={fit}
            svg={svg}
            layers={layers}
            noteMode={noteMode}
            template={template}
            brand={brand.name}
            statuses={statuses}
            downloads={batchDownloads}
            flipX={flipX}
            flipY={flipY}
            crop={crop}
            isWorking={isWorking}
          />
        )}
        {studio && toolId === 'T14' && (
          <>
            <p className="studio-stage-note">{studio.copy.localExports}</p>
            {failedBatchItems.length > 0 && (
              <Button
                type="button"
                disabled={isWorking}
                onClick={() => void runLocalFlow(true)}
              >
                {studio.copy.retryFailed} · {failedBatchItems.length}
              </Button>
            )}
          </>
        )}
        {studio &&
          resultUrl &&
          taskQuery.data?.status === 'success' &&
          toolId !== 'T18' && (
            <a
              href={`/api/images/${encodeURIComponent(taskId!)}/download`}
              className="studio-result-download"
            >
              <Download size={16} />
              {studio.copy.download}
            </a>
          )}
        {toolId === 'T18' &&
        taskId &&
        taskQuery.data?.status === 'success' &&
        resultUrl ? (
          <a
            href={`/api/images/${encodeURIComponent(taskId)}/download`}
            className="bg-primary text-primary-foreground mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold"
          >
            <Download className="size-4" />
            Download traced file
          </a>
        ) : null}
      </div>
    </div>
  );
}

function Preview(props: {
  toolId: CreativeToolId;
  preview?: string;
  color: string;
  color2: string;
  amount: number;
  amount2: number;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  rotation: number;
  fit: string;
  svg: string;
  layers: Layer[];
  noteMode: string;
  template: string;
  brand: string;
  statuses: string[];
  downloads: BatchDownload[];
  flipX: boolean;
  flipY: boolean;
  crop: number;
  isWorking: boolean;
}) {
  if (props.isWorking)
    return (
      <div className="flex min-h-72 items-center justify-center">
        <Loader2 className="text-primary size-8 animate-spin" />
      </div>
    );
  if (props.toolId === 'T19') {
    const previewUrl = safeSvgPreview(props.svg);
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-muted-foreground mb-3 text-sm">
          Sanitized vector preview
        </p>
        <div className="border-border bg-background flex min-h-72 items-center justify-center rounded-2xl border p-6">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Sanitized SVG preview"
              className="max-h-80 max-w-full"
            />
          ) : (
            <p className="text-muted-foreground text-sm">
              Enter a valid SVG document to preview it.
            </p>
          )}
        </div>
      </div>
    );
  }
  if (['T14', 'T16', 'T17', 'T20', 'T21', 'T24', 'T25'].includes(props.toolId))
    return (
      <div className="mx-auto flex min-h-[28rem] max-w-2xl items-center">
        <div className="border-border bg-background w-full rounded-3xl border p-6 sm:p-8">
          <p className="text-primary text-xs font-semibold tracking-[.16em] uppercase">
            Live setup preview
          </p>
          <h3 className="mt-4 font-serif text-3xl">
            {props.toolId === 'T14'
              ? 'Batch progress'
              : props.toolId === 'T17'
                ? 'Product set progress'
                : props.toolId === 'T25'
                  ? 'Workflow progress'
                  : props.brand || props.template}
          </h3>
          <p className="text-muted-foreground mt-3 leading-7">
            {props.toolId === 'T25'
              ? 'Your workflow stays inspectable step by step. Paid steps are never run from page load.'
              : 'Fill the task-specific fields on the left. This preview updates before you save or generate.'}
          </p>
          {props.statuses.length ? (
            <ul className="mt-6 grid gap-2">
              {props.statuses.map((status) => (
                <li
                  key={status}
                  className="bg-muted flex items-center gap-2 rounded-xl p-3 text-sm"
                >
                  <Check className="size-4 text-emerald-600" />
                  {status}
                </li>
              ))}
            </ul>
          ) : null}
          {props.downloads.length ? (
            <div className="mt-5 grid gap-2">
              {props.downloads.map((download) => (
                <a
                  key={`${download.name}-${download.url}`}
                  href={download.url}
                  download={download.name}
                  data-artwork-download
                  className="border-border text-primary flex min-h-11 items-center justify-between rounded-xl border px-3 text-sm font-semibold"
                >
                  {download.name}
                  <Download className="size-4" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  if (!props.preview)
    return (
      <div className="flex min-h-[28rem] items-center justify-center text-center">
        <div>
          <Upload className="text-muted-foreground mx-auto size-10" />
          <h3 className="mt-4 text-lg font-semibold">
            {m['tool_flow.empty_title']()}
          </h3>
          <p className="text-muted-foreground mt-2 max-w-sm text-sm leading-6">
            {m['tool_flow.empty_description']()}
          </p>
        </div>
      </div>
    );
  const imageStyle =
    props.toolId === 'T05'
      ? {
          filter: `drop-shadow(${Math.round((props.x - 50) / 2)}px ${Math.round((props.y - 50) / 2)}px ${props.amount2}px rgba(0,0,0,${props.amount / 100}))`,
        }
      : props.toolId === 'T13'
        ? {
            transform: `rotate(${props.rotation}deg) scale(${props.flipX ? -1 : 1}, ${props.flipY ? -1 : 1}) scale(${100 / props.crop})`,
          }
        : undefined;
  return (
    <div className="mx-auto flex min-h-[28rem] max-w-3xl items-center justify-center">
      <div
        className="relative max-h-[32rem] w-fit max-w-full overflow-hidden rounded-2xl border border-white/30 shadow-sm"
        style={
          props.toolId === 'T04'
            ? {
                background: `linear-gradient(135deg, ${props.color}, ${props.color2})`,
              }
            : undefined
        }
      >
        {props.toolId === 'T11' ? (
          <div className="relative min-h-80 min-w-80">
            {props.layers
              .filter((layer) => layer.visible)
              .map((layer) => (
                <img
                  key={layer.id}
                  src={layer.src}
                  alt={layer.name}
                  style={{
                    opacity: layer.opacity / 100,
                    left: `${layer.x}%`,
                    top: `${layer.y}%`,
                    transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scale(${layer.scale / 100})`,
                  }}
                  className="absolute max-h-[30rem] max-w-full object-contain"
                />
              ))}
          </div>
        ) : (
          <img
            src={props.preview}
            alt="Tool preview"
            style={{
              ...imageStyle,
              objectFit: props.fit === 'cover' ? 'cover' : 'contain',
            }}
            className="max-h-[32rem] max-w-full"
          />
        )}
        {props.toolId === 'T12' ? (
          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-bold whitespace-pre-wrap"
            style={{
              left: `${props.x}%`,
              top: `${props.y}%`,
              color: props.color,
              fontSize: `${Math.max(12, props.fontSize / 2)}px`,
            }}
          >
            {props.text}
          </span>
        ) : null}
        {props.toolId === 'T23' ? (
          <div
            className={`pointer-events-none absolute top-1/3 left-1/3 border-4 border-red-500 ${props.noteMode === 'box' ? 'h-24 w-32' : 'h-12 w-12 rounded-full'}`}
          >
            <span className="absolute -top-4 -left-4 flex size-8 items-center justify-center rounded-full bg-red-500 text-sm font-bold text-white">
              1
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FieldTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold">{children}</h3>;
}
function Range({
  label,
  value,
  onChange,
  max = 100,
  min = 0,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
  min?: number;
  disabled?: boolean;
}) {
  return (
    <label className="block text-xs font-semibold">
      {label}
      <span className="text-muted-foreground float-right">{value}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-primary mt-2 h-11 w-full"
      />
    </label>
  );
}
function Color({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs font-semibold">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-border mt-2 h-11 w-full rounded-xl border bg-transparent p-1"
      />
    </label>
  );
}
function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange?: (value: number) => void;
}) {
  return (
    <label className="text-xs font-semibold">
      {label}
      <Input
        type="number"
        value={value}
        onChange={(event) => onChange?.(Number(event.target.value))}
        readOnly={!onChange}
        className="mt-2"
      />
    </label>
  );
}

function DrawingCanvas({
  mode,
  brushSize,
  onChange,
  label,
  light = false,
  backdrop,
  initialData,
}: {
  mode: 'brush' | 'eraser' | 'arrow' | 'box';
  brushSize: number;
  onChange: (dataUrl: string) => void;
  label: string;
  light?: boolean;
  backdrop?: string;
  initialData?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 640, height: 320 });
  const drawingRef = useRef(false);
  const startPointRef = useRef({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const baselineHasDrawing = useRef(false);

  const reset = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = light ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [];
    baselineHasDrawing.current = false;
    onChange('');
  };

  const undo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const previous = historyRef.current.pop();
    if (!canvas || !ctx || !previous) return;
    ctx.putImageData(previous, 0, 0);
    onChange(
      historyRef.current.length || baselineHasDrawing.current
        ? canvas.toDataURL('image/png')
        : ''
    );
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = light ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [];
    baselineHasDrawing.current = false;
    let cancelled = false;
    if (initialData) {
      const saved = new Image();
      saved.onload = () => {
        if (cancelled) return;
        ctx.drawImage(saved, 0, 0, canvas.width, canvas.height);
        baselineHasDrawing.current = true;
        onChange(canvas.toDataURL('image/png'));
      };
      saved.src = initialData;
    } else onChange('');
    return () => {
      cancelled = true;
    };
    // Restore the tool's saved monochrome drawing, never bake in the source image.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [light, dimensions.width, dimensions.height]);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  };

  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const ctx = event.currentTarget.getContext('2d');
    if (!ctx) return;
    const current = point(event);
    startPointRef.current = current;
    snapshotRef.current = ctx.getImageData(
      0,
      0,
      event.currentTarget.width,
      event.currentTarget.height
    );
    historyRef.current = [
      ...historyRef.current.slice(-19),
      snapshotRef.current,
    ];
    ctx.beginPath();
    ctx.moveTo(current.x, current.y);
  };

  const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = event.currentTarget.getContext('2d');
    if (!ctx) return;
    const current = point(event);
    if ((mode === 'arrow' || mode === 'box') && snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.beginPath();
      ctx.strokeStyle = light ? '#222222' : '#ffffff';
      ctx.lineWidth = Math.max(2, brushSize);
      if (mode === 'box') {
        ctx.strokeRect(
          startPointRef.current.x,
          startPointRef.current.y,
          current.x - startPointRef.current.x,
          current.y - startPointRef.current.y
        );
      } else {
        const angle = Math.atan2(
          current.y - startPointRef.current.y,
          current.x - startPointRef.current.x
        );
        const head = Math.max(14, brushSize * 1.7);
        ctx.moveTo(startPointRef.current.x, startPointRef.current.y);
        ctx.lineTo(current.x, current.y);
        ctx.lineTo(
          current.x - head * Math.cos(angle - Math.PI / 6),
          current.y - head * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(current.x, current.y);
        ctx.lineTo(
          current.x - head * Math.cos(angle + Math.PI / 6),
          current.y - head * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
      }
      return;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, brushSize);
    ctx.strokeStyle =
      mode === 'eraser' ? '#000000' : light ? '#222222' : '#ffffff';
    ctx.lineTo(current.x, current.y);
    ctx.stroke();
  };

  const finish = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    draw(event);
    drawingRef.current = false;
    onChange(event.currentTarget.toDataURL('image/png'));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-xs">{label}</span>
        <span className="flex items-center gap-3">
          <button
            type="button"
            onClick={undo}
            className="text-primary text-xs font-semibold"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={reset}
            className="text-primary text-xs font-semibold"
          >
            Clear
          </button>
        </span>
      </div>
      <div className="studio-drawing-surface" style={{ position: 'relative' }}>
        {backdrop && (
          <img
            src={backdrop}
            alt="Reference for region selection"
            onLoad={(e) => {
              const image = e.currentTarget;
              const ratio = Math.min(
                1,
                2048 / Math.max(image.naturalWidth, image.naturalHeight)
              );
              setDimensions({
                width: Math.max(1, Math.round(image.naturalWidth * ratio)),
                height: Math.max(1, Math.round(image.naturalHeight * ratio)),
              });
            }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'fill',
            }}
          />
        )}
        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          style={{
            position: 'relative',
            aspectRatio: `${dimensions.width}/${dimensions.height}`,
            mixBlendMode: backdrop ? 'screen' : undefined,
            opacity: backdrop ? 0.6 : 1,
          }}
          onPointerDown={start}
          onPointerMove={draw}
          onPointerUp={finish}
          onPointerCancel={finish}
          className="border-border bg-background aspect-[2/1] w-full touch-none rounded-2xl border"
          aria-label={label}
        />
      </div>
    </div>
  );
}
function BrandFields({
  brand,
  setBrand,
  display,
}: {
  brand: { name: string; font: string; primary: string; secondary: string };
  display: (en: string, zh: string, ja: string) => string;
  setBrand: Dispatch<
    SetStateAction<{
      name: string;
      font: string;
      primary: string;
      secondary: string;
    }>
  >;
}) {
  return (
    <>
      <FieldTitle>
        {display(
          'Brand details',
          '品牌信息',
          spanishPublicLabel('ブランド情報', getLocale())
        )}
      </FieldTitle>
      <Input
        value={brand.name}
        onChange={(event) =>
          setBrand((current) => ({ ...current, name: event.target.value }))
        }
        placeholder={display(
          'Brand name',
          '品牌名称',
          spanishPublicLabel('ブランド名', getLocale())
        )}
      />
      <label className="block text-sm font-semibold">
        {display('Font', '字体', spanishPublicLabel('書体', getLocale()))}
        <SiteSelect
          value={brand.font}
          onChange={(event) =>
            setBrand((current) => ({ ...current, font: event.target.value }))
          }
          className="border-border bg-background mt-2 min-h-11 w-full rounded-xl border px-3"
        >
          <option>Inter</option>
          <option>Libre Baskerville</option>
          <option>System Sans</option>
        </SiteSelect>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Color
          label="Primary"
          value={brand.primary}
          onChange={(value) =>
            setBrand((current) => ({ ...current, primary: value }))
          }
        />
        <Color
          label="Secondary"
          value={brand.secondary}
          onChange={(value) =>
            setBrand((current) => ({ ...current, secondary: value }))
          }
        />
      </div>
    </>
  );
}
function CheckList({
  values,
  selected,
  setSelected,
}: {
  values: string[];
  selected: string[];
  setSelected: (value: string[]) => void;
}) {
  return (
    <div className="grid gap-2">
      {values.map((value) => (
        <label
          key={value}
          className="border-border flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm"
        >
          <input
            type="checkbox"
            checked={selected.includes(value)}
            onChange={(event) =>
              setSelected(
                event.target.checked
                  ? [...selected, value]
                  : selected.filter((item) => item !== value)
              )
            }
          />
          {value}
        </label>
      ))}
    </div>
  );
}
function LayerControls({
  layers,
  setLayers,
  display,
}: {
  layers: Layer[];
  setLayers: Dispatch<SetStateAction<Layer[]>>;
  display: (en: string, zh: string, ja: string) => string;
}) {
  const update = (id: string, patch: Partial<Layer>, allowLocked = false) =>
    setLayers((items) =>
      items.map((item) =>
        item.id === id && (!item.locked || allowLocked)
          ? { ...item, ...patch }
          : item
      )
    );
  return (
    <>
      <FieldTitle>
        {display('Layers', '图层', spanishPublicLabel('レイヤー', getLocale()))}
      </FieldTitle>
      <div className="grid gap-2">
        {layers.map((layer, index) => (
          <div key={layer.id} className="border-border rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  update(layer.id, { visible: !layer.visible }, true)
                }
              >
                {layer.visible ? (
                  <Eye className="size-4" />
                ) : (
                  <EyeOff className="size-4" />
                )}
              </button>
              <button
                onClick={() =>
                  update(layer.id, { locked: !layer.locked }, true)
                }
              >
                {layer.locked ? (
                  <Lock className="size-4" />
                ) : (
                  <LockOpen className="size-4" />
                )}
              </button>
              <span className="min-w-0 flex-1 truncate text-sm">
                {layer.name}
              </span>
              <button
                disabled={layer.locked || index === 0}
                onClick={() =>
                  setLayers((items) => {
                    const next = [...items];
                    [next[index - 1], next[index]] = [
                      next[index],
                      next[index - 1],
                    ];
                    return next;
                  })
                }
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                disabled={layer.locked || index === layers.length - 1}
                onClick={() =>
                  setLayers((items) => {
                    const next = [...items];
                    [next[index + 1], next[index]] = [
                      next[index],
                      next[index + 1],
                    ];
                    return next;
                  })
                }
              >
                <ArrowDown className="size-4" />
              </button>
            </div>
            <Range
              label={display(
                'Opacity',
                spanishPublicLabel('不透明度', getLocale()),
                spanishPublicLabel('不透明度', getLocale())
              )}
              value={layer.opacity}
              disabled={layer.locked}
              onChange={(value) => update(layer.id, { opacity: value })}
            />
            <div className="grid grid-cols-2 gap-x-3">
              <Range
                label={display(
                  'Horizontal',
                  spanishPublicLabel('水平位置', getLocale()),
                  spanishPublicLabel('水平位置', getLocale())
                )}
                value={layer.x}
                disabled={layer.locked}
                onChange={(value) => update(layer.id, { x: value })}
              />
              <Range
                label={display(
                  'Vertical',
                  spanishPublicLabel('垂直位置', getLocale()),
                  spanishPublicLabel('垂直位置', getLocale())
                )}
                value={layer.y}
                disabled={layer.locked}
                onChange={(value) => update(layer.id, { y: value })}
              />
              <Range
                label={display(
                  'Scale',
                  '缩放',
                  spanishPublicLabel('拡大率', getLocale())
                )}
                value={layer.scale}
                min={10}
                max={200}
                disabled={layer.locked}
                onChange={(value) => update(layer.id, { scale: value })}
              />
              <Range
                label={display(
                  'Rotation',
                  '旋转',
                  spanishPublicLabel('回転', getLocale())
                )}
                value={layer.rotation + 180}
                max={360}
                disabled={layer.locked}
                onChange={(value) =>
                  update(layer.id, { rotation: value - 180 })
                }
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
function WorkflowFields({
  steps,
  setSteps,
}: {
  steps: string[];
  setSteps: Dispatch<SetStateAction<string[]>>;
}) {
  return (
    <>
      <FieldTitle>Workflow steps</FieldTitle>
      <div className="grid gap-2">
        {steps.map((step, index) => (
          <div
            key={`${step}-${index}`}
            className="border-border flex min-h-11 items-center gap-2 rounded-xl border px-3"
          >
            <span className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-full text-xs font-bold">
              {index + 1}
            </span>
            <span className="flex-1 text-sm">{step}</span>
            <button
              onClick={() =>
                setSteps((items) =>
                  items.filter((_, itemIndex) => itemIndex !== index)
                )
              }
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <SiteSelect
        value=""
        onChange={(event) => {
          if (event.target.value)
            setSteps((items) => [...items, event.target.value]);
          event.target.value = '';
        }}
        className="border-border bg-background min-h-11 w-full rounded-xl border px-3"
      >
        <option value="">Add a step…</option>
        <option>Remove background</option>
        <option>Relight</option>
        <option>Upscale</option>
        <option>Add text</option>
        <option>Export</option>
      </SiteSelect>
      <p className="text-muted-foreground text-xs">
        Review every step and its cost before running. Completed steps remain
        inspectable.
      </p>
    </>
  );
}

export function DedicatedToolPage({ toolId }: { toolId: CreativeToolId }) {
  const tool = findPublicTool(toolId)!;
  const locale = contentLocale(getLocale());
  const translated = publicToolTranslation(toolId, locale);
  const guide = PANEL_GUIDANCE[tool.panel];
  const isRemote =
    Boolean(AI_TOOL_OPERATION[toolId] || UTILITY_OPERATION[toolId]) ||
    ['T17', 'T25'].includes(toolId);
  const related = PUBLIC_TOOL_PAGES.filter(
    (candidate) =>
      candidate.id !== toolId && candidate.category === tool.category
  ).slice(0, 3);
  if (translated && locale !== 'en') {
    const zh = locale === 'zh';
    const words = publicToolWorkspaceCopy[locale];
    const [title, description] = translated;
    return (
      <main className="flex-1">
        <GeneratorPageHero
          breadcrumbs={[
            {
              href: '/',
              label: zh ? '首页' : spanishPublicLabel('ホーム', getLocale()),
            },
            {
              href: '/tools',
              label: zh
                ? '图片工具'
                : spanishPublicLabel('画像ツール', getLocale()),
            },
            { label: title },
          ]}
          eyebrow={
            zh
              ? '图片工作台'
              : spanishPublicLabel('画像制作ツール', getLocale())
          }
          title={title}
          description={description}
          image={tool.cardImage || tool.image}
          imageAlt={title}
          icon={
            <CreativeToolTile
              toolId={toolId}
              className="size-12 rounded-2xl [&_svg]:size-6"
            />
          }
          primaryLabel={words.open}
          note={
            isRemote
              ? words.localNote
              : zh
                ? '可在浏览器中预览和处理。'
                : spanishPublicLabel(
                    'ブラウザーで画像を確認・処理できます。',
                    getLocale()
                  )
          }
          badges={[]}
          exampleLabel={
            zh
              ? '工作流程示意图'
              : spanishPublicLabel('制作手順の参考画像', getLocale())
          }
        />
        <section
          id="generator"
          className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12"
        >
          <h2 className="mb-3 text-2xl font-semibold">
            {zh
              ? '怎么使用与检查结果'
              : spanishPublicLabel('使い方と結果の確認', getLocale())}
          </h2>
          <p className="text-muted-foreground max-w-3xl">
            {publicToolReview[locale][toolId]}
          </p>
          <DedicatedToolWorkspace toolId={toolId} />
          <Link
            className="text-primary mt-6 inline-block underline"
            href="/tools"
          >
            {zh
              ? '查看其他图片工具'
              : spanishPublicLabel('ほかの画像ツールを見る', getLocale())}
          </Link>
        </section>
      </main>
    );
  }
  return (
    <main className="flex-1">
      <GeneratorPageHero
        breadcrumbs={[
          { href: '/', label: 'Home' },
          { href: '/tools', label: 'AI tools' },
          { label: tool.name },
        ]}
        eyebrow={`${tool.category} workflow`}
        title={tool.name}
        description={tool.summary}
        image={tool.cardImage || tool.image}
        imageAlt={`${tool.name} example showing the intended workflow result`}
        icon={
          <CreativeToolTile
            toolId={toolId}
            className="size-12 rounded-2xl [&_svg]:size-6"
          />
        }
        primaryLabel={tool.action}
        note={
          isRemote
            ? 'Preview inputs first. The selected model and credit quote are shown before a paid request.'
            : 'This workflow runs in your browser and does not start a paid generation task.'
        }
        badges={[
          isRemote ? 'Tracked AI task' : 'Local preview',
          isRemote ? 'Visible credit quote' : 'No credits to export',
          'Purpose-built controls',
        ]}
        exampleLabel="Site-owned example"
      />

      <section id="generator" className="scroll-mt-24 px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 lg:grid-cols-[.7fr_1.3fr] lg:items-end">
            <div>
              <p className="text-primary text-xs font-semibold tracking-[.18em] uppercase">
                Working area
              </p>
              <h2 className="mt-4 font-serif text-3xl tracking-tight sm:text-5xl">
                Make the result here
              </h2>
            </div>
            <p className="text-muted-foreground max-w-3xl text-lg leading-8">
              {guide.input} The result panel stays beside the controls on large
              screens and moves below them on smaller devices.
            </p>
          </div>
          <DedicatedToolWorkspace toolId={toolId} />
        </div>
      </section>

      <GeneratorGuideSections
        title={`What a useful ${tool.name.toLowerCase()} result should give you`}
        description={`${tool.summary} The workflow is organized around a usable output, not a decorative demo.`}
        outcomes={[
          {
            title: 'A suitable source',
            description: guide.input,
          },
          {
            title: 'Controls with a clear purpose',
            description: `${guide.tip} Settings remain visible so the result can be repeated or adjusted.`,
          },
          {
            title: 'An export you can use',
            description: guide.output,
          },
        ]}
        steps={[
          {
            title: 'Prepare the input',
            description: guide.input,
          },
          {
            title: 'Set the important controls',
            description:
              'Choose only the model, dimensions, mask, style, or layout controls relevant to this task.',
          },
          {
            title: 'Review cost and boundaries',
            description: isRemote
              ? 'Confirm the visible credit quote and the details that must remain unchanged before submitting.'
              : 'Preview the local change before exporting; no paid generation is started.',
          },
          {
            title: 'Inspect and continue',
            description:
              'Check edges, text, identity, product details, and output size, then download or move to the next editing tool.',
          },
        ]}
        tips={[
          guide.tip,
          'Start from the cleanest, largest source available.',
          isRemote
            ? 'Name what must stay unchanged, not only what should change.'
            : 'Preview at the final display size before downloading.',
          'Keep the original file so you can compare or restart safely.',
        ]}
        limitation={guide.limitation}
        faqs={[
          {
            question: `What should I upload for ${tool.name}?`,
            answer: guide.input,
          },
          {
            question: 'Does using this page cost credits?',
            answer: isRemote
              ? 'Uploading and preparing the request do not charge credits. A paid operation shows its model and credit quote before submission.'
              : 'No. This workflow performs its preview and export locally in your browser.',
          },
          {
            question: 'What will I receive?',
            answer: guide.output,
          },
          {
            question: 'What should I check before publishing?',
            answer: guide.limitation,
          },
        ]}
        related={related.map((item) => ({
          href: item.path,
          title: item.name,
          description: item.summary,
          image: item.cardImage,
        }))}
      />
    </main>
  );
}
