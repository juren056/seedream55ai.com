import { envConfigs } from '@/config';
import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import {
  CREATIVE_MODELS,
  getCreativeOutputLimit,
} from '@/config/creative-studio';
import {
  launchImageRoot,
  launchRecipes,
  type LaunchRecipe,
} from '@/config/seedream-launch';
import {
  launchPromptGroups,
  launchPromptModels,
  type LaunchPromptGroup,
} from '@/config/seedream-launch-prompts';
import {
  normalizeSeedream55Size,
  SEEDREAM55_RESOLUTIONS,
} from '@/config/seedream55-size';
import textEditingCases from '@/config/text-editing-cases.json';
import { VERIFIED_OUTPUTS } from '@/config/verified-examples';
import promptCollections from '@/content/prompt-collections.json';
import { STUDIO_PROMPTS } from '@/content/studio-prompts';

export const GENERATOR_DRAFT_KEY = 'nano-site:draft:v2';
export const PREVIOUS_GENERATOR_DRAFT_KEY = 'nano-site:draft:previous';
export type GeneratorDraft = {
  prompt: string;
  model: string;
  operation: 'generate' | 'edit';
  aspectRatio: string;
  resolution?: string;
  outputCount: number;
  imageUrls: string[];
};
export type GeneratorDraftSelection = {
  prompt?: string;
  model?: string;
  mode?: 'generate' | 'edit';
  aspectRatio?: string;
  resolution?: string;
  outputCount?: number;
  imageUrls?: string[];
};
export function normalizeGeneratorDraft(
  raw: unknown,
  fallback = 'nano-banana-2.1',
  allModels = false
): GeneratorDraft | null {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('prompt' in raw) ||
    typeof raw.prompt !== 'string'
  )
    return null;
  const data = raw as Record<string, unknown>;
  const available = CREATIVE_MODELS.filter(
    (m) =>
      m.id.startsWith('seedream-') ||
      (m.productionEnabled &&
        (allModels ||
          m.id.startsWith('nano-banana') ||
          m.id === 'seedream-5-pro' ||
          m.id === 'flux-2-pro'))
  );
  const model =
    available.find(
      (m) =>
        m.id === data.model ||
        Object.values(m.endpoints).includes(data.model as string)
    ) || available.find((m) => m.id === fallback)!;
  if (!model) return null;
  const requestedOperation =
    data.operation === 'edit' || data.mode === 'edit' ? 'edit' : 'generate';
  const operation =
    model.operations.length && !model.operations.includes(requestedOperation)
      ? 'generate'
      : requestedOperation;
  const requestedRatio = data.aspectRatio ?? data.ratio;
  const nativeSize =
    model.id === 'seedream-5.5'
      ? normalizeSeedream55Size(
          typeof requestedRatio === 'string' &&
            model.sizes.includes(requestedRatio)
            ? requestedRatio
            : 'auto',
          typeof data.resolution === 'string' &&
            (SEEDREAM55_RESOLUTIONS as readonly string[]).includes(
              data.resolution
            )
            ? data.resolution
            : undefined
        )
      : undefined;
  const presetRatio =
    typeof requestedRatio === 'string'
      ? (
          {
            '1:1': 'square_hd',
            '16:9': 'landscape_16_9',
            '9:16': 'portrait_16_9',
            '4:3': 'landscape_4_3',
            '3:4': 'portrait_4_3',
          } as Record<string, string>
        )[requestedRatio]
      : undefined;
  return {
    prompt: (data.prompt as string).slice(0, model.maxPromptLength),
    model: model.id,
    operation,
    aspectRatio:
      nativeSize?.aspectRatio ??
      (typeof requestedRatio === 'string' &&
      model.sizes.includes(requestedRatio)
        ? requestedRatio
        : presetRatio && model.sizes.includes(presetRatio)
          ? presetRatio
          : model.sizes[0]),
    resolution:
      nativeSize?.resolution ??
      (typeof data.resolution === 'string' &&
      model.resolutions?.includes(data.resolution)
        ? data.resolution
        : model.resolutions?.[0]),
    outputCount:
      typeof data.outputCount === 'number' &&
      Number.isInteger(data.outputCount) &&
      data.outputCount >= 1 &&
      data.outputCount <= getCreativeOutputLimit(model.id)
        ? data.outputCount
        : 1,
    imageUrls:
      operation === 'edit' && Array.isArray(data.imageUrls)
        ? data.imageUrls
            .filter(
              (url): url is string =>
                typeof url === 'string' && /^https:\/\//.test(url)
            )
            .slice(0, model.maxReferences)
        : [],
  };
}

/** New Seedream Prompt applications use the current workbench; saved drafts,
 * task resumption and asset reuse keep their original model. */
export function normalizePromptGeneratorDraft(
  raw: unknown,
  fallback: string = TARGET_IMAGE_MODEL_ID,
  allModels = false
): GeneratorDraft | null {
  const draft = normalizeGeneratorDraft(raw, fallback, allModels);
  if (
    !draft ||
    draft.model === TARGET_IMAGE_MODEL_ID ||
    !draft.model.startsWith('seedream-')
  )
    return draft;
  return normalizeGeneratorDraft(
    { ...(raw as Record<string, unknown>), model: TARGET_IMAGE_MODEL_ID },
    TARGET_IMAGE_MODEL_ID,
    allModels
  );
}

/** Build one complete draft before applying a UI selection. */
export function generatorDraftFromSelection(
  current: GeneratorDraft,
  selection: GeneratorDraftSelection,
  fallback: string,
  allModels = false
) {
  const replacesPrompt = typeof selection.prompt === 'string';
  return (
    replacesPrompt ? normalizePromptGeneratorDraft : normalizeGeneratorDraft
  )(
    {
      prompt: replacesPrompt ? selection.prompt : current.prompt,
      model: selection.model || current.model,
      operation: selection.mode || current.operation,
      aspectRatio: selection.aspectRatio || current.aspectRatio,
      resolution: replacesPrompt
        ? selection.resolution
        : selection.resolution || current.resolution,
      outputCount: replacesPrompt
        ? selection.outputCount || 1
        : selection.outputCount || current.outputCount,
      imageUrls: replacesPrompt
        ? selection.imageUrls || []
        : selection.imageUrls || current.imageUrls,
    },
    selection.model || fallback,
    allModels
  );
}
export function publicRecipeDraft(id: string): GeneratorDraft | null {
  const launchKey = id.startsWith('launch-') ? id.slice(7) : '';
  const promptMatch =
    /^(transparent-assets|multi-round-editing|small-text)-(\d{1,2})$/.exec(
      launchKey
    );
  const promptGroup = promptMatch?.[1] as LaunchPromptGroup | undefined;
  const groupPrompt = promptGroup
    ? launchPromptGroups[promptGroup][Number(promptMatch?.[2]) - 1]
    : undefined;
  if (promptGroup && !groupPrompt) return null;
  if (promptGroup || Object.hasOwn(launchRecipes, launchKey)) {
    const recipe =
      launchRecipes[
        promptGroup
          ? launchPromptModels[promptGroup]
          : (launchKey as LaunchRecipe)
      ];
    const reference = 'reference' in recipe ? recipe.reference : undefined;
    return normalizePromptGeneratorDraft({
      prompt: groupPrompt ?? recipe.prompt,
      model: TARGET_IMAGE_MODEL_ID,
      operation: reference ? 'edit' : 'generate',
      aspectRatio: launchKey === 'listing' ? 'square_hd' : 'landscape_4_3',
      outputCount: 1,
      imageUrls: reference
        ? [new URL(`${launchImageRoot}/${reference}`, envConfigs.app_url).href]
        : [],
    });
  }
  const collectionCase = Object.values(promptCollections)
    .flatMap((collection) => collection.cases)
    .find((item) => item.id === id);
  if (collectionCase)
    return normalizePromptGeneratorDraft({
      prompt: collectionCase.prompt,
      model: TARGET_IMAGE_MODEL_ID,
      operation: collectionCase.mode,
      aspectRatio: collectionCase.ratio,
      outputCount: 1,
      imageUrls: collectionCase.reference
        ? [new URL(collectionCase.reference, envConfigs.app_url).href]
        : [],
    });

  const textCase = textEditingCases.find(
    (item) => `text-edit-${item.id}` === id
  );
  if (textCase)
    return normalizePromptGeneratorDraft({
      prompt: textCase.prompt,
      model: 'seedream-5-pro',
      operation: 'edit',
      aspectRatio: 'auto_1K',
      outputCount: 1,
      // Reproduce the exact uploaded input, not its lossy display preview.
      imageUrls: [
        new URL(textCase.input.replace('.webp', '.png'), envConfigs.app_url)
          .href,
      ],
    });
  const recipe = STUDIO_PROMPTS.find((item) => item.slug === id);
  if (!recipe) {
    const output = VERIFIED_OUTPUTS.find(
      (item) =>
        ['NB-05', 'NB-06', 'NB-07', 'NB-08', 'NB-16', 'NB-17'].includes(
          item.caseId
        ) && item.caseId === id
    );
    return output
      ? normalizePromptGeneratorDraft({
          prompt: output.prompt,
          model: 'nano-banana-2.1',
          operation: output.operation,
          aspectRatio: output.options.aspect_ratio,
          resolution: output.options.resolution,
          outputCount: 1,
          imageUrls: output.inputs,
        })
      : null;
  }
  return recipe
    ? normalizePromptGeneratorDraft({
        ...recipe,
        model: TARGET_IMAGE_MODEL_ID,
        operation: 'generate',
        aspectRatio: recipe.ratio,
        outputCount: 1,
      })
    : null;
}
export function publicRecipeHref(id: string) {
  return `/?recipe=${encodeURIComponent(id)}#tool-generator`;
}
export function savePreviousGeneratorDraft(
  storage: Pick<Storage, 'getItem' | 'setItem'>
) {
  const draft = storage.getItem(GENERATOR_DRAFT_KEY);
  if (draft && normalizeGeneratorDraft(JSON.parse(draft))?.prompt.trim())
    storage.setItem(PREVIOUS_GENERATOR_DRAFT_KEY, draft);
}
/** Explicit navigation wins as a complete selection, never mixed with stale draft settings. */
export function resolveGeneratorEntry(
  params: URLSearchParams,
  saved: unknown,
  handoff: unknown,
  initialModel: string,
  allModels = false
) {
  const recipeId = params.get('recipe');
  if (recipeId)
    return {
      explicit: true,
      draft: publicRecipeDraft(recipeId),
      missing: !publicRecipeDraft(recipeId),
      source: 'public-recipe',
    };
  if (params.has('prompt'))
    return {
      explicit: true,
      missing: false,
      source: 'query',
      draft: normalizePromptGeneratorDraft(
        {
          prompt: params.get('prompt'),
          model: params.get('model') || initialModel,
          operation: params.get('mode'),
          aspectRatio: params.get('ratio'),
          resolution: params.get('resolution'),
          outputCount: Number(params.get('outputCount') || 1),
        },
        initialModel,
        allModels
      ),
    };
  if (['recipe', 'asset'].includes(params.get('resume') || '')) {
    const draft =
      params.get('resume') === 'recipe'
        ? normalizePromptGeneratorDraft(handoff, initialModel, allModels)
        : normalizeGeneratorDraft(handoff, initialModel, allModels);
    return {
      explicit: true,
      draft,
      missing: !draft,
      source: 'account-handoff',
    };
  }
  return {
    explicit: Boolean(
      saved &&
      typeof saved === 'object' &&
      'pendingSelection' in saved &&
      saved.pendingSelection === true
    ),
    missing: false,
    source:
      saved &&
      typeof saved === 'object' &&
      'pendingSelection' in saved &&
      saved.pendingSelection === true
        ? 'saved-selection'
        : 'saved-draft',
    draft: normalizeGeneratorDraft(saved, initialModel, allModels),
  };
}

/** A delayed accepted request must not overwrite a newer selection in another view. */
export function markGeneratorDraftAccepted(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  submitted: GeneratorDraft
): boolean {
  try {
    const raw = storage.getItem(GENERATOR_DRAFT_KEY);
    if (!raw) return false;
    const saved: unknown = JSON.parse(raw);
    const current = normalizeGeneratorDraft(saved, submitted.model, true);
    const expected = normalizeGeneratorDraft(submitted, submitted.model, true);
    if (
      !current ||
      !expected ||
      JSON.stringify(current) !== JSON.stringify(expected)
    )
      return false;
    storage.setItem(
      GENERATOR_DRAFT_KEY,
      JSON.stringify({
        ...(saved as Record<string, unknown>),
        pendingSelection: false,
      })
    );
    return true;
  } catch {
    return false;
  }
}
