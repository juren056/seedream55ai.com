/** Editorial previews. These are not production model registrations. */
export type ModelLaunchId = 'gpt-image-2-6' | 'nano-banana-3' | 'magi-2';
export type ModelLaunchExample = {
  id: string;
  title: string;
  description: string;
  model: string;
  src: string;
  poster?: string;
  before?: string;
  kind: 'image' | 'gif' | 'svg' | 'video';
  prompt?: string;
  settings: string;
  source: string;
};
const imageDocs =
  'https://developers.openai.com/api/docs/guides/image-generation';
const assets = '/imgs/model-previews/';
export const GPT26_EXAMPLES: readonly ModelLaunchExample[] = [
  ...(['low', 'medium', 'high'] as const).map((level) => ({
    id: `football-${level}`,
    title: `${level[0].toUpperCase()}${level.slice(1)} complexity`,
    description:
      'Compare the paper construction, team arrangement and lettering across three official outputs.',
    model: 'GPT Image 2.6 Sunburst',
    src: `${assets}paper-cut-football-effort-${level}-gpt-image-2-6-sunburst.webp`,
    kind: 'image' as const,
    settings: `Medium quality · ${level} complexity`,
    source: imageDocs,
  })),
  {
    id: 'vase-edit',
    title: 'Point to the object you want to change',
    description:
      'An annotated kitchen photo guides a vase edit. Compare the table, surrounding objects and the edited vase.',
    model: 'GPT Image 2.6 Flare',
    kind: 'image',
    src: `${assets}markup-vase-gpt-image-2-6-flare.webp`,
    before: `${assets}markup-vase-input-gpt-image-2-6.webp`,
    settings: 'Annotated reference edit',
    source: imageDocs,
  },
  ...(['flare', 'sunburst'] as const).map((variant) => ({
    id: `bakery-${variant}`,
    title: `A vector logo with ${variant === 'flare' ? 'Flare' : 'Sunburst'}`,
    description:
      'Inspect the actual SVG paths at a larger scale. This is a vector file, not a raster image with an SVG extension.',
    model: `GPT Image 2.6 ${variant === 'flare' ? 'Flare' : 'Sunburst'}`,
    src: `${assets}field-and-flour-gpt-image-2-6-${variant}.svg`,
    kind: 'svg' as const,
    settings: 'SVG · one output',
    source: imageDocs,
  })),
  {
    id: 'lantern-loop',
    title: 'A small gesture, made into a loop',
    description:
      'A monkey raises a lantern outside a snowy cabin, then returns to its starting pose. Play the original animation.',
    model: 'GPT Image 2.6 Sunburst',
    kind: 'gif',
    src: `${assets}monkey-lantern-gpt-image-2-6-sunburst.gif`,
    poster: `${assets}monkey-lantern-poster.webp`,
    settings: '9 frames · 200 ms per frame · 1.8 seconds',
    source: imageDocs,
  },
];
const sandAssets = 'https://static.magi.world/media/website/';
export const MAGI2_EXAMPLES: readonly ModelLaunchExample[] = [
  [
    'styles',
    'One scene, different art styles',
    'Inspect how the subject and scene change between visual styles.',
    '01f847c8f459fa2b2831796dade7fa9b72acdfe5f77538044d455973f07c6362',
    'c6a4cb948d9e2b0431b4ea7be95e17cef1989d160ce61948b977b019832ec951',
  ],
  [
    'flower',
    'A world of giant flowers',
    'Watch the camera and subject move through an imaginative environment.',
    '7e823798bc17774a51d5f9ef8ad1cf6b1db750058c7c80a24bde83a46d83debc',
    '54b33da5a271f0e8984b8f12234a2dd2b37b10deca4b79d932eb38b31c59b53f',
  ],
  [
    'timeline',
    'A sequence of planned shots',
    'An official demonstration of shot and timeline control; advanced controls are not yet offered here.',
    '173dba46280a4b05ae603bd9f5b43a1fed9239a815ff5db022381bdf93693018',
    'e3515206f95fd85327206f6a8b0099bd2ca3f2ca52d6cbe9c8ca0bfc0b981cc8',
  ],
  [
    'dialogue',
    'Listen to a conversation on a boat',
    'Start playback and enable sound to inspect dialogue and scene continuity.',
    '7e0348ab6faac8f74dc85025a0970d6bd73158c132c95d1e5a11cfe42a0cffd9',
    '818e8da954541f72a4dd9ebe1fea01225f7257acbbaad8367cac4a2cab0e75ed',
  ],
].map(([id, title, description, video, poster]) => ({
  id,
  title,
  description,
  model: 'MAGI-2',
  kind: 'video',
  src: `${sandAssets}${video}.mp4`,
  poster: `${sandAssets}${poster}.webp`,
  settings: 'Official demonstration · generation settings not fully disclosed',
  source: 'https://sand.ai/blog/magi-2/',
}));
export const MODEL_LAUNCH_PAGES = {
  'gpt-image-2-6': {
    name: 'GPT Image 2.6',
    title: 'GPT Image 2.6 Image Generator & Editor — Preview',
    description:
      'Explore GPT Image 2.6 editing, animated GIF and SVG examples. Compare Flare and Sunburst and prepare a prompt for a future generation.',
    headline: 'Create. Refine. Bring it to life.',
    intro:
      'Explore precise image edits, small animated moments and scalable vector graphics with GPT Image 2.6.',
    status:
      'Generation is not enabled here yet. You can explore real model examples and prepare a prompt without spending credits.',
    examples: GPT26_EXAMPLES,
    prompts: [
      [
        'Product background',
        'Place the product on a pale stone plinth beside a window. Keep its shape, label and color unchanged. Use soft daylight and a clean background.',
      ],
      [
        'Portrait edit',
        'Change only the jacket to a navy linen blazer. Preserve the person’s face, hair, pose and the background.',
      ],
      [
        'Interior edit',
        'Replace only the marked vase with a matte blue ceramic vase. Keep the camera, furniture and lighting unchanged.',
      ],
      [
        'Sketch to scene',
        'Use my sketch as the layout for a quiet rooftop garden. Preserve the placement of the bench, plants and doorway; render natural morning light.',
      ],
      [
        'Animated GIF',
        'Create a seamless loop of a small paper bird unfolding its wings and folding them again. Keep the camera fixed and the background still.',
      ],
      [
        'SVG illustration',
        'Create a flat vector illustration of a mountain cabin with three pine trees. Use simple closed shapes, five solid colors and no lettering.',
      ],
    ],
    faqs: [
      [
        'Can I generate with GPT Image 2.6 here now?',
        'Check the availability notice in the workspace. When enabled, sign in, select Flare or Sunburst, enter your prompt and review the credit quote before submitting. Selecting an example never starts generation.',
      ],
      [
        'What is the difference between Flare and Sunburst?',
        'OpenAI positions Flare for faster iteration and Sunburst for detailed visual work. The examples identify which variant produced each file; we have not measured their speed on this website.',
      ],
      [
        'Are the GIF and SVG examples real files?',
        'Yes. The GIF is an original animation and the SVG examples contain vector paths. They are official documentation examples, not outputs generated on this website.',
      ],
      [
        'Can SVG be used for photo editing?',
        'SVG generation is a separate output workflow. The documented image edit endpoint does not return SVG, and SVG files cannot be used as raster edit inputs.',
      ],
      [
        'Will it be free?',
        'No free GPT Image 2.6 generation is promised in this preview. Any future access will show its actual credit quote before submission.',
      ],
    ],
  },
  'nano-banana-3': {
    name: 'Nano Banana 3',
    title: 'Nano Banana 3 — Model Status & Image Prompt Ideas',
    description:
      'Check Nano Banana 3 availability and prepare prompts for portraits, product images and photo edits. Explore clearly named models available today.',
    headline: 'An idea ready for the right model.',
    intro:
      'Prepare portraits, product scenes and reference edits. Start with clear instructions about what should change and what should stay.',
    status:
      'Nano Banana 3 is not listed as a separate model in Google’s current official catalogue. Generation under this name is unavailable here.',
    examples: [] as readonly ModelLaunchExample[],
    prompts: [
      [
        'Portrait',
        'Create an editorial headshot with a neutral background, soft window light and natural skin texture. Keep the expression relaxed.',
      ],
      [
        'Product scene',
        'Place my product on a warm gray surface. Preserve the exact label, silhouette and material. Add a soft shadow and leave room for a headline.',
      ],
      [
        'Social image',
        'Create a vertical illustration of a neighborhood night market with food stalls, warm lights and a clear foreground subject.',
      ],
      [
        'Illustration',
        'Illustrate a tiny bookshop inside an old tram, with shelves following the curved ceiling and a sleeping cat on the counter.',
      ],
      [
        'Background edit',
        'Keep the person’s face, hair and outfit unchanged. Replace the background with a bright studio wall and match the light direction.',
      ],
      [
        'Greeting card',
        'Design a winter greeting card with a paper-cut pine forest and a small warm cabin. Leave a clean blank area for a personal message.',
      ],
      [
        'Color edit',
        'Change only the bicycle frame to deep green. Preserve the wheels, metal parts, shadows and background.',
      ],
      [
        'Style study',
        'Reinterpret my reference as a two-color screen print. Keep the composition and subject recognizable, using broad shapes and visible ink texture.',
      ],
    ],
    faqs: [
      [
        'Is Nano Banana 3 available?',
        'We could not verify a distinct Nano Banana 3 model in Google’s official catalogue. We will not rename another model or its outputs as Nano Banana 3.',
      ],
      [
        'Which model can I use today?',
        'Open one of the clearly named existing model workspaces below and check its current availability and credit quote. Choosing an alternative is explicit, never automatic.',
      ],
      [
        'Are these prompts generated examples?',
        'These are original, reusable prompt suggestions. They are not claimed to be prompts paired with verified Nano Banana 3 outputs.',
      ],
      [
        'Can I copy prompts for free?',
        'Yes. Browsing and copying these prompts is free and requires no account. Generation costs are separate.',
      ],
    ],
  },
  'magi-2': {
    name: 'MAGI-2',
    title: 'MAGI-2 Video with Sound — Examples & Preview',
    description:
      'Explore official MAGI-2 video examples and prepare image-to-video or text-to-video prompts with motion, camera direction and sound.',
    headline: 'Give your still image a next moment.',
    intro:
      'Plan a moving product shot, a character gesture or a scene with sound. Explore what MAGI-2 can do before creating your next clip.',
    status:
      'MAGI-2 generation is not enabled here yet. Provider access and video billing are pending verification; this preview does not spend credits.',
    examples: MAGI2_EXAMPLES,
    prompts: [
      [
        'Product motion',
        'Begin with my product image. Slowly move the camera in a quarter-circle around the product. Keep the label readable, the object stationary and the lighting consistent.',
      ],
      [
        'Character gesture',
        'Start from my portrait. The person looks up and gives a small natural smile. Keep the camera steady and the face consistent.',
      ],
      [
        'Scene with sound',
        'A quiet coastal village at dawn. Slowly push toward the harbor as gulls cross the sky. Include gentle waves and distant footsteps; no music.',
      ],
      [
        'Continuous shot',
        'One uninterrupted camera move through a greenhouse. Follow the central path, keeping plant rows stable. Include soft leaf movement and natural ambience.',
      ],
    ],
    faqs: [
      [
        'Can I create a MAGI-2 video here now?',
        'Check the availability notice in the workspace. When enabled, choose text or image to video, select 4–30 seconds and optional sound, then review the credit quote before submitting. The task uses MAGI-2 and is saved in your account.',
      ],
      [
        'Does the model support sound?',
        'Sand.ai documents native audio generation. Use the player’s sound control to listen to the official examples. Website generation support remains pending.',
      ],
      [
        'How long can the video be?',
        'The model’s official release describes output up to 30 seconds at 1080p. Available website settings will depend on the connected provider and verified pricing.',
      ],
      [
        'Are the prompt suggestions the prompts used for these videos?',
        'No. Suggestions are original starting points. Official demonstrations are labeled separately because their complete generation settings are not published.',
      ],
      [
        'Does pressing play or copying a prompt cost credits?',
        'No. Playback and copying are free. A future generation must show its quote and require your confirmation before submission.',
      ],
    ],
  },
} as const;
