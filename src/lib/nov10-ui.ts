export const SIGNUP_REQUEST_EVENT = 'seedream:auth-entry-request';

export function promptIsBusy() {
  const viewport = window.visualViewport;
  return Boolean(
    document.activeElement?.closest(
      '#tool-generator textarea, #tool-generator [contenteditable=true]'
    ) ||
    (viewport &&
      viewport.scale === 1 &&
      window.innerHeight - viewport.height > 140)
  );
}

export function focusHomepagePrompt(event: {
  preventDefault: () => void;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const generator = document.getElementById('tool-generator');
  if (!generator) return;
  event.preventDefault();
  const prompt = generator.querySelector<HTMLTextAreaElement>('textarea');
  prompt?.focus({ preventScroll: true });
  generator.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });
}
