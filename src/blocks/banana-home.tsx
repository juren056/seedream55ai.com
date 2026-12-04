import { useEffect, useRef } from 'react';

import {
  CAPABILITY_EXAMPLES,
  capabilityExampleSelection,
} from '@/config/capability-examples';
import { CREATIVE_MODELS } from '@/config/creative-studio';
import {
  HOMEPAGE_PREVIEW_EXAMPLES,
  HOMEPAGE_USECASE_EXAMPLES,
  homepageExampleSelection,
  homepageImage,
} from '@/config/homepage-examples';
import { SEEDREAM_FAMILY } from '@/config/seedream-family';
import { trackFunnelEvent } from '@/lib/analytics-events';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { BananaFeatures } from '@/blocks/banana-features';
import { bananaText } from '@/blocks/banana-messages';
import {
  CreatorResultOffer,
  CreatorRewardEstimate,
} from '@/blocks/creator-rewards';
import { CreationNudge } from '@/blocks/credit-pack-offer';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { HomeGenerator } from '@/blocks/home-generator';
import { PaymentTrust } from '@/blocks/payment-trust';
import { Pricing } from '@/blocks/pricing';
import { LaunchDemo } from '@/blocks/seedream-launch';
import { SeoEditorial } from '@/blocks/seo-editorial';
import { VerifiedExamples } from '@/blocks/verified-examples';
import type { NanoPageCopy } from '@/components/banana-article';
import { type NanoRecipe } from '@/components/banana-generator';

import '@/styles/uiux-refinement.css';

import {
  BananaCapabilities,
  BananaClosing,
  BananaFaq,
  BananaHero,
  BananaIntro,
  BananaModelComparison,
  BananaSteps,
  BananaUseCases,
  SectionHeading,
} from '@/components/banana-home-content';

export const BANANA_GENERATOR_KEYS = [
  'prefill_failed',
  'reference_save_failed',
  'upload_retry',
  'choose_example',
  'purchase_request_estimate',
  'purchase_estimate_note',
  'active_preserved',
  'previous_saved',
  'restore_previous',
  'free_saved',
  'free_start',
  'result_details',
  'result_endpoint',
  'result_submitted',
  'result_dimensions',
  'more_ratios',
  'fewer_ratios',
  'resolution_hint',
  'resolution_fixed',
  'size_hd',
  'size_standard',
  'size_preset',
  'size_auto_hint',
  'size_preset_hint',

  'starter_title',
  'preview_hint',
  'example_label',
  'example_note',
  'use_example',
  'preview_working',
  'preview_working_hint',
  'preview_failed',
  'preview_failed_title',
  'view_result',
  'download_image',
  'operation',
  'generate_mode',
  'edit_mode',
  'studio_title',
  'studio_description',
  'studio_link',
  'model_seedream_55_summary',
  'model_seedream_pro_summary',
  'model_seedream_flash_summary',
  'model_seedream_lite_summary',
  'model_seedream_45_summary',
  'model_seedream_4_summary',
  'model_seedream_3_summary',
  'model_flux_summary',
  'model_image_summary',
  'model_21_summary',
  'model_2_summary',
  'model_pro_summary',
  'model_lite_summary',
  'search_models',
  'no_models',
  'resolution',
  'provider_default',
  'output_count',
  'new_label',
  'auto_label',
  'prompt_first',
  'upload_first',
  'need_credits',
  'purchase_title',
  'purchase_description',
  'purchase_required',
  'purchase_balance',
  'purchase_shortfall',
  'purchase_choose_pack',
  'purchase_recommended',
  'purchase_validity',
  'purchase_pay',
  'purchase_compare_monthly',
  'purchase_preflight',
  'purchase_final_step',
  'purchase_storage_failed',
  'prompt_tools',
  'batch_results',
  'cost_label',
  'balance_label',
  'after_label',
  'outputs_hint',
  'preview_heading',
  'empty',
  'prompt_required',
  'prompt',
  'run',
  'signin',
  'recent',
  'view_history',
  'history_failed',
  'no_history',
  'reuse_prompt',
  'manage_assets',
] as const;

export function BananaHome({
  page,
  copy,
  recipes,
}: {
  page: NanoPageCopy;
  copy: Record<string, string>;
  recipes: NanoRecipe[];
}) {
  const locale = getLocale();
  const reportedLanding = useRef(false);
  useEffect(() => {
    if (reportedLanding.current) return;
    reportedLanding.current = true;
    let source = 'direct';
    if (document.referrer) {
      try {
        const hostname = new URL(document.referrer).hostname;
        source =
          hostname === window.location.hostname ? 'internal' : 'referral';
      } catch {
        source = 'unknown';
      }
    }
    trackFunnelEvent('landing_view', { page_type: 'homepage', locale, source });
  }, [locale]);
  const text = (key: string) => bananaText(key, locale);
  const capabilityAlts = [
    m['banana.capabilities.0.alt'](),
    m['banana.capabilities.1.alt'](),
    m['banana.capabilities.2.alt'](),
    m['banana.capabilities.3.alt'](),
  ];
  const previewAlts = [
    m['banana.preview.0.alt'](),
    m['banana.preview.1.alt'](),
    m['banana.preview.2.alt'](),
    m['banana.preview.3.alt'](),
  ];
  const previewTitles = [
    text('example_product'),
    text('example_character'),
    text('example_text'),
    text('example_social'),
  ];
  const capabilityCtas = [
    m['banana.capabilities.0.cta'](),
    m['banana.capabilities.1.cta'](),
    m['banana.capabilities.2.cta'](),
    m['banana.capabilities.3.cta'](),
  ];
  const caseCtas = [
    m['banana.cases.0.cta'](),
    m['banana.cases.1.cta'](),
    m['banana.cases.2.cta'](),
    m['banana.cases.3.cta'](),
  ];
  const cards = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, index) => ({
      title: text(`${prefix}.${index}.title`),
      body: text(`${prefix}.${index}.body`),
    }));
  const models = SEEDREAM_FAMILY.map((family, index) => {
    const model = CREATIVE_MODELS.find((model) => model.id === family.id);
    return {
      id: family.id,
      name: family.name,
      title: text(`models.${index}.title`),
      body: text(`models.${index}.body`),
      references: model?.productionEnabled
        ? String(model.maxReferences)
        : text('models.settings'),
      outputSize: model?.productionEnabled
        ? model.resolutions?.join(' / ') || text('provider_default')
        : text('models.settings'),
      available: model?.productionEnabled ?? false,
      credits:
        model?.productionEnabled && model.credits.generate
          ? String(model.credits.generate)
          : text('models.quote'),
      href: '/blog/seedream-model-guide',
    };
  });
  const caseLinks = [
    '/blog/product-photo-prompts',
    '/editor',
    '/prompts',
    '/editor',
  ];
  const cases = HOMEPAGE_USECASE_EXAMPLES.map((example, index) => ({
    ...cards('cases', 4)[index],
    image: homepageImage(example.imageId),
    scenarioId: example.id,
    cta: caseCtas[index],
    alt: text(`cases.${index}.alt`),
    href: caseLinks[index],
    selection: homepageExampleSelection(example),
  }));
  return (
    <div className="banana-app">
      <CreationNudge />
      <div className="banana-ambient">
        <div className="banana-wash" aria-hidden="true">
          <span />
          <span />
        </div>
        <Header />
        <BananaHero
          badge={text('hero.badge')}
          name={text('hero.name')}
          heading={text('hero.heading')}
          intro={text('hero.intro')}
          start={text('hero.start')}
        />
        <div
          id="tool-generator"
          className="banana-generator-wrap banana-container"
        >
          <span id="generator" aria-hidden="true" />
          <HomeGenerator
            rewardContent={(quote) => <CreatorRewardEstimate {...quote} />}
            resultOffer={(quote) => <CreatorResultOffer {...quote} />}
            initialModel="seedream-5.5"
            allModels
            hideLegacyModels={false}
            copy={{
              ...copy,
              ...Object.fromEntries(
                BANANA_GENERATOR_KEYS.map((key) => [key, text(key)])
              ),
            }}
            recipes={recipes}
            examples={HOMEPAGE_PREVIEW_EXAMPLES.map((example, index) => ({
              id: example.id,
              image: homepageImage(example.imageId),
              selection: homepageExampleSelection(example),
              title: previewTitles[index],
              alt: previewAlts[index],
            }))}
          />
          <LaunchDemo />
          <VerifiedExamples />
        </div>
      </div>
      <main>
        <BananaIntro
          title={text('intro.title')}
          body={text('intro.body')}
          tags={text('intro.tags').split('|')}
          start={text('intro.start')}
        />
        <BananaFeatures />
        <BananaSteps
          eyebrow={text('steps.eyebrow')}
          title={text('steps.title')}
          intro={text('steps.intro')}
          steps={cards('steps', 4)}
          start={text('steps.start')}
        />
        <BananaModelComparison
          eyebrow={text('models.eyebrow')}
          title={text('models.title')}
          intro={text('models.intro')}
          models={models}
          labels={{
            best: text('models.best'),
            references: text('models.references'),
            outputSize: text('resolution'),
            credits: text('models.credits'),
            default: text('models.default'),
          }}
          select={text('models.select')}
          comparison={{
            title: text('comparison.title'),
            body: text('comparison.body'),
            link: text('comparison.link'),
          }}
        />
        <BananaCapabilities
          eyebrow={text('capabilities.eyebrow')}
          title={text('capabilities.title')}
          intro={text('capabilities.intro')}
          items={CAPABILITY_EXAMPLES.map((example, index) => ({
            ...cards('capabilities', 4)[index],
            cta: capabilityCtas[index],
            comparison: example.id === 'capability-pet-astronaut',
            id: example.id,
            image: example.image,
            alt: capabilityAlts[index],
            selection: capabilityExampleSelection(example),
          }))}
          labels={{
            useExample: text('use_example'),
            example: text('example_label'),
            before: m['banana.capabilities.before'](),
            after: m['banana.capabilities.after'](),
          }}
        />
        <BananaUseCases
          eyebrow={text('cases.eyebrow')}
          title={text('cases.title')}
          intro={text('cases.intro')}
          items={cases}
          usePromptLabel={text('use_example')}
        />
        <section className="banana-section banana-pricing">
          <div className="banana-container">
            <SectionHeading
              eyebrow={text('pricing.eyebrow')}
              title={text('pricing.title')}
              intro={text('pricing.intro')}
            />
            <Pricing title={text('pricing.title')} compact showHeader={false} />
            <PaymentTrust />
          </div>
        </section>
        <SeoEditorial id="home" />
        <BananaFaq title={text('faq.title')} faqs={page.faqs} />
        <BananaClosing
          eyebrow={text('closing.eyebrow')}
          title={text('closing.title')}
          intro={text('closing.intro')}
          start={text('hero.start')}
          links={[
            { href: '/prompts', label: text('closing.prompts') },
            { href: '/scientific-figures', label: text('closing.science') },
            { href: '/guide', label: text('closing.guide') },
            {
              href: '/editor',
              label: text('closing.pro'),
            },
          ]}
        />
      </main>
      <Footer />
    </div>
  );
}
