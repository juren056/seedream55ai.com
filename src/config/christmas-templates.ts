import type { BananaGeneratorSelection } from '@/lib/banana-generator-navigation';

export const CHRISTMAS_PATH = '/ai-christmas-photo-generator';
export const CHRISTMAS_TEMPLATES = [
  {
    id: 'santa-portrait',
    category: 'Portraits',
    title: 'A little holiday spirit',
    ratio: '1:1',
    photo: true,
    hint: 'One clear face, with room above the head.',
    prompt:
      'Edit the uploaded portrait into a natural Christmas profile photo. Preserve the face shape, hairstyle, eye color and skin texture of the person in Image 1. Add a soft red Santa hat and warm fairy-light bokeh, with subtle evergreen details. Head-and-shoulders composition, no lettering.',
  },
  {
    id: 'fireside',
    category: 'Portraits',
    title: 'A quiet evening by the fire',
    ratio: '3:4',
    photo: true,
    hint: 'A waist-up portrait works well.',
    prompt:
      'Place the person from the uploaded photo in a cozy living room beside a fireplace and a softly lit Christmas tree. Dress them in a cream knitted sweater. Preserve their face, age, expression and body proportions from Image 1. Keep the hands relaxed and unobstructed. Soft warm light, candid editorial photography, no text.',
  },
  {
    id: 'snowy-street',
    category: 'Portraits',
    title: 'Snow after sunset',
    ratio: '3:4',
    photo: true,
    hint: 'Use a photo with an unobstructed face.',
    prompt:
      'Restyle the uploaded portrait as a winter evening photograph on a quiet street with Christmas lights and light falling snow. Preserve the original face, gaze and hair. Keep snowflakes behind the subject rather than over their eyes. Add a wool coat and scarf, with realistic fabric and gentle amber reflections. No signs or text.',
  },
  {
    id: 'santa-cat',
    category: 'Pets',
    title: 'The smallest Santa',
    ratio: '1:1',
    photo: true,
    hint: 'Show the cat’s face and distinctive markings.',
    prompt:
      'Use the uploaded cat photo as the subject. Preserve its fur pattern, eye color and proportions. Create a playful Christmas portrait with a small Santa hat resting naturally on its head and a softly blurred tree behind it. Photograph at the cat’s eye level with soft side-window light. Keep both ears and all whiskers in frame. No text.',
  },
  {
    id: 'reindeer-dog',
    category: 'Pets',
    title: 'Ready for the sleigh',
    ratio: '1:1',
    photo: true,
    hint: 'A front-facing dog portrait is easiest to match.',
    prompt:
      'Make a Christmas portrait of the dog in the uploaded photo. Preserve its breed, fur markings and expression. Add a lightweight plush reindeer headband and a red scarf. Eye-level view with distant fairy lights; keep the original ears and muzzle visible, paws anatomically natural, and the background uncluttered. No text.',
  },
  {
    id: 'pet-gift',
    category: 'Pets',
    title: 'The best present',
    ratio: '3:4',
    photo: true,
    hint: 'Use one pet rather than several overlapping animals.',
    prompt:
      'Place the pet from the uploaded reference beside an open kraft-paper gift box with a deep green ribbon. Preserve its appearance. Add scattered wrapping paper, a small evergreen branch and warm Christmas lights. Three-quarter eye-level photograph, pet sharp and background gently blurred. Keep the box behind the front paws. No extra animals or writing.',
  },
  {
    id: 'couple-snow',
    category: 'Together',
    title: 'Two, in the snow',
    ratio: '3:4',
    photo: true,
    hint: 'Start with an existing photo of both people.',
    prompt:
      'Edit this existing couple photo into a natural Christmas winter portrait. Keep both original faces, ages and left-to-right positions. Do not merge features or obscure either face. Add coordinated wool coats and light snowfall in a quiet park, with distant warm lights. Keep both faces clearly visible. Do not add people or text.',
  },
  {
    id: 'family-sweaters',
    category: 'Together',
    title: 'Everyone in the frame',
    ratio: '4:3',
    photo: true,
    hint: 'Use one family photo where every face is visible.',
    prompt:
      'Restyle the uploaded family photo for Christmas. Keep the original head count, faces, ages and left-to-right arrangement. Preserve the spacing between people and keep every face unobstructed. Add coordinated knitted sweaters in cream, forest green and burgundy, and a softly lit tree behind them. Natural proportions and warm indoor light. No text.',
  },
  {
    id: 'vintage-card',
    category: 'Cards',
    title: 'A note from winter',
    ratio: '3:4',
    photo: false,
    hint: 'Replace the short greeting before generating.',
    prompt:
      'Design a vintage Christmas greeting card: a small red cabin in a snowy pine forest, delicate gouache texture, cream paper and a restrained red and green palette. Leave generous margins. Include only the exact greeting "Warm wishes" in legible dark-red lettering within the upper margin. No additional words, tiny captions or signatures.',
  },
  {
    id: 'photo-card',
    category: 'Cards',
    title: 'Send a familiar smile',
    ratio: '4:3',
    photo: true,
    hint: 'Check the greeting and faces before sharing.',
    prompt:
      'Turn the uploaded photo into a simple Christmas greeting card. Keep the original people recognizable and place the photo inside a clean cream border with small evergreen sprigs. Add only the exact greeting "Merry Christmas" below the photo in legible dark green lettering. Keep the border outside the photo and faces unobstructed. Do not add captions, names or any unrequested lettering.',
  },
  {
    id: 'pet-stickers',
    category: 'Stickers',
    title: 'Little festive characters',
    ratio: '1:1',
    photo: true,
    hint: 'Inspect the downloaded PNG’s alpha channel before using it as a sticker.',
    prompt:
      'Create four separate Christmas sticker poses of the pet in the uploaded photo, preserving its markings: wearing a Santa hat, sitting beside a present, holding a tiny ornament, and peeking from a stocking. Arrange the four poses in a 2 by 2 sheet with equal padding and no overlaps. Use consistent white die-cut outlines. Keep the background fully transparent: no backdrop, checkerboard or drop shadow. No text.',
  },
  {
    id: 'product-gift',
    category: 'Products',
    title: 'Wrapped for the season',
    ratio: '3:4',
    photo: true,
    hint: 'Use a clear product shot. Check labels and packaging in the result.',
    prompt:
      'Create a Christmas product photograph using the uploaded product. Preserve its shape, color and packaging details. Place it beside a folded velvet ribbon, understated evergreen sprigs and one small ornament on a warm ivory surface. Use a large soft light from the upper left, with a gentle contact shadow beneath the product and restrained warm highlights. Keep the original label legible; do not invent labels, add products or add text.',
  },
] as const;
export type ChristmasTemplate = (typeof CHRISTMAS_TEMPLATES)[number];
export const CHRISTMAS_TEMPLATE_GUIDANCE = {
  'santa-portrait': [
    'Change the hat color or background lights; keep the face-preservation instructions.',
    'If the hat covers the eyes, ask for it to sit higher and keep the original gaze.',
  ],
  fireside: [
    'Change the sweater color, room or tree decorations.',
    'If the pose looks unnatural, retain the original pose and change only clothing and background.',
  ],
  'snowy-street': [
    'Choose the coat, scarf and amount of snowfall.',
    'If the face loses detail, reduce snowfall and ask for a sharp face with a softly blurred background.',
  ],
  'santa-cat': [
    'Change the hat or tree decorations while keeping the cat’s markings.',
    'If ears or whiskers are cropped, use a wider frame and a smaller hat.',
  ],
  'reindeer-dog': [
    'Change the scarf color or replace the headband with a festive collar.',
    'If the headband changes the ears, remove it from the prompt and keep only the scarf.',
  ],
  'pet-gift': [
    'Change the wrapping paper, ribbon and room setting.',
    'If paws merge with the box, place the box farther behind the pet.',
  ],
  'couple-snow': [
    'Change coats, location and lighting; retain both people’s positions.',
    'If faces become mixed, use a clearer shared photo and simplify the background.',
  ],
  'family-sweaters': [
    'Choose sweater colors and tree decorations without changing the group arrangement.',
    'If someone is missing or altered, use a less crowded group photo and request the original head count.',
  ],
  'vintage-card': [
    'Replace “Warm wishes” with one short greeting and choose your colors.',
    'If lettering is wrong, shorten the greeting or generate the artwork without text and add lettering afterward.',
  ],
  'photo-card': [
    'Replace the greeting and choose border colors; keep the border outside the photo.',
    'If text overlaps a face, request more space below the photo or add the text in a separate edit.',
  ],
  'pet-stickers': [
    'Change the four poses or festive props while keeping one consistent pet.',
    'If the PNG has a solid background, use the background-removal tool and check the downloaded transparency.',
  ],
  'product-gift': [
    'Choose ribbon color, surface material and light direction.',
    'If the label changes, reduce the scene changes and request that the original packaging be preserved.',
  ],
} satisfies Record<ChristmasTemplate['id'], [string, string]>;

export const CHRISTMAS_CATEGORY_HEADINGS = {
  All: 'Christmas AI prompts — copy, customize & create',
  Portraits: 'Christmas portrait prompts',
  Pets: 'Christmas pet photo prompts',
  Together: 'Christmas couple and family photo prompts',
  Cards: 'Christmas card prompts',
  Stickers: 'Christmas sticker prompts',
  Products: 'Christmas product photography prompts',
} as const;
export function christmasSelection(
  template: ChristmasTemplate
): BananaGeneratorSelection {
  return {
    model: 'seedream-5.5',
    mode: template.photo ? 'edit' : 'generate',
    prompt: template.prompt,
    aspectRatio: template.ratio,
    resolution: '1K',
    outputCount: 1,
    imageUrls: [],
    scene: `christmas_${template.id}`,
    focus: 'prompt',
  };
}
