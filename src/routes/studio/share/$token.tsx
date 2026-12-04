import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Copy, ExternalLink, Loader2 } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import type { StudioProjectState } from '@/modules/creative-projects/service';
import { apiGet } from '@/lib/api-client';
import { toast } from '@/lib/toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function SharedProjectHome() {
  return (
    <Link
      href="/"
      className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
    >
      {envConfigs.app_name}
    </Link>
  );
}

function SharedStudioProject() {
  const { token } = Route.useParams();
  const query = useQuery({
    queryKey: ['studio-share', token],
    queryFn: () =>
      apiGet<{ title?: string; image?: string; state: StudioProjectState }>(
        `/api/studio/shares/${token}`
      ),
  });
  if (query.isLoading)
    return (
      <div className="mx-auto max-w-5xl p-4 md:p-8">
        <SharedProjectHome />
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="animate-spin" />
        </div>
      </div>
    );
  if (!query.data)
    return (
      <div className="mx-auto max-w-5xl p-4 md:p-8">
        <SharedProjectHome />
        <p className="py-8 text-center">
          This shared project is unavailable or has been revoked.
        </p>
      </div>
    );
  const data = query.data;
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 py-10 md:p-8">
      <SharedProjectHome />
      <div>
        <p className="text-primary text-sm font-semibold">
          Read-only Creative Studio snapshot
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          {data.title || 'Shared project'}
        </h1>
      </div>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardContent className="p-4">
            {data.image ? (
              <img
                src={data.image}
                alt={data.title || 'Shared project'}
                className="mx-auto max-h-[70vh] rounded-lg object-contain"
              />
            ) : (
              <div className="bg-muted flex aspect-square items-center justify-center rounded-lg">
                No preview
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reusable recipe</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm whitespace-pre-wrap">
              {data.state.prompt || 'No prompt was included.'}
            </p>
            <p className="text-muted-foreground text-xs">
              Images are never imported automatically. Add your own references
              after opening Studio.
            </p>
            <Button
              className="w-full"
              variant="outline"
              onClick={() =>
                navigator.clipboard
                  .writeText(data.state.prompt || '')
                  .then(() => toast.success('Prompt copied.'))
              }
            >
              <Copy /> Copy prompt
            </Button>
            <Link
              href="/settings/studio"
              className={buttonVariants({ className: 'w-full' })}
            >
              <ExternalLink /> Open Creative Studio
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export const Route = createFileRoute('/studio/share/$token')({
  component: SharedStudioProject,
  head: () => ({
    meta: [
      { title: 'Shared Creative Studio project' },
      { name: 'robots', content: 'noindex,nofollow,noarchive' },
    ],
  }),
});
