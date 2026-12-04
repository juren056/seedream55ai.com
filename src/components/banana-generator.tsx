import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useForm, useStore } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from '@tanstack/react-router';
import type {
  AccountCreditBalance,
  AccountImageTask,
} from '@/types/banana-account';
import type { CheckoutProduct } from '@/types/checkout';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  ImagePlus,
  Images,
  Loader2,
  Maximize2,
  Search,
  Sparkles,
  Type,
} from 'lucide-react';
import { z } from 'zod';

import { useSession } from '@/core/auth/client';
import { Link, useRouter } from '@/core/i18n/navigation';
import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import {
  CREATIVE_MODELS,
  getCreativeOutputLimit,
  getCreativeUnitCredits,
  SELECTABLE_CREATIVE_MODELS,
  type CreativeModelId,
} from '@/config/creative-studio';
import { messageLocale } from '@/config/locale/content';
import { seedreamWorkbenchCopy } from '@/config/seedream-workbench-copy';
import {
  normalizeSeedream55Size,
  seedream55SizeFromProvider,
} from '@/config/seedream55-size';
import {
  trackFunnelEvent,
  trackGenerationOutcome,
} from '@/lib/analytics-events';
import { apiGet, apiGetBlob, apiPost } from '@/lib/api-client';
import { FIRST_CREATION_KEY } from '@/lib/auth-analytics';
import { registerAuthDraftSaver } from '@/lib/auth-draft-handoff';
import {
  prepareBananaGenerator,
  type BananaGeneratorSelection,
} from '@/lib/banana-generator-navigation';
import {
  normalizeCreativeScene,
  parseActiveCreativeTask,
} from '@/lib/banana-task-resume';
import { homepagePhotoSrcSet } from '@/lib/evidence-preview';
import { generationFailureCategory } from '@/lib/generation-errors';
import {
  createGenerationPurchaseIntent,
  GENERATION_PURCHASE_INTENT_KEY,
  parseGenerationPurchaseIntent,
  recommendGenerationProduct,
} from '@/lib/generation-purchase';
import {
  generatorDraftFromSelection,
  markGeneratorDraftAccepted,
  normalizeGeneratorDraft,
  normalizePromptGeneratorDraft,
  PREVIOUS_GENERATOR_DRAFT_KEY,
  resolveGeneratorEntry,
  savePreviousGeneratorDraft,
  type GeneratorDraft,
} from '@/lib/generator-entry';
import {
  displaySizeRatio,
  generatorSizeControls,
  selectGeneratorShape,
} from '@/lib/generator-size-controls';
import {
  homeWorkflowFromSearch,
  workflowMode,
  type HomeWorkflowConfig,
  type HomeWorkflowId,
} from '@/lib/home-workflows';
import type { ImageQueueSnapshot } from '@/lib/image-queue';
import {
  clearLocalReferences,
  loadLocalReferences,
  referenceDraftContext,
  saveLocalReferences,
} from '@/lib/local-reference-draft';
import { localizeNotice } from '@/lib/localized-notice';
import {
  isQueuePurchaseReturn,
  queuePurchaseReturnPath,
} from '@/lib/queue-purchase-return';
import { referencePrompt, referenceRoles } from '@/lib/reference-sets';
import {
  SEEDREAM_IMAGE_PACK,
  seedreamPackSpendableBalance,
  supportsSeedreamImagePack,
} from '@/lib/seedream-image-pack';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { toast } from '@/lib/toast';
import {
  hasPngTransparency,
  requestsTransparentImage,
  transparentInstruction,
} from '@/lib/transparent-image';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useEditWorkspace } from '@/hooks/use-edit-workspace';
import { AccountStatusNotice } from '@/blocks/account-status';
import {
  SeedreamPackEntry,
  SeedreamPackLowBalance,
  useSeedreamImagePack,
} from '@/blocks/seedream-image-pack';
import { ModelBrandTile } from '@/components/creative-visuals';
import { FirstGenerationFeedback } from '@/components/first-generation-feedback';
import { GenerationPurchaseDialog } from '@/components/generation-purchase-dialog';
import { GenerationQueueProgress } from '@/components/generation-queue-progress';
import { HomeWorkflowExamples } from '@/components/home-workflow-picker';
import { ImageComparison } from '@/components/image-comparison';
import {
  ImageUploader,
  type ImageUploaderValue,
} from '@/components/image-uploader';
import { ZoomableImageDialog } from '@/components/zoomable-image-dialog';

type ModelState = { id: string; configured: boolean; enabled: boolean };
type Task = {
  queue?: ImageQueueSnapshot;
  id: string;
  status: string;
  images?: Array<{ imageUrl?: string }>;
  errorMessage?: string;
  errorCategory?: ReturnType<typeof generationFailureCategory>;
  model?: string;
  createdAt?: string;
  costCredits?: number;
  prompt?: string;
  inferenceTime?: number;
  batchSettlement?: {
    requested: number;
    delivered: number;
    refundedCredits: number;
    refundedImages?: number;
  };
  options?: Record<string, unknown>;
};
function batchSummary(settlement: NonNullable<Task['batchSettlement']>) {
  const counts = {
    requested: settlement.requested,
    delivered: settlement.delivered,
  };
  return settlement.refundedImages !== undefined
    ? m['generator_settings.pack_batch_summary']({
        ...counts,
        refund: settlement.refundedImages,
      })
    : m['generator_settings.batch_summary']({
        ...counts,
        refund: settlement.refundedCredits,
      });
}

type GenerationPreflight = {
  credits: number;
  balance: number;
  generalBalance?: number;
  shortfall: number;
  canGenerate: boolean;
};

export type NanoRecipe = { id: string; title: string; prompt: string };
export type GeneratorExample = {
  id: string;
  title: string;
  image: string;
  alt: string;
  selection: BananaGeneratorSelection;
};

function reportGenerationFailure(
  category: ReturnType<typeof generationFailureCategory>,
  stage: 'submission' | 'preflight' | 'task'
) {
  trackFunnelEvent('generation_failed', { error_category: category, stage });
  if (category === 'safety_block')
    trackFunnelEvent('generation_safety_blocked', {
      block_code: 'content_policy',
      stage,
    });
}

function RatioIcon({ ratio }: { ratio: string }) {
  ratio = displaySizeRatio(ratio);
  const [width, height] =
    ratio === 'auto' ? [1, 1] : ratio.split(':').map(Number);
  const longest = Math.max(width || 1, height || 1);
  return (
    <span
      className="banana-generator__ratio-icon"
      aria-hidden
      style={{
        width: (18 * (width || 1)) / longest,
        height: (18 * (height || 1)) / longest,
      }}
    />
  );
}

function moveChoice(
  event: KeyboardEvent<HTMLButtonElement>,
  values: readonly string[],
  current: string,
  choose: (value: string) => void
) {
  if (
    ![
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ].includes(event.key)
  )
    return;
  event.preventDefault();
  const index = values.indexOf(current);
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? values.length - 1
        : (index +
            (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) +
            values.length) %
          values.length;
  choose(values[next]);
  const buttons = event.currentTarget
    .closest('[role="radiogroup"]')
    ?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
  [...(buttons || [])]
    .find((button) => button.dataset.value === values[next])
    ?.focus();
}
const WORKBENCH_MODELS = [
  'seedream-5.5',
  'seedream-5-pro',
  'seedream-5-flash',
  'seedream-5-lite',
  'seedream-4.5',
  'seedream-4',
  'seedream-3',
  'flux-2-pro',
  'nano-banana-2.1',
  'nano-banana-2',
  'nano-banana-pro',
  'nano-banana-2-lite',
] as const;

export function BananaGenerator({
  copy,
  recipes,
  initialModel = TARGET_IMAGE_MODEL_ID,
  initialMode = 'generate',
  initialDraft,
  returnPath = '/',
  allModels = false,
  examples = [],
  hideLegacyModels = false,
  rewardContent,
  resultOffer,
  homeWorkflows,
  focusedLayout = false,
}: {
  homeWorkflows?: HomeWorkflowConfig;
  focusedLayout?: boolean;
  copy: Record<string, string>;
  recipes: NanoRecipe[];
  initialModel?: CreativeModelId;
  initialMode?: 'generate' | 'edit';
  initialDraft?: GeneratorDraft;
  returnPath?: string;
  allModels?: boolean;
  examples?: GeneratorExample[];
  hideLegacyModels?: boolean;
  rewardContent?: (quote: {
    cost?: number;
    ready: boolean;
    signedIn: boolean;
  }) => ReactNode;
  resultOffer?: (quote: { cost?: number; ready: boolean }) => ReactNode;
}) {
  const { data: session } = useSession();
  const [homeWorkflow, setHomeWorkflow] = useState<HomeWorkflowId>('create');
  const authReturnPath = homeWorkflows
    ? `${returnPath}${returnPath.includes('?') ? '&' : '?'}workflow=${homeWorkflow}`
    : returnPath;
  const [homeExamplesOpen, setHomeExamplesOpen] = useState(false);
  const homeReferenceFiles = useRef<File[]>([]);
  const [homeReferenceSeed, setHomeReferenceSeed] = useState<File[]>([]);
  const autoTransparent = useRef(false);
  const autoReferenceSuffix = useRef('');
  const [homeRoles, setHomeRoles] = useState<
    Record<string, (typeof referenceRoles)[number]>
  >({});
  const workflowEntryApplied = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const router = useRouter();
  const fieldId = useId();
  const defaultDraft = useRef(initialDraft).current;
  const [modelId, setModelId] = useState<CreativeModelId>(initialModel);
  const [mode, setMode] = useState(defaultDraft?.operation ?? initialMode);
  const [ratio, setRatio] = useState(
    () =>
      defaultDraft?.aspectRatio ||
      CREATIVE_MODELS.find((item) => item.id === initialModel)?.sizes[0] ||
      '1:1'
  );
  const [outputCount, setOutputCount] = useState(1);
  const [resolution, setResolution] = useState(
    CREATIVE_MODELS.find((item) => item.id === initialModel)?.resolutions?.[0]
  );
  const [showAllRatios, setShowAllRatios] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [resultIndex, setResultIndex] = useState(0);
  const preservedResultIndex = useRef<
    { taskId: string; index: number } | undefined
  >(undefined);
  const [resultDimensions, setResultDimensions] = useState<{
    url: string;
    width: number;
    height: number;
  }>();
  const [references, setReferences] = useState<ImageUploaderValue[]>([]);
  const [restoredFiles, setRestoredFiles] = useState<File[]>([]);
  const [authPreparing, setAuthPreparing] = useState(false);
  const [taskId, setTaskId] = useState<string>();
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [initialReferenceUrls, setInitialReferenceUrls] = useState<string[]>(
    []
  );
  const [selectedHistory, setSelectedHistory] = useState<AccountImageTask>();
  const [editParent, setEditParent] = useState<{
    id: string;
    image: string;
    round: number;
    branchId?: string;
  }>();
  const [editChange, setEditChange] = useState('');
  const [editKeep, setEditKeep] = useState('');
  const [compareId, setCompareId] = useState('');
  const [compareSplit, setCompareSplit] = useState(50);
  const [alphaBackground, setAlphaBackground] = useState(0);
  const [alphaStatus, setAlphaStatus] = useState<
    'checking' | 'opaque' | 'error'
  >();
  const workbenchLocale = messageLocale(getLocale());
  const launchCopy = seedreamWorkbenchCopy[workbenchLocale];
  const roundLabel = (round: number) =>
    workbenchLocale === 'zh'
      ? `第 ${round} 轮`
      : `${launchCopy.round} ${round}`;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [scene, setScene] = useState('general');
  const [requestContext, setRequestContext] = useState<{
    model: CreativeModelId;
    mode: typeof mode;
    scene: string;
  }>();
  const explicitSelection = useRef(false);
  const promptStarted = useRef(false);
  const referenceSelectionVersion = useRef(0);
  const applyingDraft = useRef(false);
  const [previousDraft, setPreviousDraft] =
    useState<ReturnType<typeof normalizeGeneratorDraft>>(null);
  const restoringTask = useRef(false);
  const refreshedTask = useRef<string | undefined>(undefined);
  const previousUser = useRef(session?.user?.id);
  const resumeAttempted = useRef(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [queuePurchaseTaskId, setQueuePurchaseTaskId] = useState<string>();
  const queueCheckoutBusy = useRef(false);
  const [purchaseDraft, setPurchaseDraft] = useState<GeneratorDraft>();
  const [purchaseQuote, setPurchaseQuote] = useState<GenerationPreflight>();
  const [selectedProductId, setSelectedProductId] = useState<string>();
  const latestRequest = useRef('');
  const queryClient = useQueryClient();
  const model = CREATIVE_MODELS.find((item) => item.id === modelId)!;
  const editSupported =
    !model.operations.length || model.operations.includes('edit');
  const availability = useQuery({
    queryKey: ['creative-models'],
    queryFn: ({ signal }) =>
      apiGet<ModelState[]>('/api/studio/models', {
        signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      }),
    retry: false,
    staleTime: 30_000,
  });
  const state = availability.data?.find((item) => item.id === modelId);
  const ready =
    hydrated &&
    !availability.isError &&
    model.productionEnabled &&
    Boolean(state?.configured && state.enabled);
  const outputRights = useQuery({
    queryKey: ['image-output-rights', session?.user?.id],
    queryFn: () => apiGet<{ maxOutputs: number | null }>('/api/images/usage'),
    enabled: !!session?.user,
    staleTime: 0,
    refetchInterval: 10000,
  });
  const supportsBatch =
    getCreativeOutputLimit(modelId) > 1 && outputRights.data?.maxOutputs !== 1;
  const count = supportsBatch ? outputCount : 1;
  const selectedResolution = model.resolutions?.includes(resolution || '')
    ? resolution
    : model.resolutions?.[0];
  const sizeControls = generatorSizeControls(model, ratio);
  const commonRatios = sizeControls.shapes.filter((shape) =>
    ['auto', '1:1', '16:9', '9:16'].includes(shape)
  );
  const visibleRatios = showAllRatios
    ? sizeControls.shapes
    : [...new Set([...commonRatios, sizeControls.shape])];
  const chooseShape = (shape: string) =>
    setRatio(selectGeneratorShape(model, shape, ratio));
  const sizeLabel = (value: string) =>
    value.startsWith('auto_')
      ? value.slice(5)
      : value === 'square_hd'
        ? focusedLayout
          ? m['generator_settings.hd']()
          : copy.size_hd
        : value === 'square'
          ? copy.size_standard
          : value === 'auto'
            ? copy.auto_label
            : copy.size_preset;
  const balance = useQuery({
    queryKey: ['account-balance', session?.user?.id],
    queryFn: () => apiGet<AccountCreditBalance>('/api/credits'),
    enabled: Boolean(session?.user),
    staleTime: 15000,
  });
  const imagePack = useSeedreamImagePack(session?.user?.id);
  const checkoutProducts = useQuery({
    queryKey: ['checkout-products'],
    queryFn: () => apiGet<CheckoutProduct[]>('/api/payment/products'),
    enabled: Boolean(session?.user),
    staleTime: 60_000,
  });
  const creditProducts = (checkoutProducts.data || []).filter((product) =>
    ['credits_boost', 'credits_flex_v2', 'credits_power_v2'].includes(
      product.productId
    )
  );
  const history = useQuery({
    queryKey: ['banana-recent-images', session?.user?.id],
    queryFn: () =>
      apiGet<{ items: AccountImageTask[] }>('/api/images?limit=24'),
    enabled: Boolean(session?.user),
    staleTime: 15_000,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) =>
        ['pending', 'processing'].includes(item.status)
      )
        ? 5000
        : false,
  });
  const task = useQuery({
    queryKey: ['nano-site-task', session?.user?.id, taskId],
    queryFn: () => apiGet<Task>(`/api/images/${taskId}`),
    enabled: Boolean(taskId && session?.user),
    retry: 2,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      query.state.status === 'error' ||
      ['success', 'failed', 'canceled'].includes(query.state.data?.status || '')
        ? false
        : typeof document !== 'undefined' &&
            document.visibilityState === 'visible'
          ? 2500
          : false,
  });
  useEffect(() => {
    if (task.data?.status === 'success') void outputRights.refetch();
  }, [task.data?.status]);
  const run = useMutation({
    mutationFn: async (draft: GeneratorDraft) => {
      if (
        seedreamWorkflowsV2Enabled &&
        draft.operation === 'edit' &&
        editParent
      )
        await editWorkspace.save({
          parent: editParent,
          change: editChange,
          keep: editKeep,
          compareId: compareId || undefined,
        });
      return apiPost<{ id: string }>('/api/studio/run', {
        model: draft.model,
        operation: draft.operation,
        prompt: draft.prompt,
        size: draft.aspectRatio,
        resolution: draft.resolution,
        outputFormat: 'png',
        outputCount: draft.outputCount,
        imageUrls: draft.imageUrls,
        editBranchId:
          draft.operation === 'edit' ? editParent?.branchId : undefined,
        editParentId:
          draft.operation === 'edit' &&
          editParent &&
          draft.imageUrls.includes(editParent.image)
            ? editParent.id
            : undefined,
      });
    },
    onSuccess: (data, submitted) => {
      explicitSelection.current = false;
      try {
        markGeneratorDraftAccepted(sessionStorage, submitted);
      } catch {
        /* History remains available without optional browser storage. */
      }
      setSelectedHistory(undefined);
      setTaskId(data.id);
      if (window.matchMedia('(max-width: 1023px)').matches)
        document.getElementById(`${fieldId}-preview`)?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'instant'
            : 'smooth',
          block: 'start',
        });
      setRequestContext({
        model: submitted.model as CreativeModelId,
        mode: submitted.operation,
        scene,
      });
      trackFunnelEvent('generate_started', {
        model: submitted.model,
        mode: submitted.operation,
        scene,
      });
      try {
        sessionStorage.setItem(
          `banana:active-task:${session?.user?.id}`,
          JSON.stringify({
            id: data.id,
            model: submitted.model,
            mode: submitted.operation,
            scene,
            ratio: submitted.aspectRatio,
            resolution: submitted.resolution,
            outputCount: submitted.outputCount,
          })
        );
      } catch {
        /* Resume remains available in history. */
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
      reportGenerationFailure(
        generationFailureCategory(error.message),
        'submission'
      );
      trackFunnelEvent('generate_failed', {
        model: modelId,
        scene,
        stage: 'submission',
      });
    },
  });
  const preflight = useMutation({
    mutationFn: (draft: GeneratorDraft) =>
      apiPost<GenerationPreflight>(
        '/api/studio/preflight',
        {
          model: draft.model,
          operation: draft.operation,
          prompt: draft.prompt,
          size: draft.aspectRatio,
          resolution: draft.resolution,
          outputFormat: 'png',
          outputCount: draft.outputCount,
          imageUrls: draft.imageUrls,
        },
        AbortSignal.timeout(15_000)
      ),
    onError: (error: Error) => {
      toast.error(error.message);
      reportGenerationFailure(
        generationFailureCategory(error.message),
        'preflight'
      );
      trackFunnelEvent('generate_failed', {
        model: modelId,
        scene,
        stage: 'preflight',
      });
    },
  });
  const working =
    run.isPending ||
    Boolean(
      taskId &&
      !task.isError &&
      !['success', 'failed', 'canceled'].includes(task.data?.status || '')
    );
  const form = useForm({
    defaultValues: { prompt: defaultDraft?.prompt ?? '' },
    validators: {
      onSubmit: z.object({ prompt: z.string().trim().min(1).max(32000) }),
    },
    onSubmit: async ({ value }) => {
      if (!ready || !session?.user || working || preflight.isPending) return;
      if (
        mode === 'edit' &&
        !references.some((item) => item.status === 'uploaded' && item.url)
      )
        return;
      remember();
      setTaskId(undefined);
      trackFunnelEvent('generate_clicked', {
        model: modelId,
        model_id: modelId,
        mode,
        scene,
        user_status: 'signed_in',
      });
      const submitted = normalizeGeneratorDraft(
        {
          prompt: value.prompt.trim(),
          model: modelId,
          operation: mode,
          aspectRatio: ratio,
          resolution: selectedResolution,
          outputCount: count,
          imageUrls:
            mode === 'edit'
              ? references
                  .filter((item) => item.status === 'uploaded' && item.url)
                  .map((item) => item.url)
              : [],
        },
        modelId,
        true
      );
      if (!submitted) return;
      const quote = await preflight
        .mutateAsync(submitted)
        .catch(() => undefined);
      if (!quote || latestRequest.current !== JSON.stringify(submitted)) return;
      queryClient.setQueryData<AccountCreditBalance>(
        ['account-balance', session.user.id],
        (current) =>
          current && typeof quote.generalBalance === 'number'
            ? { ...current, balance: quote.generalBalance }
            : current
      );
      trackFunnelEvent('generation_preflight_passed', {
        model: modelId,
        credits: quote.credits,
        can_generate: quote.canGenerate,
      });
      if (quote.canGenerate) {
        await run.mutateAsync(submitted).catch(() => undefined);
        return;
      }
      const recommended = recommendGenerationProduct(
        creditProducts,
        quote.shortfall
      );
      setPurchaseDraft(submitted);
      setQueuePurchaseTaskId(undefined);
      setPurchaseQuote(quote);
      setSelectedProductId(recommended?.productId);
      setPurchaseOpen(true);
      trackFunnelEvent('generation_paywall_shown', {
        model: modelId,
        credits: quote.credits,
        shortfall: quote.shortfall,
      });
      trackFunnelEvent('credit_balance_low', { model: modelId, scene });
    },
  });

  const pricedPrompt = useStore(form.store, (state) => state.values.prompt);
  const editWorkspace = useEditWorkspace(
    session?.user?.id,
    seedreamWorkflowsV2Enabled && draftLoaded,
    {
      parent: editParent,
      change: editChange,
      keep: editKeep,
      selectedTaskId: taskId || selectedHistory?.id,
      compareId: compareId || undefined,
    },
    (saved) => {
      if (explicitSelection.current) return;
      // The accepted task journal is newer than an unfinished draft autosave.
      try {
        if (sessionStorage.getItem(`banana:active-task:${session?.user?.id}`))
          return;
      } catch {
        /* Server history still works. */
      }
      setEditParent(saved.parent);
      setEditChange(saved.change);
      setEditKeep(saved.keep);
      setCompareId(saved.compareId || '');
      if (saved.parent) {
        restoringTask.current = true;
        setModelId(TARGET_IMAGE_MODEL_ID);
        setMode('edit');
        setInitialReferenceUrls([saved.parent.image]);
        form.setFieldValue(
          'prompt',
          [
            saved.change.trim() && `Change: ${saved.change.trim()}`,
            saved.keep.trim() && `Keep: ${saved.keep.trim()}`,
          ]
            .filter(Boolean)
            .join('\n')
        );
      }
      if (saved.selectedTaskId) setTaskId(saved.selectedTaskId);
    }
  );
  useEffect(() => {
    const current = normalizeGeneratorDraft(
      {
        model: modelId,
        operation: mode,
        prompt: pricedPrompt.trim(),
        aspectRatio: ratio,
        resolution: selectedResolution,
        outputCount: count,
        imageUrls: references
          .filter((item) => item.status === 'uploaded' && item.url)
          .map((item) => item.url),
      },
      modelId,
      true
    );
    latestRequest.current =
      ready && session?.user ? JSON.stringify(current) : '';
    return () => {
      latestRequest.current = '';
    };
  }, [
    modelId,
    mode,
    pricedPrompt,
    ratio,
    selectedResolution,
    count,
    references,
    ready,
    session?.user,
  ]);
  const unitCost = getCreativeUnitCredits(model, mode, selectedResolution, {
    size: ratio,
    prompt: pricedPrompt,
    referenceCount:
      mode === 'edit'
        ? references.filter((item) => item.status === 'uploaded' && item.url)
            .length
        : 0,
  });
  const cost = unitCost ? unitCost * count : undefined;
  const reportedModelStates = useRef(new Set<string>());
  const reportedReadyOperations = useRef(new Set<string>());
  const reportedQuotes = useRef(new Set<string>());
  const [quoteElement, setQuoteElement] = useState<HTMLElement | null>(null);
  const [quoteVisible, setQuoteVisible] = useState(false);
  useEffect(() => {
    if (!quoteElement || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setQuoteVisible(entry.isIntersecting && entry.intersectionRatio >= 0.5),
      { threshold: 0.5 }
    );
    observer.observe(quoteElement);
    return () => observer.disconnect();
  }, [quoteElement]);
  useEffect(() => {
    if (!hydrated || !ready) return;
    if (!reportedModelStates.current.has(modelId)) {
      reportedModelStates.current.add(modelId);
      trackFunnelEvent('model_status_ready', {
        model: modelId,
        source: 'generator',
      });
    }
    if (cost === undefined) return;
    const operationKey = `${modelId}:${mode}`;
    if (!reportedReadyOperations.current.has(operationKey)) {
      reportedReadyOperations.current.add(operationKey);
      trackFunnelEvent('generator_ready', {
        model_id: modelId,
        operation: mode,
      });
    }
    if (!quoteVisible) return;
    const key = [modelId, mode, ratio, selectedResolution, count, cost].join(
      ':'
    );
    if (reportedQuotes.current.has(key)) return;
    reportedQuotes.current.add(key);
    trackFunnelEvent('quote_view', {
      model: modelId,
      mode,
      credits: cost,
      output_count: count,
      source: 'generator',
    });
  }, [
    hydrated,
    ready,
    quoteVisible,
    modelId,
    mode,
    ratio,
    selectedResolution,
    count,
    cost,
  ]);
  const packImages = supportsSeedreamImagePack(
    modelId,
    mode,
    ratio,
    0,
    selectedResolution
  )
    ? (balance.data?.seedreamPackImages ?? 0)
    : 0;
  const packCoversRequest =
    typeof cost === 'number' &&
    packImages * SEEDREAM_IMAGE_PACK.creditsPerImage >= cost;
  const applyGeneratorDraft = useCallback(
    (
      draft: GeneratorDraft,
      options: { backupCurrent?: boolean; track?: boolean } = {}
    ) => {
      if (working) {
        toast.info(copy.active_preserved);
        return false;
      }
      referenceSelectionVersion.current += 1;
      setRestoredFiles([]);
      void clearLocalReferences().catch(() => {});
      const { backupCurrent = true, track = true } = options;
      if (backupCurrent) {
        try {
          savePreviousGeneratorDraft(sessionStorage);
          const raw = sessionStorage.getItem(PREVIOUS_GENERATOR_DRAFT_KEY);
          setPreviousDraft(
            raw
              ? normalizeGeneratorDraft(
                  JSON.parse(raw),
                  initialModel,
                  allModels
                )
              : null
          );
        } catch {
          /* Preparation still works without storage. */
        }
      }

      setEditParent(undefined);
      setEditChange('');
      setEditKeep('');
      applyingDraft.current = true;
      explicitSelection.current = true;
      form.setFieldValue('prompt', draft.prompt);
      setModelId(draft.model as CreativeModelId);
      setMode(draft.operation);
      setRatio(draft.aspectRatio);
      setResolution(draft.resolution);
      setOutputCount(draft.outputCount);
      setInitialReferenceUrls(draft.imageUrls);
      setReferences(
        draft.operation === 'edit'
          ? draft.imageUrls.map((url, index) => ({
              id: `reference-${index}`,
              preview: url,
              url,
              status: 'uploaded' as const,
            }))
          : []
      );
      setTaskId(undefined);
      setSelectedHistory(undefined);
      try {
        sessionStorage.setItem(
          'nano-site:draft:v2',
          JSON.stringify({ ...draft, pendingSelection: true })
        );
      } catch {
        /* Preparation still works without storage. */
      } finally {
        applyingDraft.current = false;
      }
      if (track)
        trackFunnelEvent('recipe_prefilled', {
          source: 'inline-selection',
          model: draft.model,
        });
      return true;
    },
    [allModels, copy.active_preserved, form, initialModel, working]
  );

  useEffect(() => {
    if (
      !draftLoaded ||
      !session?.user ||
      !ready ||
      working ||
      resumeAttempted.current ||
      new URLSearchParams(window.location.search).get('generation') !== 'resume'
    ) {
      return;
    }
    resumeAttempted.current = true;
    void (async () => {
      let intent;
      try {
        const raw = sessionStorage.getItem(GENERATION_PURCHASE_INTENT_KEY);
        intent = parseGenerationPurchaseIntent(raw ? JSON.parse(raw) : null);
      } catch {
        intent = null;
      }
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('generation');
      window.history.replaceState(
        window.history.state,
        '',
        cleanUrl.pathname + cleanUrl.search + cleanUrl.hash
      );
      if (!intent) {
        try {
          sessionStorage.removeItem(GENERATION_PURCHASE_INTENT_KEY);
        } catch {
          /* Optional storage cannot block the restored draft. */
        }
        return;
      }
      applyGeneratorDraft(intent.draft, { backupCurrent: false, track: false });
      const refreshed = await balance.refetch();
      const packImages = supportsSeedreamImagePack(
        intent.draft.model,
        intent.draft.operation,
        intent.draft.aspectRatio,
        intent.draft.imageUrls.length,
        intent.draft.resolution
      )
        ? (refreshed.data?.seedreamPackImages ?? 0)
        : 0;
      const available = seedreamPackSpendableBalance(
        refreshed.data?.balance ?? 0,
        packImages,
        intent.credits
      );
      if (available < intent.credits) {
        const quote = {
          credits: intent.credits,
          balance: available,
          shortfall: intent.credits - available,
          canGenerate: false,
        };
        const recommended = recommendGenerationProduct(
          creditProducts,
          quote.shortfall
        );
        setPurchaseDraft(intent.draft);
        setQueuePurchaseTaskId(undefined);
        setPurchaseQuote(quote);
        setSelectedProductId(recommended?.productId);
        setPurchaseOpen(true);
        return;
      }
      try {
        sessionStorage.removeItem(GENERATION_PURCHASE_INTENT_KEY);
      } catch {
        /* The URL is already consumed, preventing an automatic retry loop. */
      }
      trackFunnelEvent('generation_resumed', {
        model: intent.draft.model,
        credits: intent.credits,
      });
      await run.mutateAsync(intent.draft).catch(() => undefined);
    })();
  }, [
    applyGeneratorDraft,
    balance.refetch,
    creditProducts,
    draftLoaded,
    ready,
    run,
    session?.user,
    working,
  ]);

  const entryNavigation = useLocation({
    select: (location) => `${location.href}:${location.state.__TSR_key || ''}`,
  });
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setScene(normalizeCreativeScene(params.get('scene')));
    const read = (key: string): unknown => {
      try {
        const raw = sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };
    const stored = read('nano-site:draft:v2');
    const saved =
      stored &&
      typeof stored === 'object' &&
      ['/editor', '/nano-banana-pro'].includes(returnPath)
        ? { ...stored, operation: initialMode }
        : stored;
    const entry = resolveGeneratorEntry(
      params,
      saved,
      read('banana-account:handoff:v1'),
      initialModel,
      allModels
    );
    explicitSelection.current = entry.explicit;
    if (entry.explicit && entry.source !== 'saved-selection') {
      try {
        savePreviousGeneratorDraft(sessionStorage);
      } catch {
        /* Public recipes work without browser storage. */
      }
    }
    setPreviousDraft(
      normalizeGeneratorDraft(
        read(PREVIOUS_GENERATOR_DRAFT_KEY),
        initialModel,
        allModels
      )
    );
    const usePreset =
      defaultDraft && !entry.explicit && !entry.draft?.prompt.trim();
    const draft = usePreset ? defaultDraft : entry.draft;
    if (draft) {
      form.setFieldValue('prompt', draft.prompt);
      setModelId(draft.model as CreativeModelId);
      setMode(draft.operation);
      setRatio(draft.aspectRatio);
      setResolution(draft.resolution);
      setOutputCount(draft.outputCount);
      setInitialReferenceUrls(draft.imageUrls);
      setDraftRestored(!entry.explicit && !usePreset && Boolean(draft.prompt));
      if (entry.explicit && entry.source !== 'saved-selection')
        trackFunnelEvent('recipe_prefilled', {
          source: entry.source,
          model: draft.model,
          recipe_id: params.get('recipe') || 'account',
        });
    } else if (entry.missing) {
      toast.error(copy.prefill_failed);
      trackFunnelEvent('recipe_prefill_failed', { source: entry.source });
    } else {
      try {
        const oldPrompt = sessionStorage.getItem('nano-site:prompt');
        if (oldPrompt) form.setFieldValue('prompt', oldPrompt.slice(0, 32000));
      } catch {
        /* Optional legacy draft. */
      }
    }
    if (entry.explicit && draft) {
      try {
        sessionStorage.setItem(
          'nano-site:draft:v2',
          JSON.stringify({ ...draft, pendingSelection: true })
        );
        const clean = new URL(window.location.href);
        for (const key of [
          'recipe',
          'resume',
          'prompt',
          'model',
          'mode',
          'ratio',
          'resolution',
          'outputCount',
        ])
          clean.searchParams.delete(key);
        window.history.replaceState(
          window.history.state,
          '',
          clean.pathname + clean.search + clean.hash
        );
      } catch {
        /* Keep public recipe URL usable when storage is unavailable. */
      }
    }
    if (entry.source === 'account-handoff' && draft) {
      try {
        sessionStorage.removeItem('banana-account:handoff:v1');
      } catch {
        /* Optional storage. */
      }
    }
    setDraftLoaded(true);
  }, [
    form,
    initialModel,
    returnPath,
    allModels,
    defaultDraft,
    entryNavigation,
  ]);
  useEffect(() => {
    if (!draftLoaded) return;
    const save = () => {
      if (applyingDraft.current) return;
      try {
        window.sessionStorage.setItem(
          'nano-site:draft:v2',
          JSON.stringify({
            pendingSelection: explicitSelection.current,
            prompt: form.state.values.prompt,
            model: modelId,
            operation: mode,
            aspectRatio: ratio,
            resolution: selectedResolution,
            outputCount: count,
            imageUrls: references
              .filter(
                (item) =>
                  item.status === 'uploaded' && item.url?.startsWith('https://')
              )
              .map((item) => item.url),
          })
        );
      } catch {
        /* draft downloads remain available without storage */
      }
    };
    save();
    const subscription = form.store.subscribe(save);
    return () => subscription.unsubscribe();
  }, [
    draftLoaded,
    form,
    modelId,
    mode,
    ratio,
    selectedResolution,
    count,
    references,
  ]);
  useEffect(() => {
    if (!draftLoaded || !ready || mode !== 'edit') return;
    let canceled = false;
    const version = referenceSelectionVersion.current;
    const context = referenceDraftContext(
      form.state.values.prompt,
      modelId,
      mode
    );
    const selectedFiles = references.flatMap((item) =>
      item.localFile ? [item.localFile] : []
    );
    if (session?.user && selectedFiles.length) {
      setRestoredFiles(selectedFiles);
      return;
    }
    loadLocalReferences(context)
      .then((files) => {
        if (!canceled && version === referenceSelectionVersion.current)
          setRestoredFiles(files);
      })
      .catch(() => {
        /* Existing server reference URLs still work without IndexedDB. */
      });
    return () => {
      canceled = true;
    };
    // Restore only on entry/auth transition, never over an in-progress selection.
  }, [draftLoaded, ready, session?.user?.id]);
  useEffect(() => {
    if (draftLoaded && mode === 'generate' && !homeWorkflows) {
      referenceSelectionVersion.current += 1;
      setRestoredFiles([]);
      void clearLocalReferences().catch(() => {});
    }
  }, [draftLoaded, mode]);
  useEffect(() => {
    if (resolution !== selectedResolution) setResolution(selectedResolution);
  }, [resolution, selectedResolution]);
  useEffect(() => {
    if (!model.sizes.includes(ratio)) setRatio(model.sizes[0] || '1:1');
  }, [model, ratio]);
  useEffect(() => {
    const resume = () => {
      if (
        document.visibilityState === 'visible' &&
        taskId &&
        !task.isError &&
        !['success', 'failed', 'canceled'].includes(task.data?.status || '')
      )
        void task.refetch();
    };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [taskId, task.isError, task.data?.status, task.refetch]);
  useEffect(() => {
    setReferences(
      mode === 'edit'
        ? initialReferenceUrls
            .slice(0, model.maxReferences)
            .map((url, index) => ({
              id: `reference-${index}`,
              preview: url,
              url,
              status: 'uploaded',
            }))
        : []
    );
  }, [modelId, ready, mode, initialReferenceUrls, model.maxReferences]);
  useEffect(() => {
    if (!restoringTask.current) setTaskId(undefined);
    restoringTask.current = false;
  }, [modelId, mode, ratio, selectedResolution]);
  useEffect(() => {
    if (previousUser.current === session?.user?.id) return;
    const signingIn = !previousUser.current && Boolean(session?.user?.id);
    previousUser.current = session?.user?.id;
    if (signingIn) return;
    setTaskId(undefined);
    setSelectedHistory(undefined);
    setInitialReferenceUrls([]);
    setEditParent(undefined);
    setEditChange('');
    setEditKeep('');
    setCompareId('');
    homeReferenceFiles.current = [];
    setHomeReferenceSeed([]);
    setHomeRoles({});
    setHomeWorkflow('create');
  }, [session?.user?.id]);
  useEffect(() => {
    if (!session?.user || !draftLoaded) return;
    try {
      const raw = sessionStorage.getItem(
        `banana:active-task:${session.user.id}`
      );
      if (!raw) return;
      const queueReturn = isQueuePurchaseReturn(
        window.location.search,
        JSON.parse(raw)?.id || ''
      );
      if (explicitSelection.current && !queueReturn) {
        toast.info(copy.active_preserved);
        return;
      }
      const saved = parseActiveCreativeTask(raw);
      if (!saved) return;
      if (queueReturn) {
        explicitSelection.current = false;
        const url = new URL(window.location.href);
        url.searchParams.delete('queue_task');
        window.history.replaceState(
          window.history.state,
          '',
          url.pathname + url.search + url.hash
        );
      }
      const selected = saved.model;
      if (!allModels && !WORKBENCH_MODELS.some((id) => id === selected.id))
        return;
      restoringTask.current =
        selected.id !== modelId ||
        saved.mode !== mode ||
        saved.ratio !== ratio ||
        saved.resolution !== selectedResolution;
      setModelId(selected.id);
      setMode(saved.mode);
      if (selected.sizes.includes(saved.ratio)) setRatio(saved.ratio);
      setTaskId(saved.id);
      setOutputCount(saved.outputCount);
      setResolution(saved.resolution);
      setRequestContext({
        model: selected.id,
        mode: saved.mode,
        scene: saved.scene,
      });
    } catch {
      /* Invalid saved state cannot block new work. */
    }
  }, [session?.user?.id, draftLoaded, allModels]);
  useEffect(() => {
    if (
      !taskId ||
      !['success', 'failed', 'canceled'].includes(task.data?.status || '') ||
      refreshedTask.current === taskId
    )
      return;
    refreshedTask.current = taskId;
    const observed = trackGenerationOutcome(
      taskId,
      task.data!.status as 'success' | 'failed' | 'canceled',
      {
        model: requestContext?.model || modelId,
        model_id: requestContext?.model || modelId,
        operation: requestContext?.mode || mode,
        scene: requestContext?.scene || scene,
        error_category: task.data?.errorCategory ?? 'none',
      }
    );
    if (observed && task.data?.status === 'failed') {
      reportGenerationFailure(task.data.errorCategory ?? 'unknown', 'task');
    }
    if (task.data?.status === 'success' && requestContext?.mode === 'edit')
      trackFunnelEvent('image_edit_success', { model: requestContext.model });
    const editRound = task.data?.options?.edit_round;
    if (task.data?.status === 'success' && typeof editRound === 'number')
      trackFunnelEvent('edit_round_n', { round: editRound });
    try {
      if (
        task.data?.status === 'success' &&
        sessionStorage.getItem(FIRST_CREATION_KEY)
      ) {
        sessionStorage.removeItem(FIRST_CREATION_KEY);
        trackFunnelEvent('first_generation', {
          model: requestContext?.model || modelId,
        });
      }
      sessionStorage.removeItem(`banana:active-task:${session?.user?.id}`);
    } catch {
      /* Optional storage. */
    }
    void queryClient.invalidateQueries({ queryKey: ['banana-recent-images'] });
    void queryClient.invalidateQueries({ queryKey: ['user-credits'] });
    void queryClient.invalidateQueries({ queryKey: ['account-balance'] });
    void queryClient.invalidateQueries({
      queryKey: ['seedream-image-pack', session?.user?.id, null],
    });
  }, [taskId, task.data?.status, queryClient]);

  function remember() {
    try {
      window.sessionStorage.setItem(
        'nano-site:prompt',
        form.state.values.prompt
      );
      window.sessionStorage.setItem(
        'nano-site:draft:v2',
        JSON.stringify({
          pendingSelection: explicitSelection.current,
          prompt: form.state.values.prompt,
          model: modelId,
          operation: mode,
          aspectRatio: ratio,
          resolution: selectedResolution,
          outputCount: count,
          imageUrls: references
            .filter(
              (item) =>
                item.status === 'uploaded' && item.url?.startsWith('https://')
            )
            .map((item) => item.url),
        })
      );
    } catch {
      /* the brief can still be downloaded */
    }
  }
  useEffect(() => {
    const files = references.flatMap((item) =>
      item.localFile ? [item.localFile] : []
    );
    if (session?.user || mode !== 'edit' || !files.length) return;
    const saveBeforeAuth = async (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element ? event.target.closest('a') : null;
      if (!anchor || anchor.classList.contains('banana-generator__submit'))
        return;
      const target = new URL(anchor.href, window.location.origin);
      if (
        target.origin !== window.location.origin ||
        !/^\/(?:zh\/)?sign-(?:in|up)$/.test(target.pathname)
      )
        return;
      event.preventDefault();
      if (authPreparing) return;
      setAuthPreparing(true);
      remember();
      try {
        await saveLocalReferences(
          files,
          referenceDraftContext(form.state.values.prompt, modelId, mode)
        );
        if (!target.searchParams.has('callbackUrl'))
          target.searchParams.set('callbackUrl', authReturnPath + '#generator');
        trackFunnelEvent('generator_auth_requested', {
          model: modelId,
          mode,
          ui_source: 'configured_header_auth',
        });
        router.push(
          target.pathname.replace(/^\/zh(?=\/)/, '') +
            target.search +
            target.hash
        );
      } catch {
        toast.error(copy.reference_save_failed);
      } finally {
        setAuthPreparing(false);
      }
    };
    document.addEventListener('click', saveBeforeAuth, true);
    return () => document.removeEventListener('click', saveBeforeAuth, true);
  }, [
    references,
    session?.user?.id,
    mode,
    modelId,
    form,
    authReturnPath,
    authPreparing,
  ]);
  useEffect(() => {
    const files = references.flatMap((item) =>
      item.localFile ? [item.localFile] : []
    );
    if (session?.user || mode !== 'edit' || !files.length) return;
    return registerAuthDraftSaver(async () => {
      remember();
      try {
        await saveLocalReferences(
          files,
          referenceDraftContext(form.state.values.prompt, modelId, mode)
        );
      } catch (error) {
        toast.error(copy.reference_save_failed);
        throw error;
      }
    });
  }, [references, session?.user?.id, mode, modelId, form]);
  function savePurchaseIntent() {
    if (!purchaseDraft || !purchaseQuote) return false;
    remember();
    try {
      sessionStorage.setItem(
        GENERATION_PURCHASE_INTENT_KEY,
        JSON.stringify(
          createGenerationPurchaseIntent(purchaseDraft, purchaseQuote.credits)
        )
      );
      return true;
    } catch {
      toast.error(copy.purchase_storage_failed);
      return false;
    }
  }
  function openQueuePurchase() {
    if (
      !session?.user ||
      task.data?.status !== 'pending' ||
      task.data.queue?.source !== 'local' ||
      purchaseOpen
    )
      return;
    setQueuePurchaseTaskId(task.data.id);
    setPurchaseDraft(undefined);
    setPurchaseQuote(undefined);
    setSelectedProductId(undefined);
    setPurchaseOpen(true);
  }
  useEffect(() => {
    if (
      purchaseOpen &&
      queuePurchaseTaskId &&
      task.data?.id === queuePurchaseTaskId &&
      (task.data.status !== 'pending' || task.data.queue?.source !== 'local')
    ) {
      setPurchaseOpen(false);
      setQueuePurchaseTaskId(undefined);
    }
  }, [
    purchaseOpen,
    queuePurchaseTaskId,
    task.data?.id,
    task.data?.status,
    task.data?.queue?.source,
  ]);
  function saveQueuePurchaseReturn() {
    if (!queuePurchaseTaskId || !session?.user) return null;
    const path = queuePurchaseReturnPath(
      window.location.pathname + window.location.search,
      queuePurchaseTaskId
    );
    if (!path) return null;
    remember();
    try {
      sessionStorage.setItem(
        `banana:active-task:${session.user.id}`,
        JSON.stringify({
          id: queuePurchaseTaskId,
          model: requestContext?.model || modelId,
          mode: requestContext?.mode || mode,
          ratio,
          scene,
          outputCount: count,
          resolution: selectedResolution,
        })
      );
      sessionStorage.removeItem(GENERATION_PURCHASE_INTENT_KEY);
      return path;
    } catch {
      toast.error(copy.purchase_storage_failed);
      return null;
    }
  }
  async function continueToCheckout(productId = selectedProductId) {
    if (queuePurchaseTaskId) {
      if (!productId || queueCheckoutBusy.current) return;
      queueCheckoutBusy.current = true;
      try {
        const current = await task.refetch();
        if (current.isError) {
          toast.error(copy.error);
          return;
        }
        if (
          current.data?.id !== queuePurchaseTaskId ||
          current.data.status !== 'pending' ||
          current.data.queue?.source !== 'local'
        ) {
          setPurchaseOpen(false);
          setQueuePurchaseTaskId(undefined);
          return;
        }
        const path = saveQueuePurchaseReturn();
        if (!path) return;
        setPurchaseOpen(false);
        await router.push(
          `/checkout?product=${encodeURIComponent(productId)}&redirect=${encodeURIComponent(path)}`
        );
        setQueuePurchaseTaskId(undefined);
      } finally {
        queueCheckoutBusy.current = false;
      }
      return;
    }
    if (!productId || !savePurchaseIntent()) return;
    setPurchaseOpen(false);
    trackFunnelEvent('recommended_product_selected', {
      product: productId,
      source: 'generation_paywall',
    });
    router.push(
      `/checkout?product=${encodeURIComponent(productId)}&redirect=${encodeURIComponent('/?generation=resume#generator')}`
    );
  }
  function compareMonthlyPlans() {
    if (queuePurchaseTaskId) {
      const path = saveQueuePurchaseReturn();
      if (!path) return;
      setPurchaseOpen(false);
      router.push(`/pricing?redirect=${encodeURIComponent(path)}`);
      setQueuePurchaseTaskId(undefined);
      return;
    }
    if (!savePurchaseIntent()) return;
    setPurchaseOpen(false);
    router.push(
      `/pricing?redirect=${encodeURIComponent('/?generation=resume#generator')}`
    );
  }
  async function copyPrompt() {
    remember();
    try {
      await navigator.clipboard.writeText(form.state.values.prompt);
      toast.success(copy.copied);
    } catch {
      toast.error(copy.copy_failed);
    }
  }
  function downloadBrief() {
    remember();
    const brief = {
      model: modelId,
      operation: mode,
      prompt: form.state.values.prompt,
      aspectRatio: ratio,
      resolution: selectedResolution,
      outputCount: count,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(brief, null, 2)], { type: 'application/json' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nano-banana-creative-brief.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const resultImages =
    task.data?.status === 'success'
      ? task.data.images || []
      : !taskId && selectedHistory?.status === 'success'
        ? selectedHistory.images
        : [];
  const rawResult = (resultImages[resultIndex] || resultImages[0])?.imageUrl;
  const result = rawResult?.startsWith('https://') ? rawResult : undefined;
  const resultTask =
    task.data?.status === 'success' ? task.data : selectedHistory;
  const transparentResult = requestsTransparentImage(resultTask?.prompt);
  const downloadHref = `/api/images/${encodeURIComponent(resultTask?.id || '')}/download?index=${resultIndex}`;
  const resultRound = Number(resultTask?.options?.edit_round || 0);
  const rootId = String(resultTask?.options?.edit_root || resultTask?.id || '');
  const relatedRounds = (history.data?.items ?? [])
    .filter(
      (item) =>
        item.id !== resultTask?.id &&
        item.status === 'success' &&
        (item.id === rootId || item.options?.edit_root === rootId) &&
        item.images[0]?.imageUrl?.startsWith('https://')
    )
    .reverse();
  const compareTask = relatedRounds.find((item) => item.id === compareId);
  const compareImage = compareTask?.images[0]?.imageUrl;
  useEffect(() => setCompareSplit(50), [result, compareImage]);
  useEffect(() => setAlphaStatus(undefined), [downloadHref]);
  function startResultEdit(parent: Task, image: string, newBranch = false) {
    let parentSize = seedream55SizeFromProvider(parent.options?.image_size);
    if (typeof parent.options?.aspect_ratio === 'string') {
      try {
        parentSize = normalizeSeedream55Size(
          parent.options.aspect_ratio,
          typeof parent.options.resolution === 'string'
            ? parent.options.resolution
            : undefined
        );
      } catch {
        /* Other models retain the current compatible settings. */
      }
    }
    setEditChange('');
    setEditKeep('');
    prepareBananaGenerator({
      model: TARGET_IMAGE_MODEL_ID,
      mode: 'edit',
      prompt: '',
      ...(parentSize
        ? {
            aspectRatio: parentSize.aspectRatio,
            resolution: parentSize.resolution,
          }
        : {}),
      imageUrls: [image],
      outputCount: 1,
    });
    setEditParent({
      id: parent.id,
      image,
      round: Number(parent.options?.edit_round || 0) + 1,
      branchId: newBranch
        ? crypto.randomUUID()
        : typeof parent.options?.edit_branch === 'string'
          ? parent.options.edit_branch
          : undefined,
    });
    const selectedIndex = Math.max(
      0,
      (parent.images ?? []).findIndex((item) => item.imageUrl === image)
    );
    preservedResultIndex.current = { taskId: parent.id, index: selectedIndex };
    setResultIndex(selectedIndex);
    setTaskId(undefined);
    setSelectedHistory({
      ...parent,
      images: parent.images ?? [],
      prompt: parent.prompt ?? '',
      model: parent.model ?? TARGET_IMAGE_MODEL_ID,
      costCredits: parent.costCredits ?? 0,
      createdAt: parent.createdAt ?? '',
    });
    requestAnimationFrame(() => {
      const input = document.getElementById(`${fieldId}-edit-change`);
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    trackFunnelEvent('edit_this_result', { model: TARGET_IMAGE_MODEL_ID });
    trackWorkflowEvent(newBranch ? 'workflow_branch' : 'workflow_open', {
      workflow: 'edit',
    });
  }
  function setEditBrief(change: string, keep: string) {
    setEditChange(change);
    setEditKeep(keep);
    form.setFieldValue(
      'prompt',
      [
        change.trim() && `Change: ${change.trim()}`,
        keep.trim() && `Keep: ${keep.trim()}`,
        requestsTransparentImage(pricedPrompt) && transparentInstruction,
      ]
        .filter(Boolean)
        .join('\n')
    );
  }
  async function checkTransparentDownload() {
    setAlphaStatus('checking');
    try {
      const verification = seedreamWorkflowsV2Enabled
        ? await apiGet<{ verified: boolean }>(`${downloadHref}&verifyAlpha=1`)
        : { verified: true };
      if (!verification.verified) {
        setAlphaStatus('opaque');
        return;
      }
      const blob = await apiGetBlob(downloadHref);
      if (!(await hasPngTransparency(blob))) {
        setAlphaStatus('opaque');
        return;
      }
      trackFunnelEvent('transparent_download', { transparent: true });
      setAlphaStatus(undefined);
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = 'seedream-image.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setAlphaStatus('error');
    }
  }
  const resultSettings = Object.entries(resultTask?.options ?? {}).filter(
    ([key, value]) =>
      [
        'image_size',
        'aspect_ratio',
        'resolution',
        'quality',
        'output_format',
        'num_images',
        'seed',
      ].includes(key) && ['string', 'number'].includes(typeof value)
  );
  useEffect(() => {
    setResultIndex(
      !taskId && selectedHistory?.id === preservedResultIndex.current?.taskId
        ? (preservedResultIndex.current?.index ?? 0)
        : 0
    );
    preservedResultIndex.current = undefined;
  }, [taskId, selectedHistory?.id]);
  const pendingCopy =
    !hydrated || availability.isPending
      ? copy.checking
      : availability.isError
        ? copy.check_failed
        : ready
          ? copy.ready
          : copy.pending;
  const modelOptions = allModels
    ? SELECTABLE_CREATIVE_MODELS
    : WORKBENCH_MODELS.map(
        (id) => CREATIVE_MODELS.find((item) => item.id === id)!
      );
  const filteredModelOptions = modelOptions.filter(
    (option) =>
      (!hideLegacyModels || !option.id.startsWith('nano-banana')) &&
      modelName(option).toLowerCase().includes(modelSearch.toLowerCase())
  );
  const recommendedProduct = purchaseQuote
    ? recommendGenerationProduct(creditProducts, purchaseQuote.shortfall)
    : undefined;
  useEffect(() => {
    if (
      purchaseOpen &&
      recommendedProduct &&
      !creditProducts.some((product) => product.productId === selectedProductId)
    ) {
      setSelectedProductId(recommendedProduct.productId);
    }
  }, [creditProducts, purchaseOpen, recommendedProduct, selectedProductId]);
  useEffect(() => {
    const prepare = (event: Event) => {
      const detail = (event as CustomEvent<BananaGeneratorSelection>).detail;
      if (!detail) return;
      if (homeWorkflows)
        setHomeWorkflow(
          detail.mode === 'edit'
            ? 'edit'
            : requestsTransparentImage(detail.prompt)
              ? 'transparent'
              : 'create'
        );
      const promptSelection = typeof detail.prompt === 'string';
      const current = normalizeGeneratorDraft(
        {
          prompt: form.state.values.prompt,
          model: modelId,
          operation: mode,
          aspectRatio: ratio,
          resolution: selectedResolution,
          outputCount: count,
          imageUrls: references
            .filter((item) => item.status === 'uploaded' && item.url)
            .map((item) => item.url),
        },
        modelId,
        true
      );
      if (!current) return;
      const draft = generatorDraftFromSelection(
        current,
        detail,
        detail.model || modelId,
        allModels
      );
      if (!draft) return;
      if (
        !applyGeneratorDraft(draft, {
          backupCurrent: promptSelection,
          track: promptSelection,
        })
      )
        return;
      if (detail.scene) setScene(normalizeCreativeScene(detail.scene));
      const field = document.getElementById(
        detail.focus === 'shape' ? `${fieldId}-shape` : `${fieldId}-prompt`
      );
      field?.focus({ preventScroll: true });
    };
    window.addEventListener('banana:prepare-generator', prepare);
    return () =>
      window.removeEventListener('banana:prepare-generator', prepare);
  }, [
    allModels,
    applyGeneratorDraft,
    count,
    fieldId,
    form,
    mode,
    modelId,
    ratio,
    references,
    selectedResolution,
  ]);
  function homeReferenceKey(item: ImageUploaderValue) {
    return item.localFile
      ? `${item.localFile.name}:${item.localFile.size}:${item.localFile.lastModified}`
      : item.url || item.id;
  }
  function selectHomeWorkflow(id: HomeWorkflowId, writeUrl = true) {
    if (!homeWorkflows || working || preflight.isPending) return;
    let prompt = form.state.values.prompt;
    if (autoReferenceSuffix.current) {
      prompt = prompt.replace(autoReferenceSuffix.current, '').trim();
      autoReferenceSuffix.current = '';
    }
    if (id !== 'transparent' && autoTransparent.current) {
      prompt = prompt.replace(transparentInstruction, '').trim();
      autoTransparent.current = false;
    }
    restoringTask.current =
      modelId !== TARGET_IMAGE_MODEL_ID || mode !== workflowMode(id);
    if (mode !== 'edit' && workflowMode(id) === 'edit')
      setHomeReferenceSeed(homeReferenceFiles.current);
    setModelId(TARGET_IMAGE_MODEL_ID);
    setMode(workflowMode(id));
    if (id === 'transparent' && !requestsTransparentImage(prompt)) {
      prompt = [prompt.trim(), transparentInstruction]
        .filter(Boolean)
        .join('\n');
      autoTransparent.current = true;
    }
    form.setFieldValue('prompt', prompt);
    setHomeWorkflow(id);
    if (writeUrl) {
      const url = new URL(location.href);
      url.searchParams.set('workflow', id);
      window.history.replaceState(window.history.state, '', url);
    }
    trackFunnelEvent('cta_click', { source: 'homepage_workflow', action: id });
  }
  useEffect(() => {
    if (!homeWorkflows || !draftLoaded || workflowEntryApplied.current) return;
    workflowEntryApplied.current = true;
    const id = homeWorkflowFromSearch(location.search);
    if (id) selectHomeWorkflow(id, false);
  }, [draftLoaded, homeWorkflows]);
  useEffect(() => {
    if (homeWorkflows && modelId !== TARGET_IMAGE_MODEL_ID)
      setHomeWorkflow('create');
  }, [modelId, homeWorkflows]);
  useEffect(() => {
    if (!homeWorkflows || working) return;
    const available = references.filter((item) => item.url || item.localFile);
    const items =
      mode === 'edit' &&
      modelId === TARGET_IMAGE_MODEL_ID &&
      available.length > 1
        ? available.slice(0, 10)
        : [];
    const suffix = items.length
      ? '\n\n' +
        referencePrompt({
          id: 'homepage',
          name: 'Homepage references',
          items: items.map((item, index) => ({
            assetId: `home-reference-${index}`,
            role: homeRoles[homeReferenceKey(item)] || 'Subject',
          })),
        })
      : '';
    const current = form.state.values.prompt;
    const plain = autoReferenceSuffix.current
      ? current.replace(autoReferenceSuffix.current, '').trim()
      : current.trim();
    autoReferenceSuffix.current = suffix;
    if (current !== plain + suffix)
      form.setFieldValue('prompt', plain + suffix);
  }, [mode, modelId, homeRoles, references, working]);
  function loadHomeExample(id: HomeWorkflowId) {
    const item = homeWorkflows?.items.find((item) => item.id === id);
    if (!item || working || preflight.isPending) return;
    selectHomeWorkflow(id);
    form.setFieldValue('prompt', item.prompt);
    if (copy.example_applied) toast.success(copy.example_applied);
    autoTransparent.current = false;
    autoReferenceSuffix.current = '';
    setHomeRoles((current) => ({ ...current }));
    setHomeExamplesOpen(false);
    trackFunnelEvent('example_load', {
      source: 'homepage_workflow',
      action: id,
    });
    const prompt = document.getElementById(`${fieldId}-prompt`);
    if (window.matchMedia('(max-width: 767px)').matches) {
      // Wait for the mobile examples to collapse before measuring the prompt.
      // Otherwise scroll anchoring can undo the scroll during React's commit.
      requestAnimationFrame(() => {
        prompt?.scrollIntoView({
          block: 'center',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'instant'
            : 'smooth',
        });
      });
    } else prompt?.focus({ preventScroll: true });
  }
  function modelName(item: { id: CreativeModelId; label: string }) {
    return item.id === 'flux-2-pro' ? 'FLUX.2 [pro]' : item.label;
  }
  function modelSummary(id: CreativeModelId) {
    const summaries: Partial<Record<CreativeModelId, string>> = {
      'seedream-5.5': copy.model_seedream_55_summary,
      'seedream-5-pro': copy.model_seedream_pro_summary,
      'seedream-5-flash': copy.model_seedream_flash_summary,
      'seedream-5-lite': copy.model_seedream_lite_summary,
      'seedream-4.5': copy.model_seedream_45_summary,
      'seedream-4': copy.model_seedream_4_summary,
      'seedream-3': copy.model_seedream_3_summary,
      'flux-2-pro': copy.model_flux_summary,
    };
    if (summaries[id]) return summaries[id];
    if (!id.startsWith('nano-banana')) return copy.model_image_summary;
    const key =
      id === 'nano-banana-2.1'
        ? 'model_21_summary'
        : id === 'nano-banana-pro'
          ? 'model_pro_summary'
          : id === 'nano-banana-2-lite'
            ? 'model_lite_summary'
            : 'model_2_summary';
    return copy[key];
  }

  function chooseModel(option: (typeof CREATIVE_MODELS)[number]) {
    const nextResolution = option.resolutions?.includes(
      selectedResolution || ''
    )
      ? selectedResolution
      : option.resolutions?.[0];
    if (selectedResolution && selectedResolution !== nextResolution) {
      toast.info(
        m['banana.model_resolution_changed']({
          model: modelName(option),
          previous: selectedResolution,
          resolution: nextResolution || copy.provider_default,
        })
      );
    }
    setModelId(option.id);
    if (option.operations.length && !option.operations.includes(mode))
      setMode('generate');
    setResolution(nextResolution);
    setInitialReferenceUrls([]);
  }
  const PreviewSubheading = focusedLayout ? 'h3' : 'h4';

  const modelControl = (
    <div className="banana-generator__field">
      <span id={`${fieldId}-model-label`}>{copy.model}</span>
      <button
        type="button"
        id={`${fieldId}-model-trigger`}
        className="banana-generator__model"
        aria-label={copy.model}
        aria-expanded={modelPickerOpen}
        aria-controls={`${fieldId}-model-options`}
        disabled={working}
        onClick={() => {
          setModelPickerOpen((value) => !value);
          setModelSearch('');
        }}
      >
        <ModelBrandTile modelId={model.id} className="size-8" />
        <span className="banana-generator__model-copy">
          <strong>{modelName(model)}</strong>
          {!focusedLayout && <small>{modelSummary(modelId)}</small>}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {modelPickerOpen && (
        <fieldset
          id={`${fieldId}-model-options`}
          className="banana-generator__inline-models"
          disabled={working}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              setModelPickerOpen(false);
              document.getElementById(`${fieldId}-model-trigger`)?.focus();
            }
          }}
        >
          <div className="banana-generator__search">
            <Search size={16} aria-hidden />
            <input
              autoFocus
              type="search"
              value={modelSearch}
              onChange={(event) => setModelSearch(event.target.value)}
              aria-label={copy.search_models}
              placeholder={copy.search_models}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const items = document
                    .getElementById(`${fieldId}-model-options`)
                    ?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
                  if (items?.length)
                    items[
                      event.key === 'ArrowDown' ? 0 : items.length - 1
                    ]?.focus();
                }
              }}
            />
          </div>
          <div
            role="radiogroup"
            className="banana-generator__model-list"
            aria-labelledby={`${fieldId}-model-label`}
          >
            {filteredModelOptions.map((option, index) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                data-value={option.id}
                aria-label={modelName(option)}
                aria-checked={modelId === option.id}
                tabIndex={
                  modelId === option.id ||
                  (!filteredModelOptions.some((item) => item.id === modelId) &&
                    index === 0)
                    ? 0
                    : -1
                }
                className="banana-generator__model-option"
                onClick={() => {
                  chooseModel(option);
                  setModelPickerOpen(false);
                  document.getElementById(`${fieldId}-model-trigger`)?.focus();
                }}
                onKeyDown={(event) =>
                  moveChoice(
                    event,
                    filteredModelOptions.map((item) => item.id),
                    option.id,
                    (id) => {
                      const next = modelOptions.find((item) => item.id === id)!;
                      chooseModel(next);
                    }
                  )
                }
              >
                <ModelBrandTile modelId={option.id} />
                <span className="banana-generator__model-copy">
                  <strong>{modelName(option)}</strong>
                  <small>{modelSummary(option.id)}</small>
                </span>
                {modelId === option.id && <Check size={16} aria-hidden />}
              </button>
            ))}
          </div>
          {!modelOptions.some(
            (option) =>
              (!hideLegacyModels || !option.id.startsWith('nano-banana')) &&
              option.label.toLowerCase().includes(modelSearch.toLowerCase())
          ) && (
            <p className="banana-generator__no-models" role="status">
              {copy.no_models}
            </p>
          )}
        </fieldset>
      )}
    </div>
  );
  const ratioToggle = sizeControls.shapes.length > commonRatios.length && (
    <button
      type="button"
      disabled={working}
      className="banana-generator__more-ratios"
      aria-expanded={showAllRatios}
      onClick={() => setShowAllRatios((value) => !value)}
    >
      {showAllRatios ? copy.fewer_ratios : copy.more_ratios}
      <ChevronDown size={14} aria-hidden />
    </button>
  );

  const promptControl = (
    <form.Field name="prompt">
      {(field) => (
        <label
          className="banana-generator__field"
          htmlFor={`${fieldId}-prompt`}
        >
          <span>
            {copy.prompt}
            <span className="banana-generator__required" aria-hidden>
              *
            </span>
          </span>
          <textarea
            id={`${fieldId}-prompt`}
            aria-label={copy.prompt}
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(e) => {
              field.handleChange(e.target.value);
              if (e.target.value.trim() && !promptStarted.current) {
                promptStarted.current = true;
                trackFunnelEvent('prompt_started', {
                  model: modelId,
                  mode,
                  ui_source: 'homepage_generator',
                });
              }
            }}
            placeholder={copy.placeholder}
            maxLength={model.maxPromptLength}
            rows={6}
            disabled={working}
            aria-required="true"
            aria-invalid={field.state.meta.errors.length > 0}
          />
          <span
            className="banana-generator__character-count"
            hidden={!field.state.value.length}
          >
            {field.state.value.length}/{model.maxPromptLength}
          </span>
          {field.state.meta.errors.length > 0 && (
            <span role="alert" className="banana-generator__error">
              {copy.prompt_required}
            </span>
          )}
        </label>
      )}
    </form.Field>
  );
  const applyPromptTemplate = (prompt: string) => {
    const draft = normalizePromptGeneratorDraft(
      {
        prompt,
        model: modelId,
        operation: mode,
        aspectRatio: ratio,
        resolution: selectedResolution,
        outputCount: count,
        imageUrls: references
          .filter((item) => item.status === 'uploaded' && item.url)
          .map((item) => item.url),
      },
      modelId,
      allModels
    );
    if (draft) applyGeneratorDraft(draft);
  };
  const starterControls = (
    <div className="banana-generator__starters" aria-label={copy.starter_title}>
      {recipes
        .filter((recipe) => recipe.id !== 'edit')
        .slice(0, 6)
        .map((recipe) => (
          <button
            key={recipe.id}
            type="button"
            disabled={working}
            onClick={() => {
              applyPromptTemplate(recipe.prompt);
              setScene(
                normalizeCreativeScene(
                  recipe.id === 'portrait'
                    ? 'character'
                    : recipe.id === 'story'
                      ? 'social'
                      : recipe.id
                )
              );
              document
                .getElementById(`${fieldId}-prompt`)
                ?.focus({ preventScroll: true });
            }}
          >
            {recipe.title}
          </button>
        ))}
    </div>
  );
  const auxiliaryControls = (
    <>
      <div className="banana-generator__studio">
        <Link href="/settings" title={copy.studio_description}>
          <Sparkles size={16} aria-hidden /> {copy.studio_title}
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
      {(homeWorkflows || examples.length > 0) && (
        <button
          type="button"
          data-content-update="mobile-example-jump"
          className="banana-generator__example-jump"
          aria-expanded={homeWorkflows ? homeExamplesOpen : undefined}
          aria-controls={`${fieldId}-examples`}
          onClick={() => {
            if (homeWorkflows) setHomeExamplesOpen(true);
            requestAnimationFrame(() => {
              const target = document.getElementById(`${fieldId}-examples`);
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                  .matches
                  ? 'instant'
                  : 'smooth',
                block: 'start',
              });
            });
          }}
        >
          <Images size={16} aria-hidden />
          {copy.choose_example}
          <ArrowUpRight size={16} aria-hidden />
        </button>
      )}
    </>
  );
  return (
    <section
      aria-label={copy.workbench}
      className={
        focusedLayout
          ? 'banana-generator banana-generator--focused'
          : 'banana-generator'
      }
    >
      <AccountStatusNotice />
      <GenerationPurchaseDialog
        open={purchaseOpen}
        onOpenChange={(open) => {
          setPurchaseOpen(open);
          if (!open) setQueuePurchaseTaskId(undefined);
        }}
        purpose={queuePurchaseTaskId ? 'queue' : 'generation'}
        products={creditProducts}
        monthlyProducts={(checkoutProducts.data || [])
          .filter((product) =>
            ['starter_monthly', 'creator_monthly', 'pro_monthly'].includes(
              product.productId
            )
          )
          .map((product) => ({
            ...product,
            productName:
              product.productId === 'starter_monthly'
                ? m['landing.pricing.starter']()
                : product.productId === 'creator_monthly'
                  ? m['landing.pricing.creator']()
                  : m['landing.pricing.pro'](),
          }))}
        recommendedProductId={
          queuePurchaseTaskId ? undefined : recommendedProduct?.productId
        }
        selectedProductId={selectedProductId}
        requiredCredits={purchaseQuote?.credits ?? 0}
        balance={purchaseQuote?.balance ?? 0}
        copy={{
          ...copy,
          ...(queuePurchaseTaskId
            ? {
                purchase_title: m['banana.queue_faster'](),
                purchase_description: m['banana.queue_benefit'](),
              }
            : {}),
          upgrade_month_unit: m['pricing.unit.month'](),
          upgrade_monthly: m['landing.pricing.monthly'](),
          upgrade_credit_packs: m['landing.pricing.credit_packs'](),
          upgrade_popular: m['landing.pricing.popular'](),
          upgrade_monthly_credits: m['account.upgrade.credits_month'](),
          upgrade_billing: m['landing.pricing.auto_renew_note'](),
          upgrade_private: m['account.upgrade.feature_private'](),
          upgrade_refund: m['account.upgrade.feature_refund'](),
          upgrade_all_plans: m['account.upgrade.regular'](),
          upgrade_skip: m['account.upgrade.skip'](),
        }}
        onSelect={setSelectedProductId}
        onCheckout={continueToCheckout}
        onComparePlans={compareMonthlyPlans}
        featuredOffer={
          !queuePurchaseTaskId &&
          purchaseDraft &&
          supportsSeedreamImagePack(
            purchaseDraft.model,
            purchaseDraft.operation,
            purchaseDraft.aspectRatio,
            purchaseDraft.imageUrls.length,
            purchaseDraft.resolution
          ) &&
          imagePack.data?.eligible &&
          imagePack.data.available &&
          imagePack.data.remainingPurchases > 0 ? (
            <SeedreamPackEntry
              source="generation_paywall"
              onOpen={() => setPurchaseOpen(false)}
            />
          ) : undefined
        }
      />
      <div
        className="banana-generator__tabs"
        role="tablist"
        aria-label={copy.operation}
      >
        {(['generate', 'edit'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`${fieldId}-${value}-tab`}
            aria-selected={mode === value}
            aria-controls={`${fieldId}-panel`}
            tabIndex={mode === value ? 0 : -1}
            disabled={working || (value === 'edit' && !editSupported)}
            onClick={() => {
              if (homeWorkflows)
                selectHomeWorkflow(value === 'edit' ? 'edit' : 'create');
              else setMode(value);
            }}
            onKeyDown={(event) => {
              if (
                !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
              )
                return;
              event.preventDefault();
              const next =
                !editSupported || event.key === 'Home'
                  ? 'generate'
                  : event.key === 'End'
                    ? 'edit'
                    : value === 'generate'
                      ? 'edit'
                      : 'generate';
              if (homeWorkflows)
                selectHomeWorkflow(next === 'edit' ? 'edit' : 'create');
              else setMode(next);
              const tabs =
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                  '[role="tab"]'
                );
              tabs?.[next === 'generate' ? 0 : 1]?.focus();
            }}
          >
            {value === 'generate' ? (
              <Type size={16} aria-hidden />
            ) : (
              <Images size={16} aria-hidden />
            )}
            {copy[value === 'generate' ? 'generate_mode' : 'edit_mode']}
          </button>
        ))}
      </div>
      <div
        className="banana-generator__panel"
        id={`${fieldId}-panel`}
        role="tabpanel"
        aria-labelledby={`${fieldId}-${mode}-tab`}
      >
        <form
          className="banana-generator__form"
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          {!focusedLayout && auxiliaryControls}
          {!focusedLayout && modelControl}
          {mode === 'edit' && (
            <div className="banana-generator__uploader">
              <ImageUploader
                key={`${modelId}:${ready}:${session?.user?.id || 'guest'}`}
                allowMultiple
                maxImages={
                  homeWorkflow === 'references'
                    ? Math.min(10, model.maxReferences)
                    : model.maxReferences
                }
                maxSizeMB={10}
                uploadMode={ready && session?.user ? 'server' : 'local'}
                defaultPreviews={initialReferenceUrls}
                initialFiles={
                  homeWorkflows && homeReferenceSeed.length
                    ? homeReferenceSeed
                    : ready
                      ? restoredFiles
                      : undefined
                }
                onChange={(items) => {
                  setReferences(items);
                  if (homeWorkflows)
                    homeReferenceFiles.current = items.flatMap((item) =>
                      item.localFile ? [item.localFile] : []
                    );
                  // Keep restored/default references in sync after removal or a
                  // completed replacement, so changing tabs cannot revive old images.
                  if (
                    items.every(
                      (item) => item.status === 'uploaded' && item.url
                    )
                  ) {
                    const urls = items.map((item) => item.url!);
                    setInitialReferenceUrls((current) =>
                      current.length === urls.length &&
                      current.every((url, index) => url === urls[index])
                        ? current
                        : urls
                    );
                    if (session?.user && restoredFiles.length) {
                      setRestoredFiles([]);
                      void clearLocalReferences().catch(() => {});
                    }
                  }
                }}
                title={copy.reference}
                emptyHint={copy.reference_hint}
                copy={{
                  previewAlt: copy.preview,
                  replaceImage: copy.replace,
                  uploading: copy.uploading,
                  failed: copy.failed,
                  retry: copy.upload_retry,
                  removeImage: copy.remove,
                  upload: copy.upload,
                  maxSize: () => copy.max_size,
                }}
              />
            </div>
          )}
          {homeWorkflows &&
            modelId === TARGET_IMAGE_MODEL_ID &&
            references.filter((item) => item.url || item.localFile).length >
              1 &&
            mode === 'edit' && (
              <div className="home-reference-roles">
                {references
                  .filter((item) => item.url || item.localFile)
                  .map((item, index) => (
                    <label key={item.id}>
                      {homeWorkflows.reference} {index + 1}
                      <select
                        disabled={working || item.status !== 'uploaded'}
                        aria-label={`${homeWorkflows.reference} ${index + 1}`}
                        value={homeRoles[homeReferenceKey(item)] || 'Subject'}
                        onChange={(event) =>
                          setHomeRoles((previous) => ({
                            ...previous,
                            [homeReferenceKey(item)]: event.target
                              .value as (typeof referenceRoles)[number],
                          }))
                        }
                      >
                        {referenceRoles.map((role) => (
                          <option key={role} value={role}>
                            {homeWorkflows.roles[role]}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
              </div>
            )}
          {(previousDraft || (returnPath === '/free' && draftRestored)) && (
            <div
              className="border-border bg-muted/30 rounded-lg border p-3 text-sm"
              role="status"
            >
              <p>{previousDraft ? copy.previous_saved : copy.free_saved}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {previousDraft && (
                  <button
                    type="button"
                    disabled={working}
                    className="underline underline-offset-4"
                    onClick={() => {
                      const draft = previousDraft;
                      if (
                        applyGeneratorDraft(draft, {
                          backupCurrent: false,
                          track: false,
                        })
                      )
                        setPreviousDraft(null);
                    }}
                  >
                    {copy.restore_previous}
                  </button>
                )}
                {returnPath === '/free' && (
                  <button
                    type="button"
                    disabled={working}
                    className="underline underline-offset-4"
                    onClick={() => {
                      prepareBananaGenerator({
                        prompt: '',
                        model: initialModel,
                        mode: 'generate',
                        aspectRatio: '1:1',
                        outputCount: 1,
                        imageUrls: [],
                      });
                      setDraftRestored(false);
                    }}
                  >
                    {copy.free_start}
                  </button>
                )}
              </div>
            </div>
          )}
          {editParent && mode === 'edit' && (
            <fieldset
              className="banana-generator__edit-brief space-y-3 rounded-lg border p-3"
              disabled={working}
            >
              <legend className="px-1 text-sm font-semibold">
                {roundLabel(editParent?.round || 1)}
              </legend>
              <label className="block text-sm">
                {launchCopy.change}
                <textarea
                  id={`${fieldId}-edit-change`}
                  placeholder={m['generator_loop.edit_placeholder']()}
                  maxLength={Math.max(
                    0,
                    model.maxPromptLength - editKeep.length - 32
                  )}
                  rows={3}
                  className="bg-background mt-1 block w-full rounded-md border p-2"
                  value={editChange}
                  onChange={(e) => setEditBrief(e.target.value, editKeep)}
                />
              </label>
              <label className="block text-sm">
                {launchCopy.keep}
                <textarea
                  rows={2}
                  className="bg-background mt-1 block w-full rounded-md border p-2"
                  value={editKeep}
                  maxLength={Math.max(
                    0,
                    model.maxPromptLength - editChange.length - 32
                  )}
                  onChange={(e) => setEditBrief(editChange, e.target.value)}
                />
              </label>
            </fieldset>
          )}
          {seedreamWorkflowsV2Enabled && editWorkspace.error && (
            <p role="alert" className="text-destructive text-sm">
              {workbenchLocale === 'es'
                ? 'No se pudo guardar el borrador o se modificó en otra pestaña. Recarga la página para continuar.'
                : workbenchLocale === 'zh'
                  ? '编辑草稿未保存或已在其他页面更新。请刷新后继续。'
                  : workbenchLocale === 'ja'
                    ? '編集の保存に失敗したか、別のタブで更新されました。再読み込みしてください。'
                    : 'The edit draft could not be saved or changed in another tab. Reload before continuing.'}
            </p>
          )}
          {editParent && mode === 'edit' ? (
            <button
              type="button"
              className="banana-generator__leave-edit"
              disabled={working}
              onClick={() => {
                setEditParent(undefined);
                setEditChange('');
                setEditKeep('');
              }}
            >
              {m['generator_loop.free_edit']()}
            </button>
          ) : (
            promptControl
          )}
          {focusedLayout ? (
            <details className="banana-generator__starter-disclosure">
              <summary>{copy.starter_title}</summary>
              {starterControls}
            </details>
          ) : (
            starterControls
          )}
          {focusedLayout && modelControl}
          <div className="banana-generator__settings banana-generator__settings--choices">
            {modelId === TARGET_IMAGE_MODEL_ID && (
              <div className="space-y-1 rounded-lg border p-3 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={working}
                    checked={requestsTransparentImage(pricedPrompt)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      const next = checked
                        ? [pricedPrompt.trim(), transparentInstruction]
                            .filter(Boolean)
                            .join('\n')
                        : pricedPrompt
                            .replace(transparentInstruction, '')
                            .replace(/\btransparent background\.?/gi, '')
                            .trim();
                      form.setFieldValue('prompt', next);
                      trackFunnelEvent('transparent_toggle', {
                        transparent: checked,
                      });
                    }}
                  />
                  {launchCopy.transparent}
                </label>
                <p className="text-muted-foreground text-xs">
                  {launchCopy.alphaHelp}
                </p>
              </div>
            )}
            <fieldset
              className="banana-generator__choice-field"
              disabled={working}
            >
              <legend
                id={`${fieldId}-shape-label`}
                className={
                  focusedLayout ? 'banana-generator__choice-heading' : undefined
                }
              >
                <span>{copy.shape}</span>
                {focusedLayout && ratioToggle}
              </legend>
              <div
                role="radiogroup"
                aria-labelledby={`${fieldId}-shape-label`}
                className="banana-generator__ratio-grid"
              >
                {visibleRatios.map((size) => (
                  <button
                    key={size}
                    id={
                      sizeControls.shape === size
                        ? `${fieldId}-shape`
                        : undefined
                    }
                    type="button"
                    role="radio"
                    data-value={size}
                    aria-label={
                      size === 'auto' ? copy.auto_label : displaySizeRatio(size)
                    }
                    aria-checked={sizeControls.shape === size}
                    tabIndex={sizeControls.shape === size ? 0 : -1}
                    onClick={() => chooseShape(size)}
                    onKeyDown={(event) =>
                      moveChoice(event, visibleRatios, size, chooseShape)
                    }
                  >
                    <span className="banana-generator__ratio-drawing">
                      <RatioIcon ratio={size} />
                    </span>
                    <span>
                      {size === 'auto'
                        ? copy.auto_label
                        : displaySizeRatio(size)}
                    </span>
                  </button>
                ))}
              </div>
              {!focusedLayout && ratioToggle}
            </fieldset>
            <fieldset
              className="banana-generator__choice-field"
              disabled={working}
            >
              <legend id={`${fieldId}-resolution-label`}>
                {copy.resolution}
              </legend>
              {model.resolutions?.length ? (
                <div
                  role="radiogroup"
                  aria-labelledby={`${fieldId}-resolution-label`}
                  className="banana-generator__resolution-grid"
                  style={{
                    gridTemplateColumns: `repeat(${model.resolutions?.length || sizeControls.sizeChoices.length}, minmax(0, 1fr))`,
                  }}
                >
                  {model.resolutions.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      data-value={value}
                      aria-label={value}
                      aria-checked={selectedResolution === value}
                      tabIndex={selectedResolution === value ? 0 : -1}
                      onClick={() => setResolution(value)}
                      onKeyDown={(event) =>
                        moveChoice(
                          event,
                          model.resolutions!,
                          value,
                          setResolution
                        )
                      }
                    >
                      <strong>{value}</strong>
                    </button>
                  ))}
                </div>
              ) : sizeControls.sizeChoices.length > 1 ? (
                <div
                  role="radiogroup"
                  aria-labelledby={`${fieldId}-resolution-label`}
                  className="banana-generator__resolution-grid"
                  style={{
                    gridTemplateColumns: `repeat(${model.resolutions?.length || sizeControls.sizeChoices.length}, minmax(0, 1fr))`,
                  }}
                >
                  {sizeControls.sizeChoices.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      data-value={value}
                      aria-label={sizeLabel(value)}
                      aria-checked={ratio === value}
                      tabIndex={ratio === value ? 0 : -1}
                      onClick={() => setRatio(value)}
                      onKeyDown={(event) =>
                        moveChoice(
                          event,
                          sizeControls.sizeChoices,
                          value,
                          setRatio
                        )
                      }
                    >
                      <strong>{sizeLabel(value)}</strong>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="banana-generator__fixed-resolution">
                  {model.sizeParameter === 'image_size' &&
                  sizeControls.shape !== 'auto'
                    ? copy.size_preset
                    : copy.provider_default}
                </div>
              )}
              {!model.resolutions?.length && (
                <p className="banana-generator__option-hint">
                  {sizeControls.shape === 'auto'
                    ? sizeControls.automatic.some((value) =>
                        value.startsWith('auto_')
                      )
                      ? focusedLayout
                        ? copy.settings_auto_hint
                        : copy.size_auto_hint
                      : copy.resolution_fixed
                    : model.sizeParameter === 'image_size'
                      ? focusedLayout
                        ? copy.settings_preset_hint
                        : copy.size_preset_hint
                      : copy.resolution_fixed}
                </p>
              )}
            </fieldset>
          </div>
          <div className="banana-generator__field banana-generator__output-card">
            <span id={`${fieldId}-outputs`}>{copy.output_count}</span>
            <div
              className="banana-generator__outputs"
              data-single-output={
                (focusedLayout && !supportsBatch) || undefined
              }
              role="radiogroup"
              aria-labelledby={`${fieldId}-outputs`}
              aria-describedby={
                focusedLayout && getCreativeOutputLimit(modelId) <= 1
                  ? `${fieldId}-output-limit`
                  : undefined
              }
            >
              {[1, 2, 3, 4].map((number) => (
                <button
                  key={number}
                  type="button"
                  role="radio"
                  aria-label={
                    number === 1
                      ? m['generator_loop.one_image']()
                      : m['generator_loop.images']({ count: number })
                  }
                  disabled={working || (!supportsBatch && number !== 1)}
                  aria-checked={count === number}
                  tabIndex={count === number ? 0 : -1}
                  onClick={() => setOutputCount(number)}
                  onKeyDown={(event) => {
                    if (
                      !supportsBatch ||
                      !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
                        event.key
                      )
                    )
                      return;
                    event.preventDefault();
                    const next =
                      event.key === 'Home'
                        ? 1
                        : event.key === 'End'
                          ? 4
                          : event.key === 'ArrowRight'
                            ? (number % 4) + 1
                            : ((number + 2) % 4) + 1;
                    setOutputCount(next);
                    event.currentTarget.parentElement
                      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                      [next - 1]?.focus();
                  }}
                >
                  ×{number}
                </button>
              ))}
            </div>
            {focusedLayout && getCreativeOutputLimit(modelId) <= 1 && (
              <p
                id={`${fieldId}-output-limit`}
                className="banana-generator__option-hint"
              >
                {copy.settings_single_output}
              </p>
            )}
          </div>
          <div
            className={focusedLayout ? 'banana-generator__decision' : undefined}
          >
            <section
              ref={setQuoteElement}
              className="banana-generator__quote"
              aria-label={copy.flow_quote}
            >
              {ready &&
                typeof cost === 'number' &&
                count > 1 &&
                !packCoversRequest && (
                  <p className="banana-generator__unit-cost">
                    {m['generator_loop.unit_cost']({
                      cost: cost / count,
                      count,
                    })}
                  </p>
                )}
              <dl>
                <div
                  className={
                    focusedLayout ? 'banana-generator__cost-total' : undefined
                  }
                >
                  <dt>
                    {focusedLayout
                      ? copy.settings_total
                      : copy.cost_label || copy.flow_cost}
                  </dt>
                  <dd
                    aria-live={focusedLayout ? 'polite' : undefined}
                    aria-atomic={focusedLayout ? true : undefined}
                  >
                    {focusedLayout && preflight.isPending
                      ? copy.settings_checking
                      : ready && typeof cost === 'number'
                        ? packCoversRequest
                          ? m['seedream_pack.usage']({ count })
                          : `${cost} ${copy.credits}`
                        : pendingCopy}
                  </dd>
                </div>
                {hydrated && session?.user && (
                  <>
                    <div>
                      <dt>{copy.balance_label || copy.flow_balance}</dt>
                      <dd>{balance.data?.balance ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>{copy.after_label || copy.flow_after}</dt>
                      <dd>
                        {ready && typeof cost === 'number' && balance.data
                          ? Math.max(
                              0,
                              balance.data.balance -
                                (packCoversRequest ? 0 : cost)
                            )
                          : '—'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
              {hydrated && session?.user && packImages > 0 && (
                <p className="banana-generator__status">
                  {m['seedream_pack.balance']({ count: packImages })}
                </p>
              )}
              {!focusedLayout &&
                rewardContent?.({ cost, ready, signedIn: !!session?.user })}
            </section>
            <form.Subscribe selector={(s) => s.values.prompt}>
              {(prompt) => (
                <>
                  {!session?.user && prompt.trim() ? (
                    <Link
                      href={`/sign-in?callbackUrl=${encodeURIComponent(authReturnPath + (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('recipe') ? (authReturnPath.includes('?') ? '&recipe=' : '?recipe=') + encodeURIComponent(new URLSearchParams(window.location.search).get('recipe')!) : '') + '#generator')}`}
                      aria-busy={authPreparing}
                      onClick={async (event) => {
                        event.preventDefault();
                        if (authPreparing) return;
                        const destination = new URL(event.currentTarget.href);
                        setAuthPreparing(true);
                        remember();
                        try {
                          await saveLocalReferences(
                            mode === 'edit'
                              ? references.flatMap((item) =>
                                  item.localFile ? [item.localFile] : []
                                )
                              : [],
                            referenceDraftContext(prompt, modelId, mode)
                          );
                        } catch {
                          toast.error(copy.reference_save_failed);
                          setAuthPreparing(false);
                          return;
                        }
                        trackFunnelEvent('generate_clicked', {
                          model: modelId,
                          model_id: modelId,
                          mode,
                          scene,
                          user_status: 'guest',
                          authenticated: false,
                        });
                        trackFunnelEvent('generator_auth_requested', {
                          model: modelId,
                          mode,
                          ui_source: 'homepage_generator',
                        });
                        router.push(
                          destination.pathname.replace(/^\/zh(?=\/)/, '') +
                            destination.search +
                            destination.hash
                        );
                      }}
                      className="banana-generator__submit"
                    >
                      <Sparkles size={16} aria-hidden />
                      {copy.signin}
                    </Link>
                  ) : (
                    <button
                      type="submit"
                      className="banana-generator__submit"
                      disabled={
                        !ready ||
                        !prompt.trim() ||
                        working ||
                        preflight.isPending ||
                        (mode === 'edit' &&
                          !references.some(
                            (item) => item.status === 'uploaded' && item.url
                          ))
                      }
                    >
                      {working || preflight.isPending ? (
                        <Loader2
                          size={16}
                          className="animate-spin"
                          aria-hidden
                        />
                      ) : (
                        prompt.trim() && <Sparkles size={16} aria-hidden />
                      )}
                      {working
                        ? copy.working
                        : preflight.isPending
                          ? copy.purchase_preflight
                          : mode === 'edit' &&
                              !references.some(
                                (item) => item.status === 'uploaded' && item.url
                              )
                            ? copy.upload_first
                            : !prompt.trim()
                              ? copy.prompt_first
                              : count === 1
                                ? m['generator_loop.generate_one']()
                                : m['generator_loop.generate']({ count })}
                    </button>
                  )}
                  <SeedreamPackEntry source="generator" />
                  <SeedreamPackLowBalance status={imagePack.data} />
                  {(availability.isError || !ready || working) && (
                    <p className="banana-generator__status" role="status">
                      {pendingCopy}
                      {ready && cost ? ` ${cost} ${copy.credits}.` : ''}
                    </p>
                  )}
                  {availability.isError && (
                    <button
                      type="button"
                      onClick={() => void availability.refetch()}
                    >
                      {m['tool_flow.retry_availability']()}
                    </button>
                  )}
                  <details className="banana-generator__extras">
                    <summary>{copy.prompt_tools}</summary>
                    <p className="banana-generator__draft">
                      {draftRestored ? copy.draft_restored : copy.draft_saved}
                    </p>
                    <div className="banana-generator__utilities">
                      <button
                        type="button"
                        onClick={copyPrompt}
                        disabled={!prompt.trim()}
                      >
                        <Copy size={13} aria-hidden />
                        {copy.copy}
                      </button>
                      <button
                        type="button"
                        onClick={downloadBrief}
                        disabled={!prompt.trim()}
                      >
                        <Download size={13} aria-hidden />
                        {copy.save}
                      </button>
                    </div>
                  </details>
                </>
              )}
            </form.Subscribe>
          </div>
          {focusedLayout && (
            <div className="banana-generator__support">
              {rewardContent?.({ cost, ready, signedIn: !!session?.user })}
            </div>
          )}
          {focusedLayout && auxiliaryControls}
          {(run.error || task.isError || task.data?.status === 'failed') && (
            <p role="alert" className="banana-generator__error">
              {localizeNotice(
                run.error?.message || task.data?.errorMessage || copy.error,
                undefined,
                'error'
              )}{' '}
              {copy.flow_failed}
            </p>
          )}
          {task.isError && (
            <button
              type="button"
              className="banana-generator__retry"
              onClick={() => void task.refetch()}
            >
              {copy.retry}
            </button>
          )}
          {recipes.length > 0 && (
            <details className="banana-generator__recipes">
              <summary>{copy.recipes}</summary>
              <p>{copy.prompt_note}</p>
              <div>
                {recipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    disabled={working}
                    onClick={() => {
                      applyPromptTemplate(recipe.prompt);
                      if (recipe.id === 'edit') setMode('edit');
                    }}
                  >
                    {recipe.title}
                  </button>
                ))}
              </div>
            </details>
          )}
        </form>
        <div
          id={`${fieldId}-preview`}
          className="banana-generator__preview"
          aria-live={task.data?.status === 'pending' ? 'off' : 'polite'}
          aria-busy={working && task.data?.status !== 'pending'}
        >
          <div className="banana-generator__preview-heading">
            {focusedLayout ? (
              <h2>{copy.preview_heading}</h2>
            ) : (
              <h3>{copy.preview_heading}</h3>
            )}
            <span className="banana-generator__state" data-ready={ready}>
              {working
                ? task.data?.status === 'pending'
                  ? m['account_assets.status_pending']()
                  : copy.working
                : pendingCopy}
            </span>
          </div>
          {result ? (
            <>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                aria-label={copy.view_result}
                className="banana-generator__result-canvas"
                style={
                  transparentResult
                    ? {
                        background:
                          alphaBackground === 1
                            ? '#fff'
                            : alphaBackground === 2
                              ? '#000'
                              : 'repeating-conic-gradient(#ddd 0% 25%, #f8f8f8 0% 50%) 0 0 / 20px 20px',
                      }
                    : undefined
                }
              >
                <img
                  src={result}
                  alt={copy.result}
                  className="banana-generator__result-image"
                  onLoad={(event) =>
                    setResultDimensions({
                      url: event.currentTarget.currentSrc,
                      width: event.currentTarget.naturalWidth,
                      height: event.currentTarget.naturalHeight,
                    })
                  }
                />
                <span className="banana-generator__zoom">
                  <Maximize2 size={16} aria-hidden />
                  {copy.view_result}
                </span>
              </button>
              {transparentResult ? (
                <>
                  {seedreamWorkflowsV2Enabled && (
                    <div
                      className="flex flex-wrap gap-2"
                      role="group"
                      aria-label={launchCopy.previewBackground}
                    >
                      {launchCopy.backgrounds.map((label, index) => (
                        <button
                          type="button"
                          key={label}
                          aria-pressed={alphaBackground === index}
                          className="rounded border px-3 py-2 text-sm aria-pressed:border-cyan-400"
                          onClick={() => setAlphaBackground(index)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    className="banana-generator__download"
                    disabled={alphaStatus === 'checking'}
                    onClick={() => void checkTransparentDownload()}
                  >
                    {alphaStatus === 'checking'
                      ? launchCopy.checking
                      : copy.download_image}{' '}
                    <Download size={14} aria-hidden />
                  </button>
                </>
              ) : (
                <a
                  href={downloadHref}
                  className="banana-generator__download"
                  onClick={() =>
                    trackFunnelEvent('image_download', {
                      model: modelId,
                      scene,
                    })
                  }
                >
                  {copy.download_image} <Download size={14} aria-hidden />
                </a>
              )}
              {(alphaStatus === 'opaque' || alphaStatus === 'error') && (
                <div role="status" className="rounded-md border p-3 text-sm">
                  <p>
                    {alphaStatus === 'opaque'
                      ? launchCopy.noAlpha
                      : launchCopy.checkFailed}
                  </p>
                  <button
                    type="button"
                    className="mr-4 underline"
                    onClick={() =>
                      document.getElementById(`${fieldId}-prompt`)?.focus()
                    }
                  >
                    {launchCopy.retry}
                  </button>
                  <a
                    className="underline"
                    href={downloadHref}
                    onClick={() =>
                      trackFunnelEvent('transparent_download', {
                        transparent: false,
                      })
                    }
                  >
                    {launchCopy.keepFile}
                  </a>
                </div>
              )}
              <details className="banana-generator__extras">
                <summary>{copy.result_details}</summary>
                <dl className="text-xs leading-6 break-words">
                  <dt>{copy.result_endpoint}</dt>
                  <dd>{resultTask?.model ?? '—'}</dd>
                  <dt>{copy.result_submitted}</dt>
                  <dd>
                    {resultTask?.createdAt
                      ? new Date(resultTask.createdAt).toISOString()
                      : '—'}
                  </dd>
                  <dt>{copy.result_dimensions}</dt>
                  <dd>
                    {resultDimensions?.url === result
                      ? `${resultDimensions.width} × ${resultDimensions.height} px`
                      : '—'}
                  </dd>
                  <dt>{copy.cost_label}</dt>
                  <dd>
                    {resultTask?.costCredits ?? '—'} {copy.credits}
                  </dd>
                  {resultSettings.map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {resultTask?.batchSettlement &&
                resultTask.batchSettlement.requested > 1 && (
                  <p className="banana-generator__batch-summary" role="status">
                    {batchSummary(resultTask.batchSettlement)}
                  </p>
                )}
              {resultImages.length > 1 && (
                <div
                  className="banana-generator__batch-results"
                  aria-label={copy.batch_results}
                >
                  {resultImages.map(
                    (image, index) =>
                      image.imageUrl?.startsWith('https://') && (
                        <button
                          key={`${index}:${image.imageUrl}`}
                          type="button"
                          aria-label={`${copy.result} ${index + 1}`}
                          aria-pressed={resultIndex === index}
                          onClick={() => setResultIndex(index)}
                        >
                          <img
                            src={image.imageUrl}
                            alt={`${copy.result} ${index + 1}`}
                          />
                        </button>
                      )
                  )}
                </div>
              )}
              <p className="banana-generator__selection-hint" role="status">
                {m['generator_loop.selected']({
                  index: resultIndex + 1,
                  count: resultImages.length,
                })}
              </p>
              <div className="banana-result-actions">
                <button
                  type="button"
                  disabled={working || !resultTask}
                  onClick={() => {
                    if (resultTask) startResultEdit(resultTask, result);
                  }}
                >
                  {m['generator_loop.continue']()}
                </button>
                {seedreamWorkflowsV2Enabled && resultRound > 0 && (
                  <button
                    type="button"
                    disabled={working || !resultTask}
                    onClick={() => {
                      if (resultTask) startResultEdit(resultTask, result, true);
                    }}
                  >
                    {launchCopy.branch}
                  </button>
                )}
                <button
                  type="button"
                  disabled={working}
                  onClick={() => {
                    setTaskId(undefined);
                    setSelectedHistory(undefined);
                    trackFunnelEvent('result_next_step', {
                      action: 'variation',
                      scene,
                    });
                    (
                      document.getElementById(`${fieldId}-edit-change`) ||
                      document.getElementById(`${fieldId}-prompt`)
                    )?.focus();
                  }}
                >
                  {m['generator_loop.another']()}
                </button>
                <Link href="/settings/assets">{copy.flow_assets}</Link>
              </div>
              <FirstGenerationFeedback
                taskId={taskId}
                status={task.data?.status}
                modelId={modelId}
              />
              {relatedRounds.length > 0 && (
                <section className="banana-comparison-panel">
                  <PreviewSubheading className="font-semibold">
                    {launchCopy.rounds} ·{' '}
                    {resultRound
                      ? roundLabel(resultRound)
                      : launchCopy.original}
                  </PreviewSubheading>
                  <label className="banana-comparison-panel__select">
                    {launchCopy.compare}
                    <select
                      value={compareImage ? compareId : ''}
                      onChange={(e) => setCompareId(e.target.value)}
                    >
                      <option value="">—</option>
                      {relatedRounds.map((item) => (
                        <option value={item.id} key={item.id}>
                          {item.options?.edit_round
                            ? roundLabel(Number(item.options.edit_round))
                            : launchCopy.original}{' '}
                          · {new Date(item.createdAt).toLocaleTimeString()}
                        </option>
                      ))}
                    </select>
                  </label>
                  {compareImage && (
                    <ImageComparison
                      key={`${result}|${compareImage}`}
                      before={compareImage}
                      after={result}
                      beforeLabel={
                        compareTask?.options?.edit_round
                          ? roundLabel(Number(compareTask.options.edit_round))
                          : launchCopy.original
                      }
                      afterLabel={launchCopy.compareAfter}
                      value={compareSplit}
                      onValueChange={setCompareSplit}
                      copy={{
                        label: launchCopy.compare,
                        hint: launchCopy.compareHint,
                        reset: launchCopy.compareReset,
                        error: launchCopy.compareError,
                      }}
                    />
                  )}
                  <div className="banana-comparison-panel__history">
                    {relatedRounds.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        disabled={working}
                        className="banana-comparison-panel__thumbnail"
                        onClick={() => {
                          setTaskId(undefined);
                          setSelectedHistory(item);
                          setCompareId('');
                        }}
                      >
                        <img
                          src={item.images[0].imageUrl}
                          alt=""
                          loading="lazy"
                          className="aspect-square w-full rounded object-cover"
                        />
                        {item.options?.edit_round
                          ? roundLabel(Number(item.options.edit_round))
                          : launchCopy.original}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <p className="banana-generator__result-hint">
                {copy.flow_prompt_warning}
              </p>
              {resultOffer?.({ cost, ready })}
            </>
          ) : working ? (
            <div
              className="banana-generator__processing"
              data-queued={task.data?.status === 'pending' || undefined}
              role={task.data?.status === 'pending' ? undefined : 'status'}
            >
              {task.data?.status !== 'pending' && (
                <>
                  <div className="banana-generator__processing-icon">
                    <Loader2 size={28} className="animate-spin" aria-hidden />
                  </div>
                  <PreviewSubheading>{copy.preview_working}</PreviewSubheading>
                </>
              )}
              {task.data?.status !== 'pending' && (
                <p>{copy.preview_working_hint}</p>
              )}
              {task.data?.status === 'pending' && (
                <GenerationQueueProgress
                  queue={task.data.queue}
                  onAccelerate={
                    session?.user && task.data.queue?.source === 'local'
                      ? openQueuePurchase
                      : undefined
                  }
                  copy={{
                    queued: m['account_assets.status_pending'](),
                    waiting: m['banana.queue_wait_progress'](),
                    checking: m['banana.queue_checking'](),
                    benefit: m['banana.queue_benefit'](),
                    accelerate: m['banana.queue_accelerate'](),
                    users: (count) => m['banana.queue_ahead_users']({ count }),
                    tasks: (count) => m['banana.queue_ahead_tasks']({ count }),
                    startsIn: (seconds) =>
                      m['banana.queue_starts_in']({ seconds }),
                    submitting: m['banana.queue_submitting'](),
                  }}
                />
              )}
              <div className="banana-generator__request-details">
                <span>{modelName(model)}</span>
                <span>{ratio === 'auto' ? copy.auto_label : ratio}</span>
                <span>×{count}</span>
              </div>
            </div>
          ) : task.data?.status === 'canceled' ||
            selectedHistory?.status === 'canceled' ? (
            <div
              className="banana-generator__processing"
              role="status"
              data-generation-canceled
            >
              <ImagePlus size={28} aria-hidden />
              <PreviewSubheading>
                {m['banana.preview_canceled_title']()}
              </PreviewSubheading>
              <p>{m['banana.preview_canceled_body']()}</p>
              <button
                type="button"
                className="banana-generator__retry"
                onClick={() => {
                  setTaskId(undefined);
                  setSelectedHistory(undefined);
                  document.getElementById(`${fieldId}-prompt`)?.focus();
                }}
              >
                {m['banana.preview_canceled_retry']()}
              </button>
            </div>
          ) : task.data?.status === 'failed' ||
            selectedHistory?.status === 'failed' ? (
            <div className="banana-generator__processing" role="alert">
              <ImagePlus size={28} aria-hidden />
              <PreviewSubheading>{copy.preview_failed_title}</PreviewSubheading>
              <p>
                {localizeNotice(
                  task.data?.errorMessage ||
                    selectedHistory?.errorMessage ||
                    copy.preview_failed,
                  undefined,
                  'error'
                )}
              </p>
              {(task.data || selectedHistory)?.batchSettlement && (
                <p>
                  {batchSummary(
                    (task.data || selectedHistory)!.batchSettlement!
                  )}
                </p>
              )}
              <button
                type="button"
                className="banana-generator__retry"
                onClick={() => {
                  setTaskId(undefined);
                  setSelectedHistory(undefined);
                  (
                    document.getElementById(`${fieldId}-edit-change`) ||
                    document.getElementById(`${fieldId}-prompt`)
                  )?.focus();
                }}
              >
                {copy.reuse_prompt}
              </button>
            </div>
          ) : (
            <div
              className={
                homeWorkflows
                  ? 'banana-generator__showcase home-workflow-showcase'
                  : 'banana-generator__showcase'
              }
              data-expanded={homeExamplesOpen}
            >
              <div className="banana-generator__showcase-intro">
                <span className="banana-generator__eyebrow">
                  {copy.example_label}
                </span>
                <PreviewSubheading>{copy.starter_title}</PreviewSubheading>
                <p>{copy.preview_hint}</p>
              </div>
              {homeWorkflows ? (
                <HomeWorkflowExamples
                  config={homeWorkflows}
                  id={`${fieldId}-examples`}
                  expanded={homeExamplesOpen}
                  onSelect={loadHomeExample}
                  disabled={working || preflight.isPending}
                />
              ) : examples.length > 0 ? (
                <div
                  id={`${fieldId}-examples`}
                  className="banana-generator__example-grid"
                  role="group"
                  aria-label={copy.choose_example}
                  tabIndex={-1}
                >
                  {examples.slice(0, 4).map((example) => (
                    <button
                      type="button"
                      key={example.id}
                      className="banana-generator__example"
                      onClick={() => prepareBananaGenerator(example.selection)}
                    >
                      <img
                        src={example.image}
                        data-scenario-id={example.id}
                        srcSet={homepagePhotoSrcSet(example.image)}
                        sizes="(min-width: 1280px) 360px, (min-width: 768px) 40vw, 85vw"
                        alt={example.alt}
                        width={1280}
                        height={720}
                        loading="lazy"
                        decoding="async"
                      />
                      <span>
                        <strong>{example.title}</strong>
                        <ArrowUpRight size={16} aria-hidden />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="banana-generator__empty">
                  <ImagePlus size={28} aria-hidden />
                  <span>{copy.empty}</span>
                </div>
              )}
              {!homeWorkflows && (
                <p className="banana-generator__example-note">
                  {copy.example_note}
                </p>
              )}
            </div>
          )}
          {hydrated && session?.user && (
            <section className="banana-generator__recent">
              <div className="banana-generator__recent-heading">
                <h3>{copy.recent}</h3>
                <Link href="/settings/assets">{copy.view_history}</Link>
              </div>
              {history.isPending ? (
                <p role="status">{copy.checking}</p>
              ) : history.isError ? (
                <div role="alert">
                  <p>{copy.history_failed}</p>
                  <button type="button" onClick={() => void history.refetch()}>
                    {copy.retry}
                  </button>
                </div>
              ) : history.data?.items.length ? (
                <div className="banana-generator__recent-grid">
                  {history.data.items.slice(0, 8).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      disabled={working}
                      aria-pressed={selectedHistory?.id === item.id}
                      onClick={() => {
                        setSelectedHistory(item);
                        setTaskId(undefined);
                        form.setFieldValue('prompt', item.prompt);
                      }}
                      aria-label={item.prompt || copy.result}
                      title={item.prompt}
                    >
                      {item.status === 'success' &&
                      item.images[0]?.imageUrl?.startsWith('https://') ? (
                        <img
                          src={item.images[0].imageUrl}
                          alt={item.prompt}
                          loading="lazy"
                        />
                      ) : (
                        <span>
                          {['pending', 'processing'].includes(item.status)
                            ? copy.working
                            : copy.preview_failed_title}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p>{copy.no_history}</p>
              )}
              {selectedHistory && (
                <div className="banana-generator__history-detail">
                  <p>{selectedHistory.prompt}</p>
                  <small>
                    {selectedHistory.model} · {selectedHistory.costCredits}{' '}
                    {copy.credits}
                  </small>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = CREATIVE_MODELS.find(
                          (model) => model.id === selectedHistory.model
                        );
                        if (
                          chosen &&
                          modelOptions.some((model) => model.id === chosen.id)
                        )
                          setModelId(chosen.id);
                        form.setFieldValue('prompt', selectedHistory.prompt);
                        setMode('generate');
                        setTaskId(undefined);
                      }}
                    >
                      {copy.reuse_prompt}
                    </button>
                    <Link href="/settings/assets">{copy.manage_assets}</Link>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
      <ZoomableImageDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        imageUrl={result}
        alt={copy.result}
        title={copy.view_result}
      />
    </section>
  );
}
