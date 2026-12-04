import { useRef, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';

import '@/styles/retention-dialog.css';

export function RetentionDialog({
  open,
  title,
  kind,
  children,
  onDismiss,
}: {
  open: boolean;
  title: string;
  kind: 'offer';
  children: ReactNode;
  onDismiss: () => void;
}) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onDismiss();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="retention-dialog-backdrop" />
        <Dialog.Popup
          ref={popup}
          className="retention-dialog"
          data-retention-dialog={kind}
          initialFocus={() =>
            popup.current?.querySelector<HTMLButtonElement>(
              'button[aria-label]'
            ) ?? true
          }
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
