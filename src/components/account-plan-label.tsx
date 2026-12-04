import { CircleHelp, Gem, Sparkles } from 'lucide-react';

export type AccountPlanTone = 'free' | 'subscription' | 'unknown';

export function AccountPlanLabel({
  label,
  tone,
  featured = false,
}: {
  label: string;
  tone: AccountPlanTone;
  featured?: boolean;
}) {
  const Icon =
    tone === 'subscription' ? Gem : tone === 'free' ? Sparkles : CircleHelp;
  return (
    <span
      className="account-plan-label"
      data-plan-tone={tone}
      data-featured={featured || undefined}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
