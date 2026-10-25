import { m } from '@/paraglide/messages.js';
import { HomepageShowcaseCarousel } from '@/components/homepage-showcase-carousel';

import '@/styles/homepage-showcase.css';

/** Community inspiration remains separate from controlled named-model tests. */
export function VerifiedExamples() {
  return (
    <HomepageShowcaseCarousel
      siteTests={[]}
      copy={{
        title: m['homepage_showcase.title'](),
        body: m['homepage_showcase.body'](),
        pause: m['homepage_showcase.pause'](),
        play: m['homepage_showcase.play'](),
        previous: m['homepage_showcase.previous'](),
        next: m['homepage_showcase.next'](),
        details: m['homepage_showcase.details'](),
        all: m['homepage_showcase.all'](),
        use: m['evidence.gallery.use'](),
        original: m['evidence.gallery.original'](),
      }}
    />
  );
}
