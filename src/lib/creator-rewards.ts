import {
  prepareBananaGenerator,
  type BananaGeneratorSelection,
} from '@/lib/banana-generator-navigation';
import {
  normalizeGeneratorDraft,
  savePreviousGeneratorDraft,
} from '@/lib/generator-entry';

export const CREATOR_REWARDS_OPEN_EVENT = 'seedream:creator-rewards-open';
export const CREATOR_REWARDS_AUTO_EVENT =
  'seedream:creator-rewards-auto-request';

/** A count of quoted requests, never a promise of usable finished images. */
export function rewardRequestEstimate(amount: number, cost?: number) {
  return Number.isSafeInteger(amount) &&
    amount > 0 &&
    typeof cost === 'number' &&
    Number.isSafeInteger(cost) &&
    cost > 0
    ? Math.floor(amount / cost)
    : null;
}

/** Explicitly chosen scenarios replace the draft; no request is submitted. */
export function prepareRewardScenario(selection: BananaGeneratorSelection) {
  if (document.getElementById('tool-generator')) {
    prepareBananaGenerator(selection);
    const saved = JSON.parse(
      sessionStorage.getItem('nano-site:draft:v2') || 'null'
    );
    if (saved?.prompt !== selection.prompt)
      throw new Error('Scenario not applied');
    return;
  }
  const draft = normalizeGeneratorDraft(
    { ...selection, operation: selection.mode, outputCount: 1 },
    'seedream-5.5',
    true
  );
  if (!draft) throw new Error('Invalid scenario');
  savePreviousGeneratorDraft(sessionStorage);
  sessionStorage.setItem(
    'nano-site:draft:v2',
    JSON.stringify({ ...draft, pendingSelection: true })
  );
}
