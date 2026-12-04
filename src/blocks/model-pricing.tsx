import {
  getCreativeUnitCredits,
  SELECTABLE_CREATIVE_MODELS,
} from '@/config/creative-studio';
import { pricingCatalog } from '@/config/pricing';
import { m } from '@/paraglide/messages.js';
import { CurrencyNotice, ReferencePrice } from '@/blocks/price-reference';

export function ModelPricing() {
  const pack = pricingCatalog.credits_boost;
  const cost =
    getCreativeUnitCredits(
      SELECTABLE_CREATIVE_MODELS.find(
        (model) => model.id === 'seedream-5-pro'
      )!,
      'generate'
    ) ?? 12;
  return (
    <section
      className="mx-auto max-w-6xl px-4 pb-16"
      aria-labelledby="model-pricing-title"
    >
      <h2 id="model-pricing-title" className="text-2xl font-semibold">
        {m['pricing.models.title']()}
      </h2>
      <p className="text-muted-foreground mt-3 max-w-3xl text-sm leading-relaxed">
        {m['pricing.models.intro']()}
      </p>
      <div className="border-border mt-6 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[38rem] text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-4">{m['pricing.models.model']()}</th>
              <th className="p-4">{m['pricing.models.start']()}</th>
              <th className="p-4">{m['pricing.models.rule']()}</th>
            </tr>
          </thead>
          <tbody>
            {SELECTABLE_CREATIVE_MODELS.map((model) => (
              <tr key={model.id} className="border-border border-t">
                <th scope="row" className="p-4 font-medium">
                  {model.label}
                </th>
                <td className="p-4 tabular-nums">
                  {m['pricing.models.from']({
                    credits: getCreativeUnitCredits(model, 'generate') ?? 0,
                  })}
                </td>
                <td className="text-muted-foreground p-4 leading-relaxed">
                  {['seedream-5.5', 'seedream-5-pro'].includes(model.id)
                    ? m['pricing.models.seedream_pro']()
                    : model.id === 'nano-banana-2.1'
                      ? m['pricing.models.nano21']()
                      : model.id === 'nano-banana-2-lite'
                        ? m['pricing.models.nano_lite']()
                        : model.id.startsWith('gpt-image-2.5-')
                          ? m['pricing.models.gpt']()
                          : model.id === 'flux-2-pro'
                            ? m['pricing.models.flux']()
                            : m['pricing.models.fixed']()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground mt-4 max-w-3xl text-xs leading-relaxed">
        {m['pricing.models.terms']()}
      </p>
      <p
        className="text-muted-foreground mt-4 max-w-3xl text-sm leading-7"
        data-content-update="credit-cost-example"
      >
        {m['seo.price.example']({
          price: (pack.priceInCents / 100).toFixed(2),
          credits: pack.credits,
          unit: (pack.priceInCents / 100 / pack.credits).toFixed(4),
          cost,
          estimate: ((pack.priceInCents / 100 / pack.credits) * cost).toFixed(
            2
          ),
        })}
      </p>
      <ReferencePrice cents={pack.priceInCents} compact />
      <CurrencyNotice />
    </section>
  );
}
