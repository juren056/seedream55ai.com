import { createFileRoute } from '@tanstack/react-router';

import { nanoSiteRouteOptions } from '@/lib/nano-site-routes';
import { NanoSitePage } from '@/blocks/nano-site';
import { TextEditingGuide } from '@/blocks/text-editing-guide';

const options = nanoSiteRouteOptions('blogText');
export const Route = createFileRoute('/blog/readable-text-in-ai-images')({
  ...options,
  component: () => {
    const data = Route.useLoaderData();
    return (
      <NanoSitePage id="blogText" presentation={data}>
        <TextEditingGuide />
      </NanoSitePage>
    );
  },
});
