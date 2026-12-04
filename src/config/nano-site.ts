import { SEEDREAM_SOURCES } from '@/config/seedream-family';

export const NANO_SITE_PAGES = {
  home: { path: '/', sections: 10, faqs: 12 },
  prompts: { path: '/prompts', sections: 5, faqs: 3 },
  comparison: { path: '/posts/nano-banana-21-vs-pro', sections: 5, faqs: 3 },
  pricing: { path: '/pricing', sections: 4, faqs: 2 },
  api: { path: '/api', sections: 4, faqs: 2 },
  free: { path: '/free', sections: 4, faqs: 2 },
  science: { path: '/scientific-figures', sections: 5, faqs: 3 },
  editor: { path: '/editor', sections: 4, faqs: 2 },
  guide: { path: '/guide', sections: 5, faqs: 3 },
  migration: { path: '/guide/nano-banana-2-to-2-1', sections: 4, faqs: 3 },
  pro: { path: '/nano-banana-pro', sections: 4, faqs: 2 },
  versus2: { path: '/vs-2', sections: 5, faqs: 3 },
  versusGpt: { path: '/vs-gpt-image', sections: 5, faqs: 3 },
  mcp: { path: '/mcp', sections: 5, faqs: 3 },
  logo: { path: '/logo', sections: 5, faqs: 3 },
  blog: { path: '/blog', sections: 3, faqs: 2 },
  blogProduct: { path: '/blog/product-photo-prompts', sections: 4, faqs: 2 },
  blogText: { path: '/blog/readable-text-in-ai-images', sections: 4, faqs: 2 },
  blogReferences: { path: '/blog/consistent-characters', sections: 4, faqs: 2 },
  blogExport: { path: '/blog/image-export-resolution', sections: 4, faqs: 2 },
  blogRights: {
    path: '/blog/commercial-use-and-watermarks',
    sections: 4,
    faqs: 2,
  },
} as const;

export type NanoPageId = keyof typeof NANO_SITE_PAGES;
export const NANO_SITE_REVIEW_DATE = '2026-10-10';

const LEGACY_MODEL_SOURCES = [
  {
    label: 'Google: Nano Banana 2.1',
    href: 'https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-2.1',
  },
  {
    label: 'Google: model lifecycle',
    href: 'https://ai.google.dev/gemini-api/docs/deprecations',
  },
  {
    label: 'fal: Nano Banana 2.1 API',
    href: 'https://fal.ai/models/google/nano-banana-2.1/api',
  },
  {
    label: 'fal: reference editing API',
    href: 'https://fal.ai/models/google/nano-banana-2.1/edit/api',
  },
] as const;

export const NANO_SITE_SOURCES = SEEDREAM_SOURCES;

export const NANO_PAGE_SOURCES: Partial<
  Record<NanoPageId, readonly { label: string; href: string }[]>
> = {
  comparison: LEGACY_MODEL_SOURCES,
  versus2: LEGACY_MODEL_SOURCES,
  migration: LEGACY_MODEL_SOURCES,
  pro: LEGACY_MODEL_SOURCES,
  blogRights: SEEDREAM_SOURCES,
  versusGpt: [
    LEGACY_MODEL_SOURCES[0],
    {
      label: 'fal: GPT Image 2.5 workflows',
      href: 'https://fal.ai/gpt-image-2.5',
    },
  ],
  mcp: [
    {
      label: 'MCP: architecture',
      href: 'https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture',
    },
    {
      label: 'MCP: security practices',
      href: 'https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices',
    },
    SEEDREAM_SOURCES[0],
  ],
};

export const NANO_API_SAMPLE = `# Seedream integration checklist (not an executable request)
model_id: MODEL_ID_FROM_YOUR_PROVIDER
operation: text-to-image OR reference-edit
prompt: Your complete creative brief
references: Your permitted input image URLs, when required
settings: Only options documented for the selected model

# Keep credentials on your server. Confirm endpoint, availability,
# input limits and the live quote before submitting a billable task.
# Save the task ID and poll its status; do not repeat an ambiguous POST.`;
