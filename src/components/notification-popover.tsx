import { useRef, useState, type ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { ArrowRight, Bell, Pin, PinOff, X } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';

type Props = {
  unread: number;
  title: string;
  label: string;
  pinLabel: string;
  pinnedLabel: string;
  closeLabel: string;
  centerLabel: string;
  onPreview: () => void;
  children: ReactNode;
  toolbar?: ReactNode;
};

export function NotificationPopover(props: Props) {
  const [mode, setMode] = useState<'closed' | 'preview' | 'pinned'>('closed');
  const modeRef = useRef(mode);
  const pinnedClose = useRef(false);
  function change(next: typeof mode) {
    pinnedClose.current = modeRef.current === 'pinned';
    modeRef.current = next;
    setMode(next);
    if (next !== 'closed') props.onPreview();
  }
  return (
    <Popover.Root
      open={mode !== 'closed'}
      onOpenChange={(open, details) => {
        if (details.reason === 'trigger-press') {
          change(modeRef.current === 'pinned' ? 'closed' : 'pinned');
        } else if (
          details.reason === 'trigger-hover' &&
          modeRef.current === 'pinned'
        ) {
          details.cancel();
        } else {
          change(open ? 'preview' : 'closed');
        }
      }}
    >
      <Popover.Trigger
        openOnHover
        delay={200}
        closeDelay={300}
        className="notification-bell-trigger"
        aria-label={props.label}
        data-notification-bell
      >
        <Bell size={19} aria-hidden="true" />
        {props.unread > 0 && (
          <span className="notification-bell-badge" aria-hidden="true">
            {props.unread > 99 ? '99+' : props.unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="notification-preview-positioner"
        >
          <Popover.Popup
            className="notification-preview"
            data-notification-popover
            data-mode={mode}
            initialFocus={false}
            finalFocus={() => pinnedClose.current}
          >
            <header className="notification-preview-heading">
              <div className="notification-preview-heading-copy">
                <Popover.Title className="notification-preview-title">
                  {props.title}
                  {props.unread > 0 && <span>{props.unread}</span>}
                </Popover.Title>
              </div>
              <div className="notification-preview-actions">
                {props.toolbar}
                <button
                  type="button"
                  aria-label={
                    mode === 'pinned' ? props.pinnedLabel : props.pinLabel
                  }
                  aria-pressed={mode === 'pinned'}
                  title={mode === 'pinned' ? props.pinnedLabel : props.pinLabel}
                  onClick={() =>
                    change(mode === 'pinned' ? 'preview' : 'pinned')
                  }
                  data-notification-pin
                >
                  {mode === 'pinned' ? <PinOff size={17} /> : <Pin size={17} />}
                </button>
                <Popover.Close
                  aria-label={props.closeLabel}
                  title={props.closeLabel}
                >
                  <X size={18} />
                </Popover.Close>
              </div>
            </header>
            <div
              className="notification-preview-list"
              onClick={(event) => {
                if ((event.target as Element).closest('a')) {
                  change('closed');
                  pinnedClose.current = false;
                }
              }}
            >
              {props.children}
            </div>
            <Link
              href="/settings/notifications"
              className="notification-preview-footer"
              onClick={() => change('closed')}
            >
              {props.centerLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
