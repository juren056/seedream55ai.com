export const CHRISTMAS_GALLERY_PATH = '/christmas-ai-prompts';

export const christmasGallery = [
  {
    id: 'cocoa',
    title: 'Hot cocoa by the Christmas tree',
    category: 'Cozy lifestyle',
    width: 600,
    height: 750,
    ratio: '3:4',
    mode: 'generate',
    model: 'Seedream 4.5',
    author: 'Jared Liu · YouMind OpenLab',
    source:
      'https://github.com/YouMind-OpenLab/awesome-seedream-4.5/blob/fd21eb654b096b37ec221240bbfc0299fd714773/README.md#L1819',
    alt: 'Hands holding hot chocolate with whipped cream and a candy cane in front of a softly lit Christmas tree',
    prompt:
      'A cozy Christmas photograph: close-up of hands in a chunky cream knitted sweater holding a large mug of hot chocolate, topped with whipped cream and a candy cane. A softly blurred Christmas tree with warm twinkling lights in the background. Natural hands, detailed knit texture, shallow depth of field, warm indoor light. Vertical composition. No text or lettering.',
    tip: 'Change the sweater color and mug style to suit your feed. Keep the hands and mug sharp; let the tree become soft bokeh.',
  },
  {
    id: 'product',
    title: 'A festive setting for your product',
    category: 'Product photography',
    width: 896,
    height: 1200,
    ratio: '3:4',
    mode: 'edit',
    model: 'Nano Banana 2.1',
    author: 'YepShot',
    source: 'https://yepshot.com/explore/seasonal-christmas-pine-bokeh',
    alt: 'A candle on rustic wood with pine branches, pinecones and warm golden Christmas lights',
    prompt:
      'Keep the product in the uploaded reference photo unchanged, including its shape, colors, label and proportions. Place it on dark rustic wood surrounded by fresh pine branches and a few frosted pinecones. Golden fairy lights form warm round bokeh in the background. Cozy premium Christmas campaign photography, soft directional light, realistic contact shadows. No extra labels, logos or text.',
    tip: 'Upload your own product photo first. After generating, check the label, edges and proportions against the original.',
  },
  {
    id: 'chair',
    title: 'The least secret Christmas gift',
    category: 'Playful scenes',
    width: 960,
    height: 717,
    ratio: '4:3',
    mode: 'generate',
    model: 'Nano Banana Pro',
    author: 'aimikoda',
    source:
      'https://github.com/aimikoda/nano-banana-pro-prompts#102-wrapped-chair-prank-gift',
    alt: 'A recognizable household chair wrapped in Christmas paper and ribbon in a decorated living room',
    prompt:
      'A candid photograph of a household chair tightly wrapped as a Christmas gift. Colorful wrapping paper follows the seat, backrest and individual legs so its chair silhouette remains obvious. An oversized ribbon and bow complete the gift. Place it on a textured rug over wooden flooring in a lived-in, asymmetrical living room. A decorated Christmas tree stands off-center with warm lights, and a few wrapped packages sit nearby. Eye-level diagonal view, realistic paper folds, warm indoor light, gently absurd humor. No text, logos or television screen.',
    tip: 'Try another instantly recognizable object, such as a bicycle or guitar. Describe the silhouette so the wrapping keeps its shape.',
  },
] as const;

export function christmasGalleryHref(item: (typeof christmasGallery)[number]) {
  const query = new URLSearchParams({
    prompt: item.prompt,
    model: 'seedream-5.5',
    mode: item.mode,
    ratio: item.ratio,
    resolution: '1K',
    outputCount: '1',
  });
  return `/ai-christmas-photo-generator?${query}#tool-generator`;
}
