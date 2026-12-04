/** Display-only cleanup: preserve the original notification and audit record. */
export function notificationTitle(value: string) {
  let title = value.trim();
  if (title.startsWith('**') && title.endsWith('**') && title.length > 4)
    title = title.slice(2, -2).trim();
  return title.replace(/^(?:subject|主题|件名)\s*[:：]\s*/i, '') || value;
}
