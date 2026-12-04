export function queuePurchaseReturnPath(path: string, taskId: string) {
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(taskId)
  )
    return null;
  const url = new URL(path, 'https://queue-return.invalid');
  if (url.origin !== 'https://queue-return.invalid') return null;
  url.searchParams.delete('generation');
  url.searchParams.set('queue_task', taskId);
  return url.pathname + url.search + '#generator';
}

export function isQueuePurchaseReturn(search: string, taskId: string) {
  return (
    /^[a-zA-Z0-9_-]{1,128}$/.test(taskId) &&
    new URLSearchParams(search).get('queue_task') === taskId
  );
}
