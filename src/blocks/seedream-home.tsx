import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AccountCreditBalance } from '@/types/banana-account';
import type {
  SeedreamPromptSelection,
  SeedreamSectionsProps,
} from '@/types/seedream-home';
import { Moon, Sun, Zap } from 'lucide-react';
import { useTheme } from 'next-themes';

import { useSession } from '@/core/auth/client';
import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { DEFAULT_APP_LOGO } from '@/config/brand';
import { apiGet } from '@/lib/api-client';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { BANANA_GENERATOR_KEYS } from '@/blocks/banana-home';
import { bananaText } from '@/blocks/banana-messages';
import type { NanoSitePresentation } from '@/blocks/nano-site-content';
import { seedreamHomeCopy } from '@/blocks/seedream-home-copy';
import {
  BananaGenerator,
  type NanoRecipe,
} from '@/components/banana-generator';
import { HomepageShowcaseCarousel } from '@/components/homepage-showcase-carousel';
import { LocaleSelector } from '@/components/locale-selector';
import {
  SeedreamHeader,
  SeedreamHero,
  SeedreamPricing,
} from '@/components/seedream-home-chrome';
import {
  SeedreamFaq,
  SeedreamFeatures,
  SeedreamFooter,
  SeedreamSteps,
  SeedreamUseCases,
} from '@/components/seedream-home-sections';
import { SiteUserMenu } from '@/components/site-user-menu';

import '@/styles/homepage-showcase.css';
import '@/styles/seedream-home.css';
import '@/styles/seedream-layout.css';

const image = (name: string) => `/images/seedream55/${name}.webp`;
const prompts = {
  product:
    'A premium skincare bottle on a limestone pedestal surrounded by delicate pink flowers, warm studio lighting, accurate product silhouette, refined advertising photography, no invented logos.',
  poster:
    'Create a warm yellow coffee campaign poster with an espresso cup. Exact headline: "FRESH COFFEE". Smaller line: "Every morning, made for you". Bold readable typography and generous space.',
  portrait:
    'A cinematic portrait of an adult woman in a cream linen outfit beside a cafe window, soft late-afternoon light, natural skin detail, editorial photography.',
  reference:
    'Keep the person in the uploaded reference recognizable. Place the same subject in a sunlit cafe with a cinematic background. Preserve face, hair and outfit details.',
  edit: 'Use the uploaded source image. Preserve the subject and important architectural details, replace the background with a cinematic sunset setting and refine the natural lighting.',
  villa:
    'A modern luxury villa beside a calm lake at sunset, warm lights through glass windows, dramatic mountains, refined architectural photography.',
  pet: 'A happy golden retriever in a sunlit garden with delicate golden bokeh, expressive eyes, natural fur detail, professional pet portrait.',
  character:
    'A charming original anime character with soft blue hair in an imaginative night city, expressive face, detailed clothing, cinematic illustrated lighting.',
  night:
    'A dreamy mountain lake under a deep blue night sky, subtle glowing stars, peaceful reflections, cinematic lighting.',
  city: 'A rain-soaked futuristic city with cyan lights and warm window reflections, cinematic street photography, no text.',
};

export function SeedreamHome({
  presentation,
}: {
  presentation: Pick<NanoSitePresentation, 'copy' | 'locale'>;
}) {
  const c = seedreamHomeCopy();
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);
  useEffect(() => setThemeReady(true), []);
  const lightTheme = themeReady && resolvedTheme === 'light';
  const balance = useQuery({
    queryKey: ['account-balance', session?.user?.id],
    queryFn: () => apiGet<AccountCreditBalance>('/api/credits'),
    enabled: Boolean(session?.user),
    staleTime: 15000,
  });
  const usePrompt = (selection: SeedreamPromptSelection) =>
    prepareBananaGenerator({
      model: 'seedream-5-pro',
      mode: selection.mode || 'generate',
      prompt: selection.prompt,
      imageUrls: [],
      outputCount: 1,
      focus: 'prompt',
    });
  const nav = [
    { href: '/', label: c.nav_home },
    { href: '/#inspiration', label: c.nav_gallery },
    { href: '/#features', label: c.nav_features },
    { href: '/settings/studio', label: c.nav_studio },
    { href: '/#pricing', label: c.nav_pricing },
    { href: '/#faq', label: c.nav_faq },
  ];
  const headings = {
    features: {
      eyebrow: c.features_eyebrow,
      title: c.features_title,
      body: c.features_body,
    },
    cases: {
      eyebrow: c.cases_eyebrow,
      title: c.cases_title,
      body: c.cases_body,
    },
    steps: {
      eyebrow: c.steps_eyebrow,
      title: c.steps_title,
      body: c.steps_body,
    },
  };
  const content: SeedreamSectionsProps = {
    headings,
    posterCopy: {
      headline: c.poster_headline,
      subheading: c.poster_subheading,
    },
    features: [
      {
        audience: c.f0_audience,
        title: c.f0_title,
        body: c.f0_body,
        cta: c.f0_cta,
        images: [image('product_raw'), image('product_ad')],
        alts: [
          'Plain unbranded product bottle on a white background',
          'Illustrative bottle campaign with flower accents',
        ],
        prompt: prompts.product,
      },
      {
        audience: c.f1_audience,
        title: c.f1_title,
        body: c.f1_body,
        cta: c.f1_cta,
        images: [image('coffee_poster')],
        alts: [
          'Warm coffee poster with an espresso cup and readable typography',
        ],
        prompt: prompts.poster,
      },
      {
        audience: c.f2_audience,
        title: c.f2_title,
        body: c.f2_body,
        cta: c.f2_cta,
        images: [image('ref_portrait'), image('ref_after'), image('headshot')],
        alts: [
          'Illustrative portrait reference',
          'Illustrative portrait in a different scene',
          'Illustrative headshot variation',
        ],
        prompt: prompts.reference,
        mode: 'edit',
      },
      {
        audience: c.f3_audience,
        title: c.f3_title,
        body: c.f3_body,
        cta: c.f3_cta,
        images: [image('interior'), image('villa_after')],
        alts: [
          'A sunlit living room interior concept',
          'A modern villa at dusk concept',
        ],
        prompt: prompts.edit,
        mode: 'edit',
      },
    ],
    cases: [
      {
        title: c.c0_title,
        body: c.c0_body,
        cta: c.c0_cta,
        image: image('ecommerce'),
        alt: 'Illustrative product campaign',
        prompt: prompts.product,
      },
      {
        title: c.c1_title,
        body: c.c1_body,
        cta: c.c1_cta,
        image: image('ref_after'),
        alt: 'Illustrative social campaign portrait',
        prompt: prompts.portrait,
      },
      {
        title: c.c2_title,
        body: c.c2_body,
        cta: c.c2_cta,
        image: image('headshot'),
        alt: 'Illustrative professional headshot',
        prompt: prompts.portrait,
      },
      {
        title: c.c3_title,
        body: c.c3_body,
        cta: c.c3_cta,
        image: image('realestate'),
        alt: 'Illustrative modern home exterior',
        prompt: prompts.villa,
      },
      {
        title: c.c4_title,
        body: c.c4_body,
        cta: c.c4_cta,
        image: image('coffee_poster'),
        alt: 'Illustrative coffee branding poster',
        prompt: prompts.poster,
      },
      {
        title: c.c5_title,
        body: c.c5_body,
        cta: c.c5_cta,
        image: image('illustration'),
        alt: 'Illustrative character art',
        prompt: prompts.character,
      },
    ],
    steps: [
      { title: c.s0_title, body: c.s0_body },
      { title: c.s1_title, body: c.s1_body },
      { title: c.s2_title, body: c.s2_body },
      { title: c.s3_title, body: c.s3_body },
    ],
    faqs: [
      { question: c.q0, answer: c.a0 },
      { question: c.q1, answer: c.a1 },
      { question: c.q2, answer: c.a2 },
      { question: c.q3, answer: c.a3 },
      { question: c.q4, answer: c.a4 },
      { question: c.q5, answer: c.a5 },
    ],
    labels: {
      original: c.original,
      example: c.example,
      viewMore: c.view_more,
      faq: c.faq_title,
    },
    onUsePrompt: usePrompt,
  };
  const recipes: NanoRecipe[] = [
    { id: 'night', title: c.prompt_dream, prompt: prompts.night },
    { id: 'city', title: c.prompt_city, prompt: prompts.city },
    { id: 'portrait', title: c.prompt_portrait, prompt: prompts.portrait },
    { id: 'character', title: c.prompt_character, prompt: prompts.character },
    { id: 'product', title: c.prompt_product, prompt: prompts.product },
    { id: 'landscape', title: c.prompt_landscape, prompt: prompts.villa },
  ];
  const generatorCopy = {
    ...presentation.copy,
    ...Object.fromEntries(
      BANANA_GENERATOR_KEYS.map((key) => [
        key,
        bananaText(key, presentation.locale),
      ])
    ),
    placeholder: c.placeholder,
    run: c.run,
    preview_heading: c.results,
    example_label: c.example,
    example_note: c.results_note,
    starter_title: c.try_example,
    preview_hint: c.results_note,
    studio_title: c.nav_studio,
    studio_description: c.nav_studio,
    advanced_settings: c.advanced,
    view_history: c.history,
    results_tab: c.results_tab,
    history_tab: c.history_tab,
    favorites_tab: c.favorites_tab,
    model_unavailable: c.unavailable,
  };
  return (
    <div className="seedream-page seedream-page--relaxed">
      <SeedreamHeader
        brand={envConfigs.app_name}
        logo={DEFAULT_APP_LOGO}
        links={nav}
        mobileLinks={
          session?.user
            ? []
            : [
                { href: '/sign-in', label: c.signin },
                { href: '/sign-up', label: c.start },
              ]
        }
        labels={{
          navigation: c.navigation,
          open: c.menu_open,
          close: c.menu_close,
        }}
        actions={
          <>
            <Link
              href={session?.user ? '/settings/credits' : '/sign-in'}
              className="sd-credits"
            >
              <Zap size={12} />
              {session?.user ? (balance.data?.balance ?? '—') : '—'} {c.credits}
            </Link>
            <LocaleSelector className="sd-language" />
            <button
              className="sd-icon-button sd-theme"
              aria-label={c.theme}
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
            >
              <span>
                {lightTheme ? <Sun size={14} /> : <Moon size={14} />}
                <span className="sd-theme-label">
                  {lightTheme ? c.light : c.dark}
                </span>
              </span>
            </button>
            {session?.user ? (
              <SiteUserMenu
                name={session.user.name || session.user.email}
                email={session.user.email}
                image={session.user.image}
              />
            ) : (
              <>
                <Link
                  href="/sign-in?callbackUrl=%2F%23tool-generator"
                  className="sd-login"
                >
                  {c.signin}
                </Link>
                <Link
                  href="/sign-up?callbackUrl=%2F%23tool-generator"
                  className="sd-start"
                >
                  {c.start}
                </Link>
              </>
            )}
          </>
        }
      />
      <main>
        <SeedreamHero
          brand={envConfigs.app_name}
          title={c.hero_title}
          eyebrow={c.hero_eyebrow}
          intro={c.hero_intro}
          description={c.hero_description}
          notice={c.hero_notice}
          images={[
            'ref_portrait',
            'coffee_poster',
            'pet',
            'realestate',
            'interior',
            'sunset',
            'illustration',
            'ecommerce',
          ].map((name) => ({ src: image(name), alt: name }))}
          labels={{ pause: c.pause, play: c.play }}
        />
        <div id="tool-generator" className="sd-workbench sd-container">
          <span id="generator" />
          <BananaGenerator
            presentation="seedream"
            initialModel="seedream-5-pro"
            allModels
            copy={generatorCopy}
            recipes={recipes}
            examples={[
              {
                id: 'portrait',
                title: c.example_portrait,
                image: image('ref_portrait'),
                alt: c.example_portrait,
                selection: {
                  model: 'seedream-5-pro',
                  prompt: prompts.portrait,
                  mode: 'generate',
                },
              },
              {
                id: 'product',
                title: c.example_product,
                image: image('product_ad'),
                alt: c.example_product,
                selection: {
                  model: 'seedream-5-pro',
                  prompt: prompts.product,
                  mode: 'generate',
                },
              },
              {
                id: 'villa',
                title: c.example_villa,
                image: image('villa_after'),
                alt: c.example_villa,
                selection: {
                  model: 'seedream-5-pro',
                  prompt: prompts.villa,
                  mode: 'generate',
                },
              },
              {
                id: 'pet',
                title: c.example_pet,
                image: image('pet'),
                alt: c.example_pet,
                selection: {
                  model: 'seedream-5-pro',
                  prompt: prompts.pet,
                  mode: 'generate',
                },
              },
            ]}
          />
        </div>
        <div id="inspiration" className="sd-container">
          <HomepageShowcaseCarousel
            presentation="seedream"
            defaultModel="seedream-5-pro"
            initialItemId="prompt-151de86ae6d37941"
            siteTests={[]}
            copy={{
              title: c.inspiration_title,
              body: c.inspiration_body,
              all: c.inspiration_all,
              pause: c.pause,
              play: c.play,
              previous: c.previous,
              next: c.next,
              details: c.details,
              use: c.try_example,
              original: c.original,
              checking: c.checking,
              prefill_failed: c.prefill_failed,
            }}
          />
        </div>
        <SeedreamFeatures {...content} />
        <SeedreamUseCases {...content} />
        <SeedreamSteps {...content} />
        <SeedreamPricing
          title={c.pricing_title}
          body={c.pricing_body}
          preview={c.pricing_preview}
          monthly={c.monthly}
          yearly={c.yearly}
          savings={c.savings}
          unavailable={c.unavailable}
          popular={c.popular}
          credits={c.credits}
          creditTitle={c.packs_title}
          creditBody={c.packs_body}
          packsLabel={c.credit_packs}
          catalogLabel={c.current_catalog}
          freeAction={c.start}
          plans={[
            {
              name: c.free,
              action: c.start,
              price: '$0',
              credits: c.forever,
              features: c.free_features.split('|'),
            },
            {
              name: 'Starter',
              action: c.choose_starter,
              price: '$9.99',
              credits: c.per_month,
              features: c.starter_features.split('|'),
            },
            {
              name: 'Pro',
              action: c.choose_pro,
              price: '$29.99',
              credits: c.per_month,
              features: c.pro_features.split('|'),
              popular: true,
            },
            {
              name: 'Ultra',
              action: c.choose_ultra,
              price: '$79.99',
              credits: c.per_month,
              features: c.ultra_features.split('|'),
            },
          ]}
          packs={[
            { name: 'Mini', price: '$4.99', credits: '200' },
            { name: 'Basic', price: '$9.99', credits: '900' },
            { name: 'Plus', price: '$19.99', credits: '2,000' },
            { name: 'Power', price: '$49.99', credits: '5,000' },
          ]}
        />
        <SeedreamFaq {...content} />
      </main>
      <SeedreamFooter
        brand={envConfigs.app_name}
        logo={DEFAULT_APP_LOGO}
        tagline={c.footer_tagline}
        disclosure={c.disclosure}
        copyright={c.copyright}
        links={nav}
        legalLinks={[
          { href: '/terms-of-service', label: c.terms },
          { href: '/privacy-policy', label: c.privacy },
          { href: '/refund-policy', label: c.refund },
        ]}
      />
    </div>
  );
}
