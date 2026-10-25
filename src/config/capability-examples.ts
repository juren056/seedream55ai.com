import type { BananaGeneratorSelection } from '@/lib/banana-generator-navigation';

/** Original illustrative artwork, independent of paid generation history. */
export const CAPABILITY_EXAMPLES = [
  {
    id: 'shoe',
    image: '/images/seedream55/case-product.webp',
    mode: 'generate',
    scene: 'product',
    prompt:
      'Original premium commercial product photograph, landscape 3:2 aspect ratio. A single unbranded frosted teal cylindrical perfume bottle with a silver rounded rectangular cap stands on warm ivory limestone, a small reflective water pool below, delicate orange blossom at one side, gentle botanical shadows. Large tactile glass detail, clean high-end ecommerce campaign composition with natural morning window light, sophisticated ivory and teal palette, subtle coral accent. Bottle entirely visible, realistic proportions, no writing, no labels, no logos, no watermark or interface.',
  },
  {
    id: 'serum',
    image: '/images/seedream55/feature-references.webp',
    reference: '/images/seedream55/feature-references.webp',
    mode: 'edit',
    scene: 'product',
    prompt:
      'A polished original commercial photography diptych, landscape 3:2 aspect. Two equally sized panels divided by a thin warm ivory gutter, no labels. LEFT: a single unbranded frosted teal cylindrical perfume bottle with a rounded rectangular silver cap on a seamless warm white background, entire bottle visible. RIGHT: exactly the same bottle shape, teal color, silver cap and proportions on warm ivory limestone with a delicate botanical shadow, soft morning window light and one coral-colored flower at the edge. Highly realistic glass texture, tasteful premium skincare art direction. No text, logos, watermarks, interface, frames or screenshot borders. This is a conceptual website editorial artwork showing product scene exploration.',
  },
  {
    id: 'photographer',
    image: '/images/seedream55/case-character.webp',
    reference: '/images/seedream55/case-character.webp',
    mode: 'edit',
    scene: 'character',
    prompt:
      'Original cinematic editorial portrait triptych, landscape 3:2 artwork with three equal vertical photographs separated by slim ivory gutters. The same clearly adult original fictional woman, short dark wavy bob haircut, warm brown eyes, subtle freckles and cream linen jacket over a teal top appears in each. LEFT: a softly lit natural portrait against ivory plaster. MIDDLE: seated beside a cafe window holding a teal ceramic cup. RIGHT: walking along a quiet sunlit terracotta street in late afternoon. Preserve recognizably the same face, hair and outfit in all three. Authentic skin texture, believable hands, sophisticated magazine photography, natural light. No text, logos, grids, annotations, watermark or UI.',
  },
  {
    id: 'poster',
    image: '/images/seedream55/feature-text.webp',
    mode: 'generate',
    scene: 'poster',
    prompt:
      'Create an original sophisticated coffee campaign poster as a single flat artwork, landscape 3:2 aspect, print quality photographic editorial art direction. Warm ivory paper background, very large perfectly legible deep teal sans-serif headline occupying left half, exact two-line text: FRESH COFFEE. Smaller exact line beneath: A better morning. On right one photorealistic espresso cup in glazed teal ceramic, coffee crema, natural shadow, subtly folded ivory napkin and a few coffee beans. Generous negative space and rigorous typographic hierarchy. Exact spelling; no other words, no brand names, no logos, no watermark, no mockup wall, no UI.',
  },
] as const;

export function capabilityExampleSelection(
  example: (typeof CAPABILITY_EXAMPLES)[number]
): BananaGeneratorSelection {
  return {
    model: 'seedream-5.5',
    mode: example.mode,
    prompt: example.prompt,
    aspectRatio: '3:2',
    scene: example.scene,
    focus: 'prompt',
    imageUrls: [],
  };
}
