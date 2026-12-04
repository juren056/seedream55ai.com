export const seedreamReleaseDate = '2026-11-09';
export const seedreamReleasePath = '/blog/seedream-5-5-release';
export const seedreamReleaseSource =
  'https://seed.bytedance.com/en/blog/more-realistic-images-more-stable-editing-across-100-rounds-introducing-seedream-5-5';
export const seedreamProductSource =
  'https://seed.bytedance.com/en/seedream5_5';
export const launchImageRoot = '/images/seedream55/launch-v2';

export const launchRecipes = {
  product: {
    image: 'product.webp',
    prompt:
      'Photograph ultraviolet glass earbuds inside a polished chrome nautilus-shaped charging case. Place it on a midnight-blue optical plinth and use side light to create precise colored caustics. No text or packaging.',
  },
  edit: {
    image: 'edit.webp',
    reference: 'product.webp',
    prompt:
      'Change: turn only the ultraviolet earbud shells into acid-green glass. Keep: the chrome nautilus case, blue plinth, positions, camera angle and lighting outside the earbuds.',
  },
  alpha: {
    image: 'alpha.png',
    prompt:
      'An isolated liquid-glass koi made of folded aqua and violet optical ribbons. Keep the fin edges translucent, show the tiny bubbles inside the glass, and leave room around the full silhouette. Transparent background.',
  },
  poster: {
    image: 'poster.webp',
    prompt:
      'Design a vermilion and cobalt risograph poster on uncoated paper, with an archival photo of a field microphone. Headline: "LISTEN TO THE CITY". Subtitle: "FIELD RECORDING ARCHIVE". Small footer: "21 NOV • 19:30 • HALL 04". Keep the footer legible.',
  },
  sticker: {
    image: 'sticker.png',
    prompt:
      'Four die-cut stickers of the same anxious cactus weather presenter in different poses. Keep the soup-can microphone and storm-cloud hat consistent. Use retro comic linework and red-green halftones. Leave clear gaps. Transparent background.',
  },
  logo: {
    image: 'logo.png',
    prompt:
      'Render "MISO" as four hand-built speckled ceramic letters. Give them saffron, forest green, rust and ivory glazes. Preserve the letter order and leave open space around each letter. Transparent background.',
  },
  portrait: {
    image: 'portrait.webp',
    reference: 'portrait.webp',
    prompt:
      'Change: recolor the saffron origami raincoat to moss green. Keep: the face, windblown hair, folded silhouette and gray-blue ocean at the coastal tram stop.',
  },
  listing: {
    image: 'listing.webp',
    prompt:
      'A translucent coral keyboard keycap set on a clean white background. Float one split keycap above the set to reveal the internal lattice, retain the full product silhouette, and use a soft contact shadow.',
  },
} as const;

export type LaunchRecipe = keyof typeof launchRecipes;

export const launchUseCases = [
  [
    'seedream-5-5-product-photo',
    'product',
    'Product photos',
    '商品图',
    '商品写真',
    '/ai-product-photo-generator',
  ],
  [
    'seedream-5-5-transparent-png',
    'alpha',
    'Transparent PNGs',
    '透明 PNG',
    '透過 PNG',
    '/image-background-remover',
  ],
  [
    'transparent-sticker-generator',
    'sticker',
    'Transparent stickers',
    '透明贴纸',
    '透過ステッカー',
    '/seedream-5-5-transparent-png',
  ],
  [
    'transparent-logo-generator',
    'logo',
    'Transparent logos',
    '透明 Logo',
    '透過ロゴ',
    '/logo',
  ],
  [
    'seedream-5-5-poster-generator',
    'poster',
    'Posters with small text',
    '小字海报',
    '文字入りポスター',
    '/ai-poster-generator',
  ],
  [
    'seedream-5-5-multi-turn-editing',
    'edit',
    'Multi-turn editing',
    '连续编辑',
    '画像の繰り返し編集',
    '/editor',
  ],
  [
    'seedream-5-5-portrait-editor',
    'portrait',
    'Portrait editing',
    '人像编辑',
    'ポートレート編集',
    '/editor',
  ],
  [
    'ai-ecommerce-main-image',
    'listing',
    'Ecommerce main images',
    '电商主图',
    'EC 商品メイン画像',
    '/ai-product-photo-generator',
  ],
] as const;

export const launchCollections = [
  ['transparent-assets', 'alpha', 'Transparent background prompts'],
  ['multi-round-editing', 'edit', 'Change and Keep editing prompts'],
  ['small-text', 'poster', 'Posters and small text prompts'],
] as const;

export const launchComparisons = [
  [
    'nano-banana-2-1',
    'Nano Banana 2.1',
    'nano-banana-2.1',
    'https://fal.ai/models/google/nano-banana-2.1',
  ],
  [
    'gpt-image-2-5',
    'GPT Image 2.5',
    'gpt-image-2.5-sunburst',
    'https://fal.ai/explore/openai',
  ],
  [
    'seedream-5-0-pro',
    'Seedream 5.0 Pro',
    'seedream-5-pro',
    'https://fal.ai/seedream-5.0',
  ],
  ['midjourney', 'Midjourney', '', 'https://docs.midjourney.com/'],
] as const;

export const launchRoutes = [
  { path: seedreamReleasePath, locales: ['en', 'zh', 'ja', 'es'] },
  { path: '/seedream-5-5-pro', locales: ['en', 'zh', 'ja', 'es'] },
  { path: '/examples', locales: ['en', 'zh', 'ja', 'es'] },
  {
    path: '/blog/seedream-5-5-price-per-image',
    locales: ['en', 'zh', 'ja', 'es'],
  },
  { path: '/blog/seedream-5-5-how-to-use', locales: ['en', 'zh', 'ja', 'es'] },
  ...launchUseCases.map(([slug]) => ({
    path: '/' + slug,
    locales: ['en', 'zh', 'ja', 'es'],
  })),
  ...launchCollections.map(([slug]) => ({
    path: '/prompts/' + slug,
    locales: ['en', 'zh', 'ja', 'es'],
  })),
  ...launchComparisons.map(([slug]) => ({
    path: '/blog/seedream-5-5-vs-' + slug,
    locales: ['en', 'zh', 'ja', 'es'],
  })),
];
