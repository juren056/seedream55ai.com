export type SeedreamHeading = { eyebrow: string; title: string; body: string };
export type SeedreamPromptSelection = {
  prompt: string;
  mode?: 'generate' | 'edit';
};
export type SeedreamFeature = SeedreamPromptSelection & {
  audience: string;
  title: string;
  body: string;
  cta: string;
  images: string[];
  alts: string[];
};
export type SeedreamUseCase = SeedreamPromptSelection & {
  title: string;
  body: string;
  cta: string;
  image: string;
  alt: string;
};
export type SeedreamSectionsProps = {
  headings: {
    features: SeedreamHeading;
    cases: SeedreamHeading;
    steps: SeedreamHeading;
  };
  features: SeedreamFeature[];
  cases: SeedreamUseCase[];
  steps: Array<{ title: string; body: string }>;
  faqs: Array<{ question: string; answer: string }>;
  labels: { original: string; example: string; viewMore: string; faq: string };
  posterCopy?: { headline: string; subheading: string };
  onUsePrompt: (selection: SeedreamPromptSelection) => void;
};
