import type { BananaGeneratorSelection } from '@/lib/banana-generator-navigation';

/** Original illustrative assets. These are not user history or model benchmarks. */
export const HOMEPAGE_IMAGE_REVISION = 'seedream-original-20261025';
export const homepageImage = (id: string) =>
  `/images/seedream55/${id}.webp?v=${HOMEPAGE_IMAGE_REVISION}`;

export const HOMEPAGE_EXAMPLES = [
  {
    id: 'references',
    imageId: 'feature-references',
    mode: 'edit' as const,
    ratio: '16:9',
    scene: 'portrait',
    prompt:
      'A polished original commercial photography diptych, landscape 3:2 aspect. Two equally sized panels divided by a thin warm ivory gutter, no labels. LEFT: a single unbranded frosted teal cylindrical perfume bottle with a rounded rectangular silver cap on a seamless warm white background, entire bottle visible. RIGHT: exactly the same bottle shape, teal color, silver cap and proportions on warm ivory limestone with a delicate botanical shadow, soft morning window light and one coral-colored flower at the edge. Highly realistic glass texture, tasteful premium skincare art direction. No text, logos, watermarks, interface, frames or screenshot borders. This is a conceptual website editorial artwork showing product scene exploration.',
  },
  {
    id: 'text',
    imageId: 'feature-text',
    mode: 'generate' as const,
    ratio: '16:9',
    scene: 'poster',
    prompt:
      'Create an original sophisticated coffee campaign poster as a single flat artwork, landscape 3:2 aspect, print quality photographic editorial art direction. Warm ivory paper background, very large perfectly legible deep teal sans-serif headline occupying left half, exact two-line text: FRESH COFFEE. Smaller exact line beneath: A better morning. On right one photorealistic espresso cup in glazed teal ceramic, coffee crema, natural shadow, subtly folded ivory napkin and a few coffee beans. Generous negative space and rigorous typographic hierarchy. Exact spelling; no other words, no brand names, no logos, no watermark, no mockup wall, no UI.',
  },
  {
    id: 'ratios',
    imageId: 'feature-ratios',
    mode: 'generate' as const,
    ratio: '1:1',
    scene: 'product',
    prompt:
      'Original commercial photography triptych on a warm ivory backdrop, landscape 3:2 artwork. Show three clearly separate picture areas side by side: a square composition on the left, a wide landscape composition in the middle, a tall portrait composition on the right. Each features the same unbranded frosted teal perfume bottle with a silver rounded rectangular cap on limestone, rearranged to suit that picture shape with useful negative space. Keep entire bottle visible in every picture. Natural warm window light, subtle botanical shadows, photorealistic glass and stone. Three different camera compositions, not identical crops. No text, no ratio labels, no logos, no watermark, no interface.',
  },
  {
    id: 'product',
    imageId: 'case-product',
    mode: 'edit' as const,
    ratio: '16:9',
    scene: 'product',
    prompt:
      'Original premium commercial product photograph, landscape 3:2 aspect ratio. A single unbranded frosted teal cylindrical perfume bottle with a silver rounded rectangular cap stands on warm ivory limestone, a small reflective water pool below, delicate orange blossom at one side, gentle botanical shadows. Large tactile glass detail, clean high-end ecommerce campaign composition with natural morning window light, sophisticated ivory and teal palette, subtle coral accent. Bottle entirely visible, realistic proportions, no writing, no labels, no logos, no watermark or interface.',
  },
  {
    id: 'character',
    imageId: 'case-character',
    mode: 'edit' as const,
    ratio: '16:9',
    scene: 'character',
    prompt:
      'Original cinematic editorial portrait triptych, landscape 3:2 artwork with three equal vertical photographs separated by slim ivory gutters. The same clearly adult original fictional woman, short dark wavy bob haircut, warm brown eyes, subtle freckles and cream linen jacket over a teal top appears in each. LEFT: a softly lit natural portrait against ivory plaster. MIDDLE: seated beside a cafe window holding a teal ceramic cup. RIGHT: walking along a quiet sunlit terracotta street in late afternoon. Preserve recognizably the same face, hair and outfit in all three. Authentic skin texture, believable hands, sophisticated magazine photography, natural light. No text, logos, grids, annotations, watermark or UI.',
  },
  {
    id: 'localize',
    imageId: 'case-localize',
    mode: 'edit' as const,
    ratio: '16:9',
    scene: 'poster',
    prompt:
      'Original bilingual flower market campaign diptych, landscape 3:2 artwork. Two equally sized flat posters side by side on warm ivory, deep teal typography and a tasteful coral-orange flower arrangement. LEFT poster exact English headline: WEEKEND FLOWER MARKET; smaller line: SATURDAY 10 AM. RIGHT poster exact Chinese headline: 周末花市; smaller line: 周六 上午十点. Same visual hierarchy and restrained floral composition on both posters, exceptionally clear accurate lettering, generous whitespace. No other text, brand, logos, watermarks or UI. Fully finished flat poster artworks, no photographed mockup.',
  },
  {
    id: 'social',
    imageId: 'case-social',
    mode: 'generate' as const,
    ratio: '9:16',
    scene: 'social',
    prompt:
      'Original beautiful social campaign editorial photograph, landscape 3:2 composition designed with a tall central safe area. Overhead breakfast still life: a teal glazed ceramic espresso cup, an ivory bowl of thick yogurt with blueberries and strawberries, folded warm ivory linen and polished silver spoon on pale limestone. Soft morning window light from the upper left, tactile food and fabric textures, calm luxurious daily ritual. Keep all important items grouped near the center, open space above and toward the right. Photorealistic, tasteful warm ivory with teal and restrained coral-red accents. No text, brand, logos, watermark or interface.',
  },
] as const;

export function homepageExampleSelection(
  example: (typeof HOMEPAGE_EXAMPLES)[number]
): BananaGeneratorSelection {
  return {
    model: 'seedream-5.5',
    mode: example.mode,
    prompt: example.prompt,
    aspectRatio: example.ratio,
    scene: example.scene === 'portrait' ? 'character' : example.scene,
    focus: 'prompt',
    imageUrls: [],
  };
}
