import { Link } from '@/core/i18n/navigation';
import { contentLocale } from '@/config/locale/content';
import screenshot from '@/config/workflow-guide-screenshot.json';
import { m } from '@/paraglide/messages.js';

import '@/styles/article-workflow-guide.css';

/** Real UI captures and clearly disclosed site illustrations, not provider test results. */
export function ArticleWorkflowGuide({
  locale,
  compare = false,
}: {
  locale: string;
  compare?: boolean;
}) {
  const options = { locale: contentLocale(locale) };
  if (compare)
    return (
      <section className="article-workflow-guide article-workflow-comparison">
        <h2>{m['guide.visual.compare']({}, options)}</h2>
        <figure>
          <div className="article-comparison-labels">
            <span>{m['guide.visual.input']({}, options)}</span>
            <span>{m['guide.visual.output']({}, options)}</span>
          </div>
          <a
            href="/images/capabilities/serum-pair-20261012.webp"
            target="_blank"
            rel="noreferrer"
          >
            <img
              src="/images/capabilities/serum-pair-20261012.webp"
              width={960}
              height={640}
              alt={m['guide.visual.disclosure']({}, options)}
              loading="lazy"
              decoding="async"
            />
          </a>
          <figcaption>{m['guide.visual.disclosure']({}, options)}</figcaption>
        </figure>
        <p>{m['guide.visual.inspect']({}, options)}</p>
        <blockquote>{m['guide.visual.prompt']({}, options)}</blockquote>
        <Link href="/ai-product-photo-generator">
          {m['guide.visual.action']({}, options)}
        </Link>
      </section>
    );
  const steps = [
    [
      m['guide.visual.step1']({}, options),
      m['guide.visual.body1']({}, options),
    ],
    [
      m['guide.visual.step2']({}, options),
      m['guide.visual.body2']({}, options),
    ],
    [
      m['guide.visual.step3']({}, options),
      m['guide.visual.body3']({}, options),
    ],
  ];
  return (
    <section className="article-workflow-guide">
      <h2>{m['guide.visual.title']({}, options)}</h2>
      <ol className="article-workflow-steps">
        {steps.map(([title, body], index) => (
          <li key={title}>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            <a
              href={screenshot.src}
              target="_blank"
              rel="noreferrer"
              aria-label={m['guide.visual.alt']({}, options)}
            >
              <img
                {...screenshot.steps[index]}
                alt={title}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </a>
          </li>
        ))}
      </ol>
      <p className="article-workflow-note">
        {m['guide.visual.note']({}, options)}
      </p>
    </section>
  );
}
