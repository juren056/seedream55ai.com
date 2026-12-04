import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  Download,
  Gem,
  ImagePlus,
  Layers,
  Pencil,
  PenTool,
  Plus,
  Settings2,
  ShoppingBag,
  Sparkles,
  Type,
  Users,
  Zap,
} from 'lucide-react';
import { createPortal } from 'react-dom';

import { Link } from '@/core/i18n/navigation';
import {
  prepareBananaGenerator,
  type BananaGeneratorSelection,
} from '@/lib/banana-generator-navigation';
import { homepagePhotoSrcSet } from '@/lib/evidence-preview';
import { focusHomepagePrompt, promptIsBusy } from '@/lib/nov10-ui';
import { ModelBrandTile } from '@/components/creative-visuals';

export type BananaCard = { title: string; body: string };
export type BananaModelCard = BananaCard & {
  id: string;
  name: string;
  references: string;
  outputSize: string;
  credits: string;
  href: string;
  available?: boolean;
};

/** Content stays visible before hydration and when motion is reduced. */
function useCardReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (
      !ref.current ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, revealed };
}

export function BananaHero({
  badge,
  name,
  heading,
  intro,
  start,
}: {
  badge: string;
  name: string;
  heading: string;
  intro: string;
  start: string;
}) {
  const cta = useRef<HTMLAnchorElement>(null);
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const heroCta = cta.current;
    if (!heroCta || !('IntersectionObserver' in window)) return;
    const stops = [
      ...document.querySelectorAll(
        '#tool-generator, .banana-pricing, .banana-footer, [data-nov-closing], .banana-app a[href="#tool-generator"]'
      ),
    ];
    let blocked = false;
    let pastHero = false;
    const update = () => setSticky(pastHero && !blocked && !promptIsBusy());
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === heroCta)
          pastHero =
            !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
        else if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      blocked = visible.size > 0;
      update();
    });
    observer.observe(heroCta);
    stops
      .filter((element) => element !== heroCta)
      .forEach((element) => observer.observe(element));
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);
  return (
    <section className="banana-hero">
      <a className="banana-hero-badge" href="#tool-generator">
        {badge}
      </a>
      <h1>
        <span>{name}</span> {heading}
      </h1>
      <p>{intro}</p>
      <a
        ref={cta}
        href="#tool-generator"
        className="banana-button"
        onClick={focusHomepagePrompt}
      >
        {start}
      </a>
      {sticky &&
        createPortal(
          <div className="nov-sticky-create">
            <a
              className="banana-button"
              href="#tool-generator"
              onClick={focusHomepagePrompt}
            >
              <span className="nov-sticky-create-icon" aria-hidden="true">
                <Sparkles size={19} />
              </span>
              <span className="nov-sticky-create-label">{start}</span>
              <ArrowRight size={19} aria-hidden="true" />
            </a>
          </div>,
          document.body
        )}
    </section>
  );
}

export function BananaIntro({
  title,
  body,
  tags,
  start,
}: {
  title: string;
  body: string;
  tags: string[];
  start: string;
}) {
  return (
    <section className="banana-acid banana-section banana-intro">
      <div className="banana-container">
        <div className="max-w-3xl">
          <ul className="mb-7 flex list-none flex-wrap gap-2">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-black/20 px-3 py-1 text-xs"
              >
                {tag}
              </li>
            ))}
          </ul>
          <h2 className="banana-section-heading">{title}</h2>
          <p className="mt-6 text-lg leading-8">{body}</p>
          <a
            className="banana-button banana-button-ink mt-8"
            href="#tool-generator"
          >
            {start}
          </a>
        </div>
      </div>
    </section>
  );
}

export function BananaSteps({
  eyebrow,
  title,
  intro,
  steps,
  start,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  steps: BananaCard[];
  start: string;
}) {
  const icons = [Pencil, ImagePlus, Settings2, Download];
  const reveal = useCardReveal();
  return (
    <section className="banana-paper banana-section banana-steps-section">
      <div
        className="banana-container banana-card-reveal"
        ref={reveal.ref}
        data-revealed={reveal.revealed}
      >
        <SectionHeading eyebrow={eyebrow} title={title} intro={intro} />
        <ol className="banana-step-grid">
          {steps.map((step, index) => {
            const Icon = icons[index];
            return (
              <li key={step.title} className="banana-step-card">
                <div className="banana-step-topline">
                  <span className="banana-step-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="banana-step-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                {index < steps.length - 1 && (
                  <ArrowRight
                    className="banana-step-connector"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
        <div className="mt-12 text-center">
          <a href="#tool-generator" className="banana-button">
            {start}
          </a>
        </div>
      </div>
    </section>
  );
}

export function BananaModelComparison({
  eyebrow,
  title,
  intro,
  models,
  labels,
  select,
  comparison,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  models: BananaModelCard[];
  labels: {
    best: string;
    references: string;
    outputSize: string;
    credits: string;
    default: string;
  };
  select: string;
  comparison: { title: string; body: string; link: string };
}) {
  const reveal = useCardReveal();
  return (
    <section className="banana-section banana-model-section">
      <div
        className="banana-container banana-card-reveal"
        ref={reveal.ref}
        data-revealed={reveal.revealed}
      >
        <SectionHeading eyebrow={eyebrow} title={title} intro={intro} />
        <div
          className="banana-model-table-wrap mt-12"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <table className="banana-model-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="banana-model-axis">{labels.best}</span>
                </th>
                {models.map((model) => {
                  return (
                    <th
                      key={model.name}
                      scope="col"
                      data-model={model.id}
                      className={
                        model.id === 'seedream-5.5'
                          ? 'banana-model-selected'
                          : ''
                      }
                    >
                      <div className="banana-model-topline">
                        <ModelBrandTile modelId={model.id} />
                        {model.id === 'seedream-5.5' && (
                          <span className="banana-model-default">
                            {labels.default}
                          </span>
                        )}
                      </div>
                      <div className="text-lg font-semibold">{model.name}</div>
                      <p className="text-muted-foreground mt-2 text-xs leading-5 font-normal">
                        {model.title}
                      </p>
                      <Link
                        href={model.href}
                        className="banana-model-pick mt-4 inline-flex min-h-10 items-center gap-1 text-xs font-medium"
                      >
                        {select}
                        <ArrowUpRight className="size-3" />
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{labels.best}</th>
                {models.map((model) => (
                  <td
                    key={model.name}
                    data-model={model.id}
                    className={
                      model.id === 'seedream-5.5' ? 'banana-model-selected' : ''
                    }
                  >
                    {model.body}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">{labels.references}</th>
                {models.map((model) => (
                  <td
                    key={model.name}
                    data-model={model.id}
                    className={
                      model.id === 'seedream-5.5' ? 'banana-model-selected' : ''
                    }
                  >
                    {model.references}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">{labels.credits}</th>
                {models.map((model) => (
                  <td
                    key={model.name}
                    data-model={model.id}
                    className={
                      model.id === 'seedream-5.5' ? 'banana-model-selected' : ''
                    }
                  >
                    {model.credits}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">{labels.outputSize}</th>
                {models.map((model) => (
                  <td
                    key={model.name}
                    data-model={model.id}
                    className={
                      model.id === 'seedream-5.5' ? 'banana-model-selected' : ''
                    }
                  >
                    {model.outputSize}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <Link
          href="/blog/seedream-model-guide"
          className="banana-comparison-link"
        >
          <div className="banana-comparison-visual" aria-hidden="true">
            <span>5.5</span>
            <ArrowLeftRight />
            <span>5.0</span>
          </div>
          <div className="banana-comparison-content">
            <h2>{comparison.title}</h2>
            <p className="text-muted-foreground mt-4 max-w-2xl leading-7">
              {comparison.body}
            </p>
            <span className="text-primary mt-5 inline-flex min-h-10 items-center gap-2 text-sm">
              {comparison.link}
              <ArrowUpRight className="size-4" />
            </span>
          </div>
          <span className="banana-comparison-arrow" aria-hidden="true">
            <ArrowUpRight />
          </span>
        </Link>
      </div>
    </section>
  );
}

export function BananaCapabilities({
  eyebrow,
  title,
  intro,
  items,
  labels,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  items: Array<
    BananaCard & {
      id: string;
      image: string;
      alt: string;
      selection: BananaGeneratorSelection;
      cta?: string;
      comparison?: boolean;
    }
  >;
  labels: {
    useExample: string;
    example: string;
    before: string;
    after: string;
  };
}) {
  return (
    <section className="banana-section banana-section-compact banana-capabilities-section">
      <div className="banana-container">
        <SectionHeading eyebrow={eyebrow} title={title} intro={intro} />
        <ul className="banana-capability-grid">
          {items.map((item) => (
            <li
              key={item.id}
              className={`banana-capability-card banana-capability-card-${item.id}`}
            >
              <article className="banana-capability-article">
                <div className="banana-capability-content">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <button
                    type="button"
                    className="banana-capability-action"
                    aria-label={
                      item.cta || `${labels.useExample}: ${item.title}`
                    }
                    onClick={() => prepareBananaGenerator(item.selection)}
                  >
                    {item.cta || labels.useExample}
                    <ArrowUpRight aria-hidden="true" />
                  </button>
                </div>
                <figure className="banana-capability-artwork">
                  <img
                    src={item.image}
                    data-scenario-id={item.id}
                    srcSet={homepagePhotoSrcSet(item.image)}
                    sizes="(min-width: 1200px) 320px, (min-width: 768px) 45vw, 100vw"
                    alt={item.alt}
                    width={960}
                    height={640}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption className="banana-capability-example-label">
                    {labels.example}
                  </figcaption>
                  {item.comparison && (
                    <div className="banana-capability-pair-labels">
                      <span>{labels.before}</span>
                      <span>{labels.after}</span>
                    </div>
                  )}
                </figure>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BananaUseCases({
  eyebrow,
  title,
  intro,
  items,
  usePromptLabel,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  items: Array<
    BananaCard & {
      image: string;
      alt: string;
      href: string;
      selection: BananaGeneratorSelection;
      cta?: string;
      scenarioId?: string;
    }
  >;
  usePromptLabel: string;
}) {
  const icons = [Gem, PenTool, BookOpen, Camera];
  return (
    <section className="banana-paper banana-section">
      <div className="banana-container">
        <SectionHeading eyebrow={eyebrow} title={title} intro={intro} />
        <ul className="mt-12 grid list-none gap-6 lg:grid-cols-2">
          {items.map((item, index) => {
            const Icon = icons[index];
            return (
              <li key={item.title}>
                <article className="banana-case-card border-border bg-card h-full overflow-hidden rounded-xl border">
                  <Link
                    href={item.href}
                    className="block"
                    onClick={(event) => {
                      event.preventDefault();
                      prepareBananaGenerator(item.selection);
                    }}
                  >
                    <div className="overflow-hidden">
                      <img
                        src={item.image}
                        data-scenario-id={item.scenarioId}
                        srcSet={homepagePhotoSrcSet(item.image)}
                        sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
                        alt={item.alt}
                        width={1280}
                        height={720}
                        loading="lazy"
                        decoding="async"
                        className="aspect-video h-auto w-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <Icon className="mb-4 size-6" aria-hidden="true" />
                      <h3 className="text-lg font-semibold">{item.title}</h3>
                      <p className="text-muted-foreground mt-3 text-sm leading-6">
                        {item.body}
                      </p>
                    </div>
                  </Link>
                  <div className="px-6 pb-6">
                    <button
                      type="button"
                      className="banana-button"
                      onClick={() => prepareBananaGenerator(item.selection)}
                    >
                      {item.cta || usePromptLabel} <span aria-hidden>↗</span>
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function BananaFaq({
  title,
  faqs,
}: {
  title: string;
  faqs: Array<{
    question: string;
    answer: string;
    links?: Array<{ href: string; label: string }>;
  }>;
}) {
  return (
    <section id="faq" className="banana-section">
      <div className="banana-container banana-faq-grid">
        <div>
          <span className="banana-eyebrow">FAQ</span>
          <h2 className="banana-section-heading mt-3">{title}</h2>
        </div>
        <div>
          {faqs.map((faq, index) => (
            <details
              key={faq.question}
              open={index === 0 ? true : undefined}
              className="banana-faq-item group"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-medium md:text-lg">
                <span>{faq.question}</span>
                <Plus
                  aria-hidden="true"
                  className="size-5 shrink-0 transition-transform group-open:rotate-45"
                />
              </summary>
              <p className="text-muted-foreground pb-5 text-sm leading-7">
                {faq.answer}
                {faq.links?.length ? (
                  <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                    {faq.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="text-primary rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </span>
                ) : null}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BananaClosing({
  eyebrow,
  title,
  intro,
  start,
  links,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  start: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <section
      className="banana-acid banana-section text-center"
      data-nov-closing
    >
      <div className="banana-container flex flex-col items-center">
        <span className="text-sm font-medium">{eyebrow}</span>
        <h2 className="banana-section-heading mt-4 max-w-3xl">{title}</h2>
        <p className="mt-6 max-w-xl text-lg leading-8">{intro}</p>
        <a
          href="#tool-generator"
          className="banana-button banana-button-ink mt-8"
        >
          {start}
        </a>
        <nav className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-10 items-center text-sm underline underline-offset-4"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <h2 className="banana-section-heading mt-3 max-w-4xl">{title}</h2>
      {intro && (
        <p className="text-muted-foreground mt-5 max-w-2xl text-base leading-7 md:text-lg">
          {intro}
        </p>
      )}
      {children}
    </div>
  );
}
