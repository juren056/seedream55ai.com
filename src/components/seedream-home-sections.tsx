import type {
  SeedreamHeading,
  SeedreamSectionsProps,
} from '@/types/seedream-home';
import {
  ArrowRight,
  ChevronDown,
  Download,
  ImagePlus,
  PencilLine,
  Sparkles,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';

import '@/styles/seedream-sections.css';

function SectionHeading({
  heading,
  action,
}: {
  heading: SeedreamHeading;
  action?: { href: string; label: string };
}) {
  return (
    <div className="sd-section-heading">
      <div>
        <p className="sd-section-eyebrow">{heading.eyebrow}</p>
        <h2>
          {heading.title.split(/(5\.5)/).map((part, index) =>
            part === '5.5' ? (
              <span className="sd-heading-accent" key={index}>
                {part}
              </span>
            ) : (
              part
            )
          )}
        </h2>
        <p className="sd-section-description">{heading.body}</p>
      </div>
      {action && (
        <Link href={action.href} className="sd-section-more">
          {action.label}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function SeedreamFeatures({
  headings,
  features,
  labels,
  posterCopy,
  onUsePrompt,
}: Pick<
  SeedreamSectionsProps,
  'headings' | 'features' | 'labels' | 'posterCopy' | 'onUsePrompt'
>) {
  return (
    <section id="features" className="sd-features sd-sections-container">
      <SectionHeading heading={headings.features} />
      <div className="sd-feature-list">
        {features.map((feature, index) => (
          <article
            className={`sd-feature sd-feature--${index + 1}`}
            key={feature.title}
          >
            <div className="sd-feature-copy">
              <span className="sd-feature-number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="sd-feature-audience">{feature.audience}</p>
                <h3>{feature.title}</h3>
                <p className="sd-feature-description">{feature.body}</p>
                <button
                  type="button"
                  className="sd-feature-cta"
                  onClick={() =>
                    onUsePrompt({ prompt: feature.prompt, mode: feature.mode })
                  }
                >
                  {feature.cta}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              className={
                index === 1 && posterCopy
                  ? 'sd-feature-media sd-feature-media--poster'
                  : 'sd-feature-media'
              }
              data-images={feature.images.length}
            >
              {feature.images.map((image, imageIndex) => (
                <figure key={`${image}-${imageIndex}`}>
                  <img
                    src={image}
                    alt={feature.alts[imageIndex] || feature.title}
                    loading="lazy"
                    decoding="async"
                    width={640}
                    height={360}
                  />
                  {(index === 0 ||
                    imageIndex === feature.images.length - 1) && (
                    <figcaption>
                      {index === 0 && imageIndex === 0
                        ? labels.original
                        : labels.example}
                    </figcaption>
                  )}
                </figure>
              ))}
              {index === 1 && posterCopy && (
                <div className="sd-coffee-poster-copy">
                  <strong>{posterCopy.headline}</strong>
                  <span>{posterCopy.subheading}</span>
                </div>
              )}
              {index === 0 && (
                <ArrowRight
                  className="sd-feature-comparison-arrow"
                  size={24}
                  aria-hidden="true"
                />
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function SeedreamUseCases({
  headings,
  cases,
  labels,
  onUsePrompt,
}: Pick<
  SeedreamSectionsProps,
  'headings' | 'cases' | 'labels' | 'onUsePrompt'
>) {
  return (
    <section id="use-cases" className="sd-use-cases sd-sections-container">
      <SectionHeading
        heading={headings.cases}
        action={{ href: '/prompts', label: labels.viewMore }}
      />
      <div className="sd-use-case-grid">
        {cases.map((item) => (
          <article className="sd-use-case" key={item.title}>
            <div className="sd-use-case-image">
              <img
                src={item.image}
                alt={item.alt}
                width={640}
                height={240}
                loading="lazy"
                decoding="async"
              />
              <span>{labels.example}</span>
            </div>
            <div className="sd-use-case-copy">
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <button
                type="button"
                onClick={() =>
                  onUsePrompt({ prompt: item.prompt, mode: item.mode })
                }
              >
                {item.cta}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const STEP_ICONS = [PencilLine, ImagePlus, Sparkles, Download];

export function SeedreamSteps({
  headings,
  steps,
  labels,
}: Pick<SeedreamSectionsProps, 'headings' | 'steps' | 'labels'>) {
  return (
    <section id="how-it-works" className="sd-steps sd-sections-container">
      <SectionHeading
        heading={headings.steps}
        action={{ href: '/settings/studio', label: labels.viewMore }}
      />
      <div className="sd-step-grid">
        {steps.map((step, index) => {
          const Icon = STEP_ICONS[index % STEP_ICONS.length];
          return (
            <article key={step.title} className="sd-step">
              <span className="sd-step-icon">
                <Icon size={27} aria-hidden="true" />
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function SeedreamFaq({
  faqs,
  labels,
}: Pick<SeedreamSectionsProps, 'faqs' | 'labels'>) {
  return (
    <section
      id="faq"
      className="sd-faq sd-sections-container"
      aria-labelledby="sd-faq-title"
    >
      <h2 id="sd-faq-title">{labels.faq}</h2>
      <div className="sd-faq-grid">
        {faqs.map((faq) => (
          <details key={faq.question} className="sd-faq-item">
            <summary>
              {faq.question}
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <p>{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export type SeedreamFooterProps = {
  brand: string;
  logo: string;
  tagline: string;
  disclosure: string;
  copyright: string;
  links: Array<{ href: string; label: string }>;
  legalLinks: Array<{ href: string; label: string }>;
};

export function SeedreamFooter({
  brand,
  logo,
  tagline,
  disclosure,
  copyright,
  links,
  legalLinks,
}: SeedreamFooterProps) {
  return (
    <footer className="sd-footer sd-sections-container">
      <div className="sd-footer-brand-area">
        <Link href="/" className="sd-footer-brand">
          <img src={logo} width={34} height={34} alt="" />
          <span>{brand}</span>
        </Link>
        <p>{tagline}</p>
      </div>
      <nav className="sd-footer-nav" aria-label={brand}>
        {links.map((link) => (
          <Link href={link.href} key={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="sd-footer-legal">
        <p>{copyright}</p>
        <nav aria-label={disclosure}>
          {legalLinks.map((link) => (
            <Link href={link.href} key={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="sd-footer-disclosure">{disclosure}</p>
    </footer>
  );
}
