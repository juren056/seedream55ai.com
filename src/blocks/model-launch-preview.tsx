import '@/styles/interior-studios.css';

import { useState } from 'react';
import { Check, Copy, ExternalLink, Pause, Play } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  MODEL_LAUNCH_PAGES,
  type ModelLaunchExample,
  type ModelLaunchId,
} from '@/config/model-launch-pages';
import { ModelLaunchWorkspace } from '@/components/model-launch-workspace';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

function Example({ item }: { item: ModelLaunchExample }) {
  const [playing, setPlaying] = useState(false);
  const [before, setBefore] = useState(false);
  const [scale, setScale] = useState(100);
  return (
    <article className="bg-card min-w-0 overflow-hidden rounded-2xl border">
      <div className="bg-muted/40 relative flex aspect-[4/3] items-center justify-center overflow-hidden">
        {item.kind === 'video' ? (
          <video
            className="h-full w-full object-contain"
            src={item.src}
            poster={item.poster}
            preload="none"
            controls
            playsInline
            aria-label={item.title}
          />
        ) : (
          <img
            src={
              item.kind === 'gif' && !playing
                ? item.poster
                : before
                  ? item.before
                  : item.src
            }
            alt={before ? 'Annotated reference before the edit' : item.title}
            width={1024}
            height={768}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain"
            style={
              item.kind === 'svg'
                ? { transform: `scale(${scale / 100})` }
                : undefined
            }
          />
        )}
        <span className="bg-background/95 absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold uppercase">
          {item.kind === 'image' ? 'Image' : item.kind}
        </span>
        {item.kind === 'gif' && (
          <Button
            variant="secondary"
            className="absolute right-3 bottom-3"
            onClick={() => setPlaying(!playing)}
            aria-pressed={playing}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? 'Pause animation' : 'Play animation'}
          </Button>
        )}
        {item.before && (
          <Button
            variant="secondary"
            className="absolute right-3 bottom-3"
            onClick={() => setBefore(!before)}
            aria-pressed={before}
          >
            {before ? 'Show edited image' : 'Show reference'}
          </Button>
        )}
      </div>
      <div className="space-y-3 p-5">
        <p className="text-muted-foreground text-xs">{item.model}</p>
        <h3 className="text-lg font-semibold">{item.title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {item.description}
        </p>
        {item.kind === 'svg' && (
          <label className="flex items-center gap-3 text-sm">
            Zoom{' '}
            <input
              aria-label={`${item.title} zoom`}
              type="range"
              min="100"
              max="250"
              step="25"
              value={scale}
              onChange={(event) => setScale(Number(event.target.value))}
              className="min-w-0 flex-1 accent-current"
            />
            <span className="w-10 tabular-nums">{scale}%</span>
          </label>
        )}
        <p className="text-muted-foreground text-xs">{item.settings}</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 text-xs">
          <a
            href={item.source}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            Official example source
          </a>
          {(item.kind === 'svg' || item.kind === 'gif') && (
            <a
              href={item.src}
              download
              className="underline underline-offset-4"
            >
              Download example {item.kind.toUpperCase()}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ModelLaunchPreview({ id }: { id: ModelLaunchId }) {
  const page = MODEL_LAUNCH_PAGES[id];
  const [prompt, setPrompt] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [mode, setMode] = useState(
    id === 'magi-2' ? 'Image to video' : 'Image'
  );
  const modes =
    id === 'magi-2'
      ? ['Image to video', 'Text to video']
      : id === 'gpt-image-2-6'
        ? ['Image', 'Edit', 'GIF', 'SVG']
        : ['Image', 'Edit'];
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  };
  const choosePrompt = (text: string, title: string) => {
    setPrompt(text);
    setCopied(false);
    setCopyError(false);
    if (title === 'Animated GIF') setMode('GIF');
    else if (title === 'SVG illustration') setMode('SVG');
    else setMode(modes[0]);
    document.getElementById('model-prompt')?.focus({ preventScroll: true });
    document.getElementById('model-workspace')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
  };
  return (
    <main className="interior-studio studio-model mx-auto w-full max-w-7xl px-5 py-6 sm:px-8 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="text-muted-foreground mb-7 flex items-center gap-2 text-sm"
      >
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/models">Models</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{page.name}</span>
      </nav>
      <header className="mb-7 max-w-4xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
          {page.name}: {page.headline}
        </h1>
        <p className="text-muted-foreground mt-5 max-w-3xl text-base leading-relaxed sm:text-lg">
          {page.intro}
        </p>
        <p className="text-muted-foreground mt-4 text-sm">
          Preview · Availability is shown in the workspace below.
        </p>
      </header>

      {id !== 'nano-banana-3' ? (
        <ModelLaunchWorkspace
          video={id === 'magi-2'}
          example={
            page.examples[0] && {
              src: page.examples[0].poster || page.examples[0].src,
              title: page.examples[0].title,
            }
          }
          prompt={prompt}
          onPromptChange={setPrompt}
        />
      ) : (
        <section
          id="model-workspace"
          aria-labelledby="workspace-heading"
          className="bg-card scroll-mt-24 overflow-hidden rounded-2xl border lg:grid lg:grid-cols-[1.2fr_1fr]"
        >
          <div className="space-y-5 p-5 sm:p-8">
            <h2 id="workspace-heading" className="text-xl font-semibold">
              Prepare your next idea
            </h2>
            <div
              role="group"
              aria-label="Output workflow"
              className="flex flex-wrap gap-2"
            >
              {modes.map((value) => (
                <Button
                  key={value}
                  variant={mode === value ? 'default' : 'outline'}
                  onClick={() => setMode(value)}
                  aria-pressed={mode === value}
                >
                  {value}
                </Button>
              ))}
            </div>
            <label htmlFor="model-prompt" className="block text-sm font-medium">
              Your prompt
            </label>
            <Textarea
              id="model-prompt"
              value={prompt}
              maxLength={15000}
              onChange={(event) => {
                setPrompt(event.target.value);
                setCopied(false);
                setCopyError(false);
              }}
              className="min-h-40 resize-y text-base"
              placeholder="Describe your subject, composition, light and the details to preserve…"
            />
            <div className="flex flex-wrap items-center gap-4">
              <Button onClick={copyPrompt} disabled={!prompt.trim()}>
                {copied ? <Check /> : <Copy />}
                {copied ? 'Copied' : 'Copy prompt'}
              </Button>
              <a
                href="#prompt-ideas"
                className="text-sm underline underline-offset-4"
              >
                Explore prompt ideas
              </a>
            </div>
            <p aria-live="polite" className="text-muted-foreground text-xs">
              {copyError
                ? 'Copy was unavailable. Select the prompt text and copy it manually.'
                : 'Preparing or copying a prompt does not create a task or use credits.'}
            </p>
          </div>
          <aside className="bg-muted/30 flex flex-col justify-center gap-5 border-t p-5 sm:p-8 lg:border-t-0 lg:border-l">
            <span className="w-fit rounded-full border px-3 py-1 text-xs font-medium">
              {id === 'nano-banana-3'
                ? 'Model not confirmed'
                : 'Generation pending verification'}
            </span>
            <h3 className="text-2xl font-semibold">
              {id === 'nano-banana-3'
                ? 'The model name matters.'
                : 'Explore the output first.'}
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              {page.status}
            </p>
            {page.examples.length > 0 ? (
              <a
                href="#model-examples"
                className="w-fit text-sm font-semibold underline underline-offset-4"
              >
                View real examples
              </a>
            ) : (
              <a
                href="https://aistudio.google.com/docs/models"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm underline underline-offset-4"
              >
                Check Google’s model catalogue <ExternalLink size={14} />
              </a>
            )}
          </aside>
        </section>
      )}

      <nav
        aria-label="On this page"
        className="mb-7 flex flex-wrap gap-x-6 gap-y-1 border-y py-2 text-sm font-medium"
      >
        <a
          href="#model-workspace"
          className="text-primary inline-flex min-h-11 items-center"
        >
          Workspace
        </a>
        {page.examples.length > 0 && (
          <a
            href="#model-examples"
            className="inline-flex min-h-11 items-center"
          >
            Examples
          </a>
        )}
        <a href="#prompt-ideas" className="inline-flex min-h-11 items-center">
          Prompt ideas
        </a>
        <a href="#model-guide" className="inline-flex min-h-11 items-center">
          What to check
        </a>
        <a href="#faq-heading" className="inline-flex min-h-11 items-center">
          Questions
        </a>
      </nav>
      {page.examples.length > 0 && (
        <section
          id="model-examples"
          className="scroll-mt-24 py-12 sm:py-16"
          aria-labelledby="examples-heading"
        >
          <div className="mb-7 max-w-3xl">
            <h2
              id="examples-heading"
              className="text-2xl font-semibold sm:text-3xl"
            >
              {page.name} in practice
            </h2>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              Actual model outputs from official demonstrations. These were not
              generated on this website. Examples illustrate capabilities, not a
              guarantee that every prompt will produce the same result.
            </p>
          </div>
          {(['image', 'svg', 'gif', 'video'] as const).map((kind) => {
            const examples = page.examples.filter((item) => item.kind === kind);
            if (!examples.length) return null;
            return (
              <div key={kind} className="mt-9">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b pb-3">
                  <h3 className="text-lg font-semibold">
                    {
                      {
                        image: 'Still images & precise edits',
                        svg: 'Vector details: inspect the SVG',
                        gif: 'Animation: play the loop',
                        video: 'Motion, camera & continuity',
                      }[kind]
                    }
                  </h3>
                  {(kind === 'svg' || kind === 'gif') && (
                    <p className="text-muted-foreground text-xs">
                      Example files · generation in this format is not enabled
                      here
                    </p>
                  )}
                </div>
                <div
                  className={`grid items-start gap-5 md:grid-cols-2 ${kind === 'image' ? 'xl:grid-cols-3' : ''}`}
                >
                  {examples.map((item) => (
                    <Example key={item.id} item={item} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section
        id="prompt-ideas"
        className="scroll-mt-24 border-t py-12"
        aria-labelledby="prompts-heading"
      >
        <h2 id="prompts-heading" className="text-2xl font-semibold sm:text-3xl">
          Start with a clear direction
        </h2>
        <p className="text-muted-foreground mt-3 mb-7">
          Original prompt ideas to adapt. These are separate from the official
          example prompts.
        </p>
        <div className="grid gap-x-10 sm:grid-cols-2">
          {page.prompts.map(([title, text]) => (
            <article key={title} className="border-t py-6">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                {text}
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => choosePrompt(text, title)}
              >
                Use this prompt
              </Button>
            </article>
          ))}
        </div>
      </section>

      <section
        id="model-guide"
        className="grid scroll-mt-24 gap-8 border-t py-10 sm:grid-cols-3"
        aria-label="Plan your creation"
      >
        {(id === 'magi-2'
          ? [
              [
                'Start with one action',
                'Describe the subject’s action and the camera movement separately. A slow push-in and a walking subject are two different instructions; keep both simple for your first draft.',
              ],
              [
                'Review the whole clip',
                'Watch faces, hands and background objects across frames. For dialogue, listen as well as watch: a convincing still frame does not prove continuous motion or synchronized speech.',
              ],
              [
                'Prepare your reference',
                'For image-to-video, use a clear composition with room for movement. Describe what should move and what should remain fixed. The official demos do not guarantee identical results.',
              ],
            ]
          : id === 'gpt-image-2-6'
            ? [
                [
                  'Keep an edit focused',
                  'Name the object to change and the details to preserve. Use the vase reference toggle above to compare the surroundings, not only the replaced object.',
                ],
                [
                  'Choose a useful format',
                  'Still images suit photos; vectors suit scalable graphics; loops show repeating motion. The SVG and GIF files above are examples to inspect, not active output options on this site.',
                ],
                [
                  'Inspect at the right scale',
                  'Zoom the SVG examples and check shapes and lettering. Play the GIF through its ending to inspect the loop. For raster images, check fine text before sharing.',
                ],
              ]
            : [
                [
                  'Write a reusable brief',
                  'Describe your subject, composition, lighting and the details to preserve. Keep model-specific parameters out of the brief until the exact model and its supported settings are confirmed.',
                ],
                [
                  'Separate the edit request',
                  'For an edit, list what changes and what stays: for example, change the backdrop while preserving the product label, shape and proportions. Prepare your own reference image.',
                ],
                [
                  'Check the model identity',
                  'This page does not treat another Nano Banana version as Nano Banana 3. The model catalogue and available-model directory are the places to check before choosing a generation workflow.',
                ],
              ]
        ).map(([title, text]) => (
          <div key={title}>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              {text}
            </p>
          </div>
        ))}
      </section>

      <section aria-labelledby="faq-heading" className="border-t py-12">
        <h2
          id="faq-heading"
          className="mb-6 scroll-mt-24 text-2xl font-semibold"
        >
          Questions about {page.name}
        </h2>
        {page.faqs.map(([question, answer]) => (
          <details key={question} className="border-b py-5">
            <summary className="cursor-pointer font-medium">{question}</summary>
            <p className="text-muted-foreground mt-3 max-w-3xl text-sm leading-relaxed">
              {answer}
            </p>
          </details>
        ))}
      </section>
      <nav
        aria-label="Related tools"
        className="flex flex-wrap gap-5 border-t py-7 text-sm"
      >
        <Link href="/models">Available models</Link>
        <Link href="/prompts">Prompt library</Link>
        <Link href="/ai-product-photo-generator">Product photo tools</Link>
        <Link href="/ai-christmas-photo-generator">
          Christmas photo generator
        </Link>
        <Link href="/pricing">Credits and plans</Link>
      </nav>
    </main>
  );
}
