/** Repeated requests at this exact server quote, not promised finished images. */
export function estimateQuotedRequests(credits: number, taskCredits: number) {
  if (
    !Number.isSafeInteger(credits) ||
    credits < 0 ||
    !Number.isSafeInteger(taskCredits) ||
    taskCredits <= 0
  )
    return null;
  return Math.floor(credits / taskCredits);
}
