import { Link } from '@/core/i18n/navigation';
import { TARGET_IMAGE_MODEL_ID } from '@/config/brand';
import { m } from '@/paraglide/messages.js';

export function IdentityReview() {
  return (
    <section
      className="my-10 space-y-5"
      data-content-update="identity-review-20261031"
    >
      <h2 className="text-2xl font-semibold">{m['seo.identity.title']()}</h2>
      <figure>
        <img
          src="/images/seedream55/scenes/capability-character-comic.webp"
          alt={m['seo.identity.alt']()}
          width={1536}
          height={1024}
          loading="lazy"
          decoding="async"
          className="aspect-[3/2] w-full rounded-xl object-contain"
        />
        <figcaption className="text-muted-foreground mt-3 text-sm leading-7">
          {m['seo.identity.disclosure']()}{' '}
          <a href="/evidence/editorial-concepts.json" className="underline">
            {m['nano_site.sources']()}
          </a>
        </figcaption>
      </figure>
      <p className="text-muted-foreground leading-7">
        {m['seo.identity.checks']()}
      </p>
      <pre className="bg-muted/40 rounded-xl p-5 font-sans text-sm leading-7 break-words whitespace-pre-wrap">
        Use the uploaded adult portrait as the only identity reference. Preserve
        face shape, eye spacing, hairline, glasses and visible accessories.
        Change only the setting to a daylight studio and the outfit to a plain
        teal jacket. Match the original pose and camera angle. No lettering,
        logos or extra people.
      </pre>
      <p className="text-muted-foreground leading-7">
        {m['seo.identity.repeat']()}
      </p>
      <Link
        href={
          `/?mode=edit&model=${TARGET_IMAGE_MODEL_ID}&ratio=portrait_4_3&prompt=` +
          encodeURIComponent(
            'Use the uploaded adult portrait as the only identity reference. Preserve face shape, eye spacing, hairline, glasses and visible accessories. Change only the setting to a daylight studio and the outfit to a plain teal jacket. Match the original pose and camera angle. No lettering, logos or extra people.'
          ) +
          '#tool-generator'
        }
        className="text-primary inline-flex min-h-11 items-center underline"
      >
        {m['nano_site.use_prompt']()}
      </Link>
    </section>
  );
}
