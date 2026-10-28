/** A mounted editor can persist local input before an OAuth hard redirect. */
let saveDraft: (() => Promise<void>) | undefined;

export function registerAuthDraftSaver(saver: () => Promise<void>) {
  saveDraft = saver;
  return () => {
    if (saveDraft === saver) saveDraft = undefined;
  };
}

export async function saveAuthDraftBeforeRedirect() {
  await saveDraft?.();
}
