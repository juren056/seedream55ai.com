import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Link } from '@/core/i18n/navigation';
import type { BananaNavLink } from '@/components/banana-header';

function FooterBadgeMarquee({ badge }: { badge: ReactNode }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const repeatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    const source = sourceRef.current;
    const repeat = repeatRef.current;
    if (!strip || !source || !repeat) return;

    const measure = () => {
      strip.style.setProperty(
        '--badge-viewport-width',
        `${strip.clientWidth}px`
      );
      strip.style.setProperty(
        '--badge-loop-duration',
        `${source.getBoundingClientRect().width / 30}s`
      );
    };
    const syncRepeat = () => {
      const copy = source.cloneNode(true) as HTMLDivElement;
      // Repeat the rendered visual, never the vendor's initialization target.
      copy
        .querySelectorAll('script, iframe, style')
        .forEach((node) => node.remove());
      copy
        .querySelectorAll('[id], [data-codemarket-widget]')
        .forEach((node) => {
          node.removeAttribute('id');
          node.removeAttribute('data-codemarket-widget');
        });
      copy.querySelectorAll('a, button, [tabindex]').forEach((node) => {
        node.setAttribute('tabindex', '-1');
      });
      repeat.replaceChildren(...Array.from(copy.childNodes));
      measure();
      strip.dataset.loopReady = 'true';
    };
    syncRepeat();
    const mutations = new MutationObserver(syncRepeat);
    mutations.observe(source, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    const sizes = new ResizeObserver(measure);
    sizes.observe(strip);
    sizes.observe(source);
    return () => {
      mutations.disconnect();
      sizes.disconnect();
    };
  }, []);

  return (
    <div ref={stripRef} className="banana-footer-badge-strip">
      <div className="banana-footer-badge-track">
        <div ref={sourceRef} className="banana-footer-badge-sequence">
          {badge}
        </div>
        <div
          ref={repeatRef}
          className="banana-footer-badge-sequence banana-footer-badge-repeat"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function BananaFooter({
  brand,
  logo,
  description,
  contact,
  supportEmail,
  badge,
  columns,
  agentActions,
  agentActionTitle,
  agentActionDescription,
  languageControls,
  copyright,
  disclosure,
  resourceLabels = ['Tools', 'Models', 'Prompts & guides'],
}: {
  brand: string;
  logo: string;
  description: string;
  contact: BananaNavLink;
  supportEmail?: string;
  badge?: ReactNode;
  columns: Array<{ title: string; links: BananaNavLink[] }>;
  agentActions: Array<BananaNavLink & { shortLabel: string }>;
  agentActionTitle: string;
  agentActionDescription: string;
  languageControls: ReactNode;
  copyright: string;
  disclosure: string;
  resourceLabels?: string[];
}) {
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  return (
    <footer className="banana-footer">
      <div className="banana-footer-inner">
        <div className="banana-footer-columns">
          <div className="banana-footer-brand-area">
            <Link href="/" className="banana-footer-brand">
              <img src={logo} alt="" width={36} height={36} />
              <span>{brand}</span>
            </Link>
            <p>{description}</p>
            <Link href={contact.href} className="banana-footer-contact">
              {contact.label}
            </Link>
            {supportEmail && (
              <div>
                <Link
                  href={`mailto:${supportEmail}`}
                  className="banana-footer-contact break-all"
                >
                  {supportEmail}
                </Link>
              </div>
            )}
          </div>
          {columns.map((column, index) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className={
                index === 0
                  ? 'banana-footer-column nov-footer-resources'
                  : 'banana-footer-column'
              }
            >
              <h2>{column.title}</h2>
              {enhanced &&
                index === 0 &&
                resourceLabels.map((label, i) => (
                  <span
                    key={label}
                    aria-hidden="true"
                    className={`nov-footer-label nov-footer-label-${i}`}
                  >
                    {label}
                  </span>
                ))}
              {column.links.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="banana-footer-agent-bar">
          <div>
            <h2>{agentActionTitle}</h2>
            <p>{agentActionDescription}</p>
          </div>
          <div className="banana-footer-agent-actions">
            {agentActions.map((action) => (
              <a
                key={action.label}
                href={action.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={action.label}
                title={action.label}
              >
                <span aria-hidden="true">{action.shortLabel}</span>
              </a>
            ))}
          </div>
        </div>
        <div className="banana-footer-languages">{languageControls}</div>
        <div className="banana-footer-bottom">
          <div>
            <p>{copyright}</p>
            <p>{disclosure}</p>
          </div>
        </div>
        {badge && <FooterBadgeMarquee badge={badge} />}
      </div>
    </footer>
  );
}
