import {
  HOMEPAGE_FEATURE_EXAMPLES,
  homepageExampleSelection,
  homepageImage,
} from '@/config/homepage-examples';
import { getLocale } from '@/paraglide/runtime.js';
import { bananaText } from '@/blocks/banana-messages';
import { TextEditingEntry } from '@/blocks/text-editing-guide';
import {
  BananaFeaturesSection,
  type BananaFeature,
} from '@/components/banana-features';

export function BananaFeatures() {
  const locale = getLocale();
  const text = (key: string) => bananaText(`features.${key}`, locale);
  const features: BananaFeature[] = [
    {
      id: 'references',
      title: text('references.title'),
      body: text('references.body'),
      cta: text('references.cta'),
      href: '/editor',
      selection: homepageExampleSelection(HOMEPAGE_FEATURE_EXAMPLES[0]),
      image: homepageImage(HOMEPAGE_FEATURE_EXAMPLES[0].imageId),
      scenarioId: HOMEPAGE_FEATURE_EXAMPLES[0].id,
      imageAlt: text('references.alt'),
    },
    {
      id: 'text',
      title: text('text.title'),
      body: text('text.body'),
      cta: text('text.cta'),
      href: '/#tool-generator',
      selection: homepageExampleSelection(HOMEPAGE_FEATURE_EXAMPLES[1]),
      image: homepageImage(HOMEPAGE_FEATURE_EXAMPLES[1].imageId),
      scenarioId: HOMEPAGE_FEATURE_EXAMPLES[1].id,
      imageAlt: text('text.alt'),
    },
    {
      id: 'ratios',
      title: text('ratios.title'),
      body: text('ratios.body'),
      cta: text('ratios.cta'),
      href: '/#tool-generator',
      selection: homepageExampleSelection(HOMEPAGE_FEATURE_EXAMPLES[2]),
      image: homepageImage(HOMEPAGE_FEATURE_EXAMPLES[2].imageId),
      scenarioId: HOMEPAGE_FEATURE_EXAMPLES[2].id,
      imageAlt: text('ratios.alt'),
    },
  ];

  return (
    <>
      <BananaFeaturesSection
        eyebrow={text('eyebrow')}
        heading={text('heading')}
        subtitle={text('subtitle')}
        features={features}
      />
      <TextEditingEntry />
    </>
  );
}
