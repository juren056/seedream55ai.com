/** Marketing family, deliberately separate from billable provider configuration. */
export const SEEDREAM_FAMILY = [
  { id: 'seedream-5.5', name: 'Seedream 5.5' },
  { id: 'seedream-5-pro', name: 'Seedream 5.0 Pro' },
  { id: 'seedream-5-lite', name: 'Seedream 5.0 Lite' },
  { id: 'seedream-4.5', name: 'Seedream 4.5' },
] as const;

export const SEEDREAM_GUIDE_SLUGS = [
  'seedream-getting-started',
  'seedream-model-guide',
  'seedream-photo-to-3d-figurine',
  'seedream-fashion-portrait-prompts',
  'seedream-bilingual-poster-guide',
  'seedream-credits-and-plans',
] as const;

export const SEEDREAM_SOURCES = [
  {
    label: 'ByteDance Seed: model directory',
    href: 'https://seed.bytedance.com/en/models',
  },
  {
    label: 'Seedream 5.0 Pro: official introduction',
    href: 'https://seed.bytedance.com/en/blog/beyond-generation-it-understands-design-introducing-seedream-5-0-pro',
  },
  {
    label: 'Seedream 5.0 Lite: official introduction',
    href: 'https://seed.bytedance.com/en/blog/deeper-thinking-more-accurate-generation-introducing-seedream-5-0-lite',
  },
  {
    label: 'Seedream 4.5: official overview',
    href: 'https://seed.bytedance.com/en/seedream4_5',
  },
] as const;
