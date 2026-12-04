import { useEffect, useState } from 'react';

import { DEFAULT_IMAGE_QUOTES, welcomeReward } from '@/config/product-facts';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { CreditUsageGuide } from '@/blocks/credit-usage-guide';

export function FreeExperience() {
  const config = usePublicConfig();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reward = mounted ? welcomeReward(config.data) : null;
  const cost = DEFAULT_IMAGE_QUOTES.credits;
  return (
    <>
      <aside className="border-border bg-muted/30 my-6 rounded-lg border p-4 text-sm leading-6">
        <p>{m['free.experience.defaults']()}</p>
        {getLocale() === 'es' && reward && (
          <p className="mt-2">
            Las nuevas cuentas que cumplen los requisitos reciben{' '}
            {reward.amount} créditos al completar el registro y la verificación.
            La recompensa se concede una sola vez; no se abona retroactivamente
            a cuentas antiguas.{' '}
            {reward.days > 0
              ? `Los créditos de cada recompensa caducan ${reward.days} días después de su concesión.`
              : 'Estos créditos no caducan.'}{' '}
            No se ofrece generación gratuita ilimitada.
          </p>
        )}
        {reward && cost > 0 && (
          <p className="mt-2">
            {m['free.experience.estimate']({
              amount: reward.amount,
              cost,
              count: Math.floor(reward.amount / cost),
              remaining: reward.amount % cost,
            })}
          </p>
        )}
        {reward && reward.days > 0 && (
          <p>{m['free.experience.expiry']({ days: reward.days })}</p>
        )}
        <p className="text-muted-foreground mt-2">
          {m['free.experience.conditions']()}
        </p>
      </aside>
      <CreditUsageGuide />
    </>
  );
}
