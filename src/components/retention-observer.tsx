import { useEffect } from 'react';

import {
  RETENTION_AVAILABLE,
  RETENTION_KEYS,
  RETENTION_SUPPRESSED,
} from '@/lib/checkout-retention';

/** Observes existing dialogs; never changes their triggers, state or eligibility. */
export function RetentionObserver() {
  useEffect(() => {
    try {
      if (!sessionStorage.getItem(RETENTION_KEYS.session))
        sessionStorage.setItem(RETENTION_KEYS.session, String(Date.now()));
    } catch {
      return;
    }
    const dialogs =
      '[role="dialog"]:not([data-retention-dialog]), [role="alertdialog"]:not([data-retention-dialog])';
    const selector = `${dialogs}, .purchase-receipt`;
    let frame = 0;
    const inspect = () => {
      frame = 0;
      const modalShown = [
        ...document.querySelectorAll<HTMLElement>(dialogs),
      ].some(
        (e) =>
          !e.hasAttribute('data-closed') &&
          e.getAttribute('aria-hidden') !== 'true' &&
          e.getClientRects().length &&
          getComputedStyle(e).visibility !== 'hidden'
      );
      if (modalShown)
        try {
          sessionStorage.setItem(RETENTION_KEYS.dialog, '1');
        } catch {
          /* Fail closed in the consumer. */
        }
      if (
        modalShown ||
        [...document.querySelectorAll<HTMLElement>('.purchase-receipt')].some(
          (e) => e.getClientRects().length
        )
      )
        window.dispatchEvent(new Event(RETENTION_SUPPRESSED));
      else window.dispatchEvent(new Event(RETENTION_AVAILABLE));
    };
    const observer = new MutationObserver((records) => {
      if (frame) return;
      if (
        records.some((record) =>
          record.type === 'attributes'
            ? record.target instanceof Element &&
              !!record.target.closest(selector)
            : [...record.addedNodes, ...record.removedNodes].some(
                (node) =>
                  node instanceof Element &&
                  (node.matches(selector) || node.querySelector(selector))
              )
        )
      )
        frame = requestAnimationFrame(inspect);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-closed', 'data-open', 'hidden', 'aria-hidden'],
    });
    inspect();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
