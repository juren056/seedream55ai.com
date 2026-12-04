import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { usePathname } from '@/core/i18n/navigation';
import { apiGet } from '@/lib/api-client';
import type { PurchaseActivity } from '@/lib/purchase-activity';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { PurchaseActivityToast } from '@/components/purchase-activity-toast';

const storageKey = 'purchase-activity-v1';
type Visit = { seen: string[]; dismissed: boolean };
function readVisit(): Visit {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
    return {
      seen: Array.isArray(value.seen)
        ? value.seen.filter((x: unknown) => typeof x === 'string').slice(0, 3)
        : [],
      dismissed: value.dismissed === true,
    };
  } catch {
    return { seen: [], dismissed: false };
  }
}
function writeVisit(value: Visit) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* private browsing */
  }
}
function visible(element: Element) {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return (
    box.width > 0 &&
    box.height > 0 &&
    box.bottom > 0 &&
    box.top < innerHeight &&
    style.visibility !== 'hidden' &&
    style.display !== 'none'
  );
}
function obstructed() {
  if (
    Array.from(
      document.querySelectorAll(
        '[role="dialog"], [aria-modal="true"], dialog[open], [data-slot="alert-dialog-content"]'
      )
    ).some(visible)
  )
    return true;
  if (innerWidth <= 600) {
    if (
      Array.from(
        document.querySelectorAll(
          '.nov-sticky-create, .banana-mobile-sticky, [data-purchase-activity-blocker]'
        )
      ).some(visible)
    )
      return true;
    // Do not cover visible primary purchase/generate controls near the bottom edge.
    return Array.from(
      document.querySelectorAll('button[type="submit"], main a, main button')
    ).some((e) => {
      const r = e.getBoundingClientRect();
      return (
        visible(e) &&
        r.bottom > innerHeight - 88 &&
        r.top < innerHeight &&
        r.left < Math.min(innerWidth, 460) &&
        r.right > 12
      );
    });
  }
  return false;
}
export function PurchaseActivityNotice() {
  const pathname = usePathname().replace(/^\/(zh|ja)(?=\/|$)/, '') || '/';
  const allowed = pathname === '/' || pathname === '/pricing';
  const [ready, setReady] = useState(false);
  const [item, setItem] = useState<PurchaseActivity | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const visit = useRef<Visit>({ seen: [], dismissed: false });
  const active = useRef<PurchaseActivity | null>(null);
  const pause = useRef(false);
  const idleMs = useRef(0);
  const visibleMs = useRef(0);
  const data = useRef<PurchaseActivity[]>([]);
  useEffect(() => {
    visit.current = readVisit();
    setReady(true);
  }, []);
  const query = useQuery({
    queryKey: ['purchase-activity'],
    queryFn: () => apiGet<PurchaseActivity[]>('/api/purchase-activity'),
    enabled:
      ready &&
      allowed &&
      !visit.current.dismissed &&
      visit.current.seen.length < 3,
    staleTime: 60000,
    refetchInterval: 60000,
    retry: false,
  });
  data.current = query.data || [];
  pause.current = paused;
  useEffect(() => {
    active.current = null;
    setItem(null);
    setPaused(false);
    idleMs.current = 0;
    if (!allowed || !ready) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(now - last, 1000);
      last = now;
      const hidden = document.hidden || obstructed();
      setBlocked(hidden);
      if (hidden) {
        pause.current = false;
        setPaused(false);
      }
      if (
        visit.current.dismissed ||
        hidden ||
        pause.current ||
        document.activeElement?.closest('.purchase-receipt')
      )
        return;
      if (active.current) {
        visibleMs.current += delta;
        if (visibleMs.current >= 7000) {
          active.current = null;
          setItem(null);
          idleMs.current = 0;
        }
        return;
      }
      if (visit.current.seen.length >= 3) return;
      idleMs.current += delta;
      if (idleMs.current < (visit.current.seen.length ? 45000 : 12000)) return;
      const next = data.current.find(
        (x) =>
          !visit.current.seen.includes(x.key) &&
          Date.now() - Date.parse(x.paidAt) < 86400000 &&
          Date.parse(x.paidAt) <= Date.now()
      );
      if (!next) return;
      visit.current.seen.push(next.key);
      writeVisit(visit.current);
      active.current = next;
      visibleMs.current = 0;
      setItem(next);
    }, 500);
    return () => clearInterval(timer);
  }, [allowed, ready, pathname]);
  if (!allowed || !item || blocked || visit.current.dismissed) return null;
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(item.paidAt)) / 60000)
  );
  const relative = new Intl.RelativeTimeFormat(getLocale(), {
    numeric: 'auto',
    style: 'narrow',
  });
  const localizedTime = relative.format(
    -Math.max(0, minutes < 60 ? minutes : Math.floor(minutes / 60)),
    minutes < 60 ? 'minute' : 'hour'
  );
  const time =
    getLocale() === 'en'
      ? minutes < 1
        ? 'now'
        : minutes < 60
          ? `${minutes}m`
          : `${Math.floor(minutes / 60)}h`
      : localizedTime;
  const period =
    item.period === 'month'
      ? m['purchase_activity.month']()
      : item.period === 'year'
        ? m['purchase_activity.year']()
        : m['purchase_activity.pack']();
  return (
    <PurchaseActivityToast
      item={item}
      verb={m['purchase_activity.purchased']()}
      period={period}
      time={time}
      closeLabel={m['purchase_activity.close']()}
      paused={paused}
      onPause={setPaused}
      onClose={() => {
        visit.current.dismissed = true;
        writeVisit(visit.current);
        active.current = null;
        setItem(null);
      }}
    />
  );
}
