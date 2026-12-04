import {
  acquisitionChannels,
  type AcquisitionTouch,
  type AcquisitionView,
} from '@/lib/acquisition';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { SiteSelect } from '@/components/site-select';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export function acquisitionChannelLabel(channel: string) {
  const labels = {
    paid: m['acquisition.paid'](),
    search: m['acquisition.search'](),
    social: m['acquisition.social'](),
    ai: m['acquisition.ai'](),
    email: m['acquisition.email'](),
    referral: m['acquisition.referral'](),
    campaign: m['acquisition.campaign_channel'](),
    direct_unknown: m['acquisition.direct_unknown'](),
  };
  return (
    labels[channel as keyof typeof labels] || m['acquisition.unrecorded']()
  );
}
export function AcquisitionSummary({
  value,
  onOpen,
}: {
  value: AcquisitionView | null;
  onOpen: () => void;
}) {
  if (!value)
    return (
      <span className="text-muted-foreground text-xs">
        {m['acquisition.unrecorded']()}
      </span>
    );
  return (
    <button
      type="button"
      className="min-h-10 max-w-48 space-y-1 text-left text-xs hover:underline"
      onClick={onOpen}
      aria-label={m['acquisition.details']()}
    >
      <span className="block font-medium">
        {value.last.channel === 'direct_unknown'
          ? acquisitionChannelLabel(value.last.channel)
          : value.last.source +
            ' · ' +
            acquisitionChannelLabel(value.last.channel)}
      </span>
      {value.last.campaign && (
        <span className="text-muted-foreground block truncate">
          {value.last.campaign}
        </span>
      )}
      <span className="text-muted-foreground block truncate">
        {value.first.path}
      </span>
    </button>
  );
}
export type AcquisitionFilterValues = {
  channel: string;
  source: string;
  campaign: string;
};
export const emptyAcquisitionFilters: AcquisitionFilterValues = {
  channel: '',
  source: '',
  campaign: '',
};
export function AcquisitionFilters({
  value,
  onChange,
}: {
  value: AcquisitionFilterValues;
  onChange: (value: AcquisitionFilterValues) => void;
}) {
  return (
    <div className="mb-5 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]">
      <div className="space-y-1.5">
        <label htmlFor="acquisition-channel" className="text-xs font-medium">
          {m['acquisition.channel']()}
        </label>
        <SiteSelect
          id="acquisition-channel"
          value={value.channel}
          onChange={(e) => onChange({ ...value, channel: e.target.value })}
        >
          <option value="">{m['acquisition.all']()}</option>
          {acquisitionChannels.map((channel) => (
            <option key={channel} value={channel}>
              {acquisitionChannelLabel(channel)}
            </option>
          ))}
          <option value="unrecorded">{m['acquisition.unrecorded']()}</option>
        </SiteSelect>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="acquisition-source" className="text-xs font-medium">
          {m['acquisition.source']()}
        </label>
        <Input
          id="acquisition-source"
          value={value.source}
          maxLength={100}
          placeholder="google / x / chatgpt"
          onChange={(e) => onChange({ ...value, source: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="acquisition-campaign" className="text-xs font-medium">
          {m['acquisition.campaign']()}
        </label>
        <Input
          id="acquisition-campaign"
          value={value.campaign}
          maxLength={80}
          placeholder={m['acquisition.exact_campaign']()}
          onChange={(e) => onChange({ ...value, campaign: e.target.value })}
        />
      </div>
      <Button
        variant="outline"
        onClick={() => onChange(emptyAcquisitionFilters)}
      >
        {m['acquisition.clear']()}
      </Button>
    </div>
  );
}
function TouchDetails({
  title,
  touch,
}: {
  title: string;
  touch: AcquisitionTouch;
}) {
  const fields = [
    [
      m['acquisition.source'](),
      touch.source === 'direct_unknown'
        ? m['acquisition.direct_unknown']()
        : touch.source,
    ],
    [m['acquisition.channel'](), acquisitionChannelLabel(touch.channel)],
    [m['acquisition.landing'](), touch.path],
    [m['acquisition.referrer_host'](), touch.referrerHost || '—'],
    [
      m['acquisition.time'](),
      new Intl.DateTimeFormat(getLocale(), {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(touch.at)),
    ],
    [
      m['acquisition.evidence'](),
      touch.evidence === 'utm'
        ? m['acquisition.tagged']()
        : touch.evidence === 'referrer'
          ? m['acquisition.inferred']()
          : m['acquisition.unavailable'](),
    ],
    ['utm_medium', touch.medium || '—'],
    ['utm_campaign', touch.campaign || '—'],
    ['utm_content', touch.content || '—'],
    ['utm_term', touch.term || '—'],
  ];
  return (
    <section className="min-w-0 space-y-3 rounded-xl border p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-3 gap-y-2 text-xs">
        {fields.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground break-words">{label}</dt>
            <dd className="min-w-0 break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function AcquisitionDetails({
  selected,
  onClose,
}: {
  selected: { email: string; value: AcquisitionView } | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!selected}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[85dvh] grid-cols-1 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{m['acquisition.details']()}</DialogTitle>
          <DialogDescription className="break-all">
            {selected?.email}
          </DialogDescription>
        </DialogHeader>
        {selected && (
          <>
            <p className="text-muted-foreground text-xs leading-5">
              {m['acquisition.explanation']()}
            </p>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <TouchDetails
                title={m['acquisition.first']()}
                touch={selected.value.first}
              />
              <TouchDetails
                title={m['acquisition.last']()}
                touch={selected.value.last}
              />
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-xs">
              <dt>{m['acquisition.signup_path']()}</dt>
              <dd className="break-all">{selected.value.signupPath || '—'}</dd>
              <dt>{m['acquisition.signup_method']()}</dt>
              <dd>
                {selected.value.signupMethod === 'unknown'
                  ? m['acquisition.unavailable']()
                  : selected.value.signupMethod === 'email'
                    ? m['acquisition.email_method']()
                    : selected.value.signupMethod}
              </dd>
            </dl>
            {selected.value.status !== 'recorded' && (
              <p className="text-muted-foreground text-xs">
                {selected.value.status === 'reused_cookie'
                  ? m['acquisition.reused']()
                  : m['acquisition.unavailable']()}
              </p>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
