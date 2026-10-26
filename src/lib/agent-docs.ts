import { envConfigs } from '@/config';
import { TARGET_IMAGE_MODEL_NAME } from '@/config/brand';
import { pricingCatalog } from '@/config/pricing';

export const AGENT_DOCUMENT_PATHS = [
  '/llms.txt',
  '/llms-full.txt',
  '/index.md',
  '/product.md',
  '/pricing.md',
  '/faq.md',
  '/evaluation-method.md',
  '/prompts.md',
] as const;

const reviewedOn = '2026-10-27';
const siteUrl = envConfigs.app_url.replace(/\/$/, '');
const absolute = (path: string) => `${siteUrl}${path}`;
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const monthlyIds = [
  'starter_monthly',
  'creator_monthly',
  'pro_monthly',
] as const;
const prepaidIds = [
  'starter_prepaid_monthly',
  'creator_prepaid_monthly',
  'pro_prepaid_monthly',
] as const;
const packIds = [
  'credits_boost',
  'credits_flex_v2',
  'credits_power_v2',
] as const;

function planLine(id: keyof typeof pricingCatalog) {
  const product = pricingCatalog[id];
  return `- ${product.planName}: ${money(product.priceInCents)} USD, ${product.credits.toLocaleString('en-US')} credits`;
}

const sourceLinks = [
  `- [Homepage](${absolute('/')}): live generator, original examples and model comparison.`,
  `- [Pricing](${absolute('/pricing')}): visible subscription, prepaid membership and credit-pack offers.`,
  `- [Prompt library](${absolute('/prompts')}): reusable product, poster, editing and scientific briefs.`,
  `- [Evaluation method](${absolute('/evaluation-method')}): reproducible comparison procedure and evidence limits.`,
  `- [Seedream family guide](${absolute('/blog/seedream-model-guide')}): task-based comparison without an unsupported overall winner.`,
  `- [Beginner guide](${absolute('/guide')}): prompt, reference, generation and review workflow.`,
  `- [Terms](${absolute('/terms-of-service')}): service and use terms.`,
  `- [Privacy](${absolute('/privacy-policy')}): data-handling information.`,
];

const targetAvailability = () =>
  'The Seedream 5.5 workspace is live for text-to-image generation and reference-image editing. Sign in, choose a connected model, review the current credit quote and submit your task.';

export function buildIndexMarkdown() {
  return [
    `# ${envConfigs.app_name}`,
    '',
    `> Independent ${TARGET_IMAGE_MODEL_NAME} image workspace for creative briefs, reference editing and reusable prompts.`,
    '',
    `Last reviewed: ${reviewedOn}.`,
    '',
    '## Current model availability',
    '',
    targetAvailability(),
    'Seedream 5.5 is the independent website product name. Provider integrations and task records identify the underlying endpoint; the website brand does not establish a separate provider model release.',
    '',
    '## Creative workflows',
    '',
    '- Product visuals: define the subject, lighting, setting and preservation details.',
    '- Posters: provide exact wording, layout and reading order.',
    '- Portraits: use authorized references and inspect identity across revisions.',
    '- Social images: plan the composition for the destination crop.',
    '',
    'New homepage artwork was created for editorial presentation using the built-in image generation tool. It is not recorded Seedream 5.5 API output. Historical examples retain their source model labels.',
    '',
    ...sourceLinks,
    '',
    `- [Product facts](${absolute('/product.md')})`,
    `- [Pricing facts](${absolute('/pricing.md')})`,
    `- [FAQ](${absolute('/faq.md')})`,
  ].join('\n');
}

export function buildProductMarkdown() {
  return [
    `# ${TARGET_IMAGE_MODEL_NAME} product facts`,
    '',
    `Last reviewed: ${reviewedOn}.`,
    '',
    '## Availability',
    '',
    targetAvailability(),
    `- Website: ${envConfigs.app_name}`,
    `- Live workspace: ${TARGET_IMAGE_MODEL_NAME}`,
    '- Actual task identity, supported settings and price must be checked in the live generator.',
    '- Available resolution, references and credit costs depend on the selected model and current settings.',
    '',
    '## Workflow',
    '',
    'Describe the subject, scene and lighting. For an edit, separate the requested change from the preservation list. Select an available model, inspect the quote, sign in and follow the submitted task.',
    '',
    '## Identity and evidence',
    '',
    'This is an independent service, not an official ByteDance website. Model names belong to their owners. Original editorial artwork is separate from named-model tests. Site credits and subscriptions are separate from direct provider billing.',
    '',
    ...sourceLinks,
  ].join('\n');
}

export function buildPricingMarkdown() {
  return [
    '# Pricing and credits',
    '',
    `> Public catalog for ${envConfigs.app_name}, generated from the same catalog used by checkout.`,
    '',
    `Last reviewed: ${reviewedOn}. Prices are in USD.`,
    '',
    '## Monthly subscriptions',
    '',
    'These plans renew automatically until cancelled.',
    '',
    ...monthlyIds.map(planLine),
    '',
    '## Annual memberships',
    '',
    'Starter: $91.70/year, 400 credits monthly × 12. Creator: $203.90/year, 1,100 monthly × 12. Pro: $458.90/year, 2,800 monthly × 12. Annual payment renews yearly; monthly credits expire at the next anniversary. Canceling renewal preserves the paid year. Refunds/disputes stop unfunded future grants.',
    '',
    '## One-month prepaid memberships',
    '',
    'These are one-time Alipay payments for one month and do not renew automatically.',
    '',
    ...prepaidIds.map(planLine),
    '',
    '## One-time credit packs',
    '',
    'Credit packs do not renew automatically. Pack credits are valid for 365 days.',
    '',
    ...packIds.map(planLine),
    '',
    '## Model credit rates',
    '',
    'Seedream 5.5 / 5.0 Pro: up to 1536² pixels, generate 12 credits or edit 14; larger supported outputs, 24 or 26. Editing includes one reference; each additional reference adds 1. Other Seedream per-output rates: Flash 4, Lite 5, 4.5 6, 4.0 4, 3.0 generation 4.',
    '',
    'Nano Banana 2 default: 12 credits. Nano Banana Pro default: 24. Nano Banana 2.1 output budgets at 1K / 2K / 4K: 12 / 18 / 32, +2 per reference, +1 per 4,000 prompt characters after the first block. Nano Banana 2 Lite: 6, +2 per reference and +1 per additional prompt block.',
    '',
    'GPT Image 2.5 Flare / Sunburst quality budgets (low / medium / high / xhigh / max): 8 / 12 / 20 / 32 / 64 per output up to 1 MP. Auto quality uses max; automatic size uses a 4 MP budget. +4 per reference and +3 per additional prompt block. Token models use these declared website parameter budgets, not post-hoc provider usage invoices; no extra debit follows a successful task.',
    '',
    'FLUX.2 Pro: 4.5 credits for the first output MP plus 2.25 for each additional output/input MP, rounded up in total. Input dimensions are measured server-side; 1 MP = 1024² pixels.',
    '',
    '## Task quotes',
    '',
    'The selected model, operation, output settings and batch size determine the server quote. Review it before submitting. No fixed per-image Seedream cost is inferred from another model.',
    '',
    'The number of requests a balance can fund depends on the selected resolution and batch size. A request estimate is not a guarantee that every completed image will meet a creative brief.',
    '',
    `Review the visible product, amount, payment method and renewal terms on [the pricing page](${absolute('/pricing')}) and checkout before paying.`,
    '',
  ].join('\n');
}

export function buildFaqMarkdown() {
  return [
    '# Seedream 5.5 FAQ',
    '',
    '## How do I start creating with Seedream 5.5?',
    '',
    targetAvailability(),
    '',
    '## How are tasks charged?',
    '',
    'The selected model, operation and settings determine the live quote. Review the current quote before submission. Review the checkout amount and renewal terms before paying.',
    '',
    '## Do failed tasks restore credits?',
    '',
    'Provider tasks that reach the failed state follow the existing transactional credit-reversal flow. A completed output that needs creative changes is a separate case.',
    '',
    '## What are the homepage images?',
    '',
    'Original editorial artwork prepared for this website. They are not Seedream 5.5 API test results. Historical model results retain their original model labels.',
    '',
    '## Is this an official ByteDance website?',
    '',
    'No. It is independently operated. Model names and trademarks belong to their respective owners.',
    '',
    `For account and billing rules, read [the terms](${absolute('/terms-of-service')}) and [pricing](${absolute('/pricing')}).`,
  ].join('\n');
}

export function buildEvaluationMarkdown() {
  return [
    '# Evaluation method',
    '',
    '> A repeatable method for comparing image models without turning a small sample into an unsupported universal ranking.',
    '',
    '## Controlled comparison',
    '',
    '1. Define a real task and explicit pass criteria before generating.',
    '2. Use the same prompt, references, aspect ratio and target resolution where both models support them.',
    '3. Record model identifiers, settings, time, quote, failures and retries.',
    '4. Keep all raw outputs. Do not publish only the best result from one model.',
    '5. Score observable requirements such as spelling, identity, geometry, preserved details and crop.',
    '6. Record correction effort and total credits, not only the first output.',
    '7. Repeat enough tasks to describe the tested workload; avoid claiming an overall winner from one prompt.',
    '',
    '## Evidence boundary',
    '',
    'Workflow illustrations and prompt recipes are not benchmark evidence. Product availability comes from the live model catalog. Prices come from the server checkout catalog. Model quality claims require raw outputs and recorded test conditions.',
    '',
    `Read the full [human-facing evaluation page](${absolute('/evaluation-method')}) and the [model comparison](${absolute('/blog/seedream-model-guide')}).`,
    '',
  ].join('\n');
}

export function buildPromptsMarkdown() {
  return [
    '# Seedream 5.5 prompt guidance',
    '',
    '> Reusable structure for product images, posters and reference edits. Replace the examples with facts from your own project.',
    '',
    '## Five-part prompt structure',
    '',
    'State the subject and action, composition, lighting or material, exact visible text, and constraints. Choose one visual direction and one destination shape before adding detail.',
    '',
    '## Product image example',
    '',
    'One cobalt glass bottle centered on pale limestone, soft light from the left, realistic reflections, no lettering, empty space above, square catalog composition. Preserve the bottle silhouette and cap geometry.',
    '',
    '## Poster example',
    '',
    'Create a portrait event poster with one large headline, “SPRING STUDIO”, near the top and the date “18 MAY” below it. Use an uncluttered illustration in the lower half. Add no other words or logos.',
    '',
    '## Reference edit structure',
    '',
    'Name the change first, then list what must remain. Example: replace the background with a pale stone studio wall; preserve product silhouette, label position, cap, reflections, camera angle and crop.',
    '',
    '## Review checklist',
    '',
    '- Inspect spelling and punctuation character by character.',
    '- Compare identity, product geometry and labels with the source reference.',
    '- Check the crop and output size at the final placement.',
    '- Add exact prices, dates and legal copy in an editable manual layer.',
    '- Save an accepted baseline and change one observed problem per revision.',
    '',
    `Browse the [full prompt library](${absolute('/prompts')}) or open the [generator](${absolute('/')}).`,
    '',
  ].join('\n');
}

export function buildLlmsIndex() {
  return [
    `# ${envConfigs.app_name}`,
    '',
    `> Independent ${TARGET_IMAGE_MODEL_NAME} workspace, prompt guidance and editorial artwork. Check the live generator for actual model availability. Not an official ByteDance website.`,
    '',
    '## Essential documents',
    '',
    `- [Site overview](${absolute('/index.md')}): identity, current default, capabilities and primary sources.`,
    `- [Product facts](${absolute('/product.md')}): live model, operations, reference limit and resolution credit quotes.`,
    `- [Pricing](${absolute('/pricing.md')}): subscriptions, prepaid memberships and one-time credit packs.`,
    `- [FAQ](${absolute('/faq.md')}): availability, credits, failures, evidence and commercial-use boundaries.`,
    `- [Evaluation method](${absolute('/evaluation-method.md')}): controlled comparison protocol and evidence limits.`,
    `- [Prompt guidance](${absolute('/prompts.md')}): reusable prompt structures and review checklist.`,
    '',
    '## Human-facing pages',
    '',
    ...sourceLinks,
    '',
    '## Optional',
    '',
    `- [Full consolidated reference](${absolute('/llms-full.txt')}): the complete curated machine-readable set in one file.`,
    '',
  ].join('\n');
}

export function buildLlmsFull() {
  return [
    buildIndexMarkdown(),
    '---',
    '',
    buildProductMarkdown(),
    '---',
    '',
    buildPricingMarkdown(),
    '---',
    '',
    buildFaqMarkdown(),
    '---',
    '',
    buildEvaluationMarkdown(),
    '---',
    '',
    buildPromptsMarkdown(),
  ].join('\n');
}

export function agentDocumentResponse(
  body: string,
  options: {
    contentType?: 'text/plain' | 'text/markdown';
    canonicalPath: string;
  }
) {
  return new Response(body, {
    headers: {
      'Content-Type': `${options.contentType ?? 'text/markdown'}; charset=utf-8`,
      'Content-Language': 'en',
      'Cache-Control':
        'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      Link: `<${absolute(options.canonicalPath)}>; rel="canonical", <${absolute('/llms.txt')}>; rel="describedby"`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
