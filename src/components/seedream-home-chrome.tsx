import { useEffect, useState, type ReactNode } from 'react';
import {
  Boxes,
  Crown,
  Dices,
  Gem,
  Layers,
  Menu,
  Pause,
  Play,
  X,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';

type NavItem = { href: string; label: string };

export function SeedreamHeader({
  brand,
  logo,
  links,
  actions,
  mobileLinks = [],
  labels,
}: {
  brand: string;
  logo: string;
  links: NavItem[];
  actions: ReactNode;
  mobileLinks?: NavItem[];
  labels: { navigation: string; open: string; close: string };
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sd-header">
      <div className="sd-header__inner">
        <Link href="/" className="seedream-brand">
          <img src={logo} width={34} height={34} alt="" />
          <span>{brand}</span>
        </Link>
        <nav className="sd-header__nav" aria-label={labels.navigation}>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.href === '/settings/studio' ? 'sd-studio-link' : undefined
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="sd-header__actions">{actions}</div>
        <button
          type="button"
          className="sd-menu-toggle sd-icon-button"
          aria-expanded={open}
          aria-controls="sd-mobile-nav"
          aria-label={open ? labels.close : labels.open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav
          id="sd-mobile-nav"
          className="sd-mobile-nav"
          aria-label={labels.navigation}
        >
          {[...links, ...mobileLinks].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SeedreamHero({
  brand,
  title,
  eyebrow,
  intro,
  description,
  notice,
  images,
  labels,
}: {
  brand: string;
  title: string;
  eyebrow: string;
  intro: string;
  description: string;
  notice: string;
  images: Array<{ src: string; alt: string }>;
  labels: { pause: string; play: string };
}) {
  const [frame, setFrame] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (paused || hovered || media.matches) return;
    const interval = window.setInterval(() => {
      if (!document.hidden && !media.matches)
        setFrame((value) => (value + 1) % Math.max(1, images.length));
    }, 4800);
    return () => window.clearInterval(interval);
  }, [hovered, images.length, paused]);
  return (
    <section
      className="sd-hero"
      aria-labelledby="sd-home-title"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setHovered(false);
      }}
    >
      {['left', 'right'].map((side, offset) => (
        <div
          className={`sd-hero__wall sd-hero__wall--${side}`}
          aria-hidden="true"
          key={side}
        >
          {Array.from({ length: 9 }, (_, i) => (
            <div className="sd-hero__photo" key={i}>
              <img
                src={images[(frame + i + offset * 3) % images.length].src}
                alt=""
                width={420}
                height={280}
                loading={i < 2 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
          ))}
        </div>
      ))}
      <div className="sd-hero__copy">
        <p className="sd-hero__eyebrow">{eyebrow}</p>
        <h1 id="sd-home-title">
          <span>
            {brand.split(' 5.5')[0]} <em>5.5</em>
          </span>
          <strong>{title}</strong>
        </h1>
        <p className="sd-hero__intro">{intro}</p>
        <p className="sd-hero__description">{description}</p>
        <p className="sd-hero__notice">{notice}</p>
      </div>
      <button
        type="button"
        className="sd-hero__pause sd-icon-button"
        aria-label={paused ? labels.play : labels.pause}
        aria-pressed={paused}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={13} /> : <Pause size={13} />}
      </button>
    </section>
  );
}

type PreviewPlan = {
  name: string;
  action: string;
  price: string;
  credits: string;
  features: string[];
  popular?: boolean;
};
export function SeedreamPricing({
  title,
  body,
  preview,
  monthly,
  yearly,
  savings,
  unavailable,
  creditTitle,
  creditBody,
  packsLabel,
  catalogLabel,
  credits,
  popular,
  plans,
  packs,
  freeAction,
}: {
  title: string;
  body: string;
  preview: string;
  monthly: string;
  yearly: string;
  savings: string;
  unavailable: string;
  creditTitle: string;
  creditBody: string;
  packsLabel: string;
  catalogLabel: string;
  credits: string;
  popular: string;
  plans: PreviewPlan[];
  packs: Array<{ name: string; price: string; credits: string }>;
  freeAction: string;
}) {
  return (
    <section
      id="pricing"
      className="sd-pricing sd-container"
      aria-labelledby="sd-pricing-title"
    >
      <div className="sd-section-heading">
        <div>
          <h2 id="sd-pricing-title">{title}</h2>
          <p>{body}</p>
        </div>
        <div className="sd-pricing__switch">
          <span aria-current="true">{monthly}</span>
          <span title={unavailable}>{yearly}</span>
          <span className="sd-pricing__saving" title={unavailable}>
            {savings}
          </span>
          <a href="#credit-packs">{packsLabel}</a>
        </div>
      </div>
      <p className="sd-pricing__notice" role="note">
        {preview} <Link href="/pricing">{catalogLabel}</Link>
      </p>
      <div className="sd-pricing__grid">
        {plans.map((plan, index) => (
          <article
            key={plan.name}
            className={`sd-plan ${plan.popular ? 'sd-plan--popular' : ''}`}
          >
            {plan.popular && <span className="sd-plan__badge">{popular}</span>}
            <h3>
              <span className="sd-plan__gem" aria-hidden="true">
                {index === 2 ? (
                  <Crown />
                ) : index === 3 ? (
                  <Gem />
                ) : (
                  <svg viewBox="0 0 30 30" fill="none">
                    <path
                      d="m15 2 12 7v14l-12 6L3 23V9L15 2Zm0 0v27M3 9l24 14M27 9 3 23M3 9l12 7 12-7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                )}
              </span>
              {plan.name}
            </h3>
            <p className="sd-plan__price">
              <strong>{plan.price}</strong>
              <span>{plan.credits}</span>
            </p>
            <ul>
              {plan.features.map((feature) => (
                <li key={feature}>
                  <span aria-hidden="true">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
            {index === 0 ? (
              <Link
                href="/sign-up?callbackUrl=%2F%23tool-generator"
                className="sd-plan__action"
              >
                {freeAction}
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="sd-plan__action"
                title={unavailable}
              >
                {plan.action}
              </button>
            )}
          </article>
        ))}
      </div>
      <div id="credit-packs" className="sd-packs">
        <h3>{creditTitle}</h3>
        <p>{creditBody}</p>
        <div className="sd-packs__grid">
          {packs.map((pack, i) => (
            <button
              type="button"
              key={pack.name}
              disabled
              title={unavailable}
              className={`sd-pack sd-pack--${i}`}
            >
              {i === 0 ? (
                <Layers aria-hidden="true" />
              ) : i === 1 ? (
                <Dices aria-hidden="true" />
              ) : (
                <Boxes aria-hidden="true" />
              )}
              <span>
                <strong>{pack.name}</strong>
                <b>{pack.price}</b>
                <small>
                  {pack.credits} {credits}
                </small>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
