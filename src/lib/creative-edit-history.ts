import type { StudioProjectState } from '@/modules/creative-projects/service';
import { referenceSetSchema } from '@/lib/reference-sets';

export type { ReferenceSet } from '@/lib/reference-sets';

export type EditRound = {
  id: string;
  branchId: string;
  parentAssetId?: string;
  resultAssetId?: string;
  taskId: string;
  status: 'pending' | 'success' | 'failed' | 'reconciling';
  change: string;
  keep: string;
  prompt: string;
  modelId: string;
  referenceAssetIds: string[];
  quotedCredits: number;
  chargedCredits?: number;
  createdAt: string;
  completedAt?: string;
  errorCategory?: string;
};

export function composeEditPrompt(change: string, keep: string) {
  if (!change.trim()) throw new Error('Describe the change');
  return keep.trim()
    ? `${change.trim()}\nPreserve: ${keep.trim()}`
    : change.trim();
}

/** Pure selection/branching never submits a provider task or mutates credits. */
export function selectEditAsset(
  state: StudioProjectState,
  assetId: string,
  newBranch = false
): StudioProjectState {
  if (!state.assets.some((asset) => asset.id === assetId))
    throw new Error('Asset unavailable in this project');
  return {
    ...state,
    selectedAssetId: assetId,
    activeBranchId: newBranch
      ? crypto.randomUUID()
      : state.activeBranchId || 'main',
  };
}

export function validateEditMetadata(state: StudioProjectState) {
  const ids = new Set(state.assets.map((asset) => asset.id));
  if (ids.size !== state.assets.length)
    throw new Error('Duplicate project asset');
  for (const asset of state.assets) {
    if (
      asset.parentAssetId &&
      (!ids.has(asset.parentAssetId) || asset.parentAssetId === asset.id)
    )
      throw new Error('Invalid asset parent');
    const visited = new Set([asset.id]);
    let parent = asset.parentAssetId;
    while (parent) {
      if (visited.has(parent)) throw new Error('Cyclic asset history');
      visited.add(parent);
      parent = state.assets.find((item) => item.id === parent)?.parentAssetId;
    }
  }
  if (
    (state.editRounds?.length ?? 0) > 500 ||
    (state.referenceSets?.length ?? 0) > 50
  )
    throw new Error('Project metadata budget exceeded');
  for (const set of state.referenceSets || []) {
    referenceSetSchema.parse(set);
    if (
      set.items.length > 10 ||
      set.items.some((item) => !ids.has(item.assetId))
    )
      throw new Error('Invalid reference set');
  }
  for (const round of state.editRounds || []) {
    if (
      (round.parentAssetId && !ids.has(round.parentAssetId)) ||
      (round.resultAssetId && !ids.has(round.resultAssetId))
    )
      throw new Error('Invalid edit round asset');
    if (round.status === 'success' && !round.resultAssetId)
      throw new Error('Successful round requires a result');
  }
}
