import { definePlugin } from 'nitro';

import { annualCronSignature } from '../../src/lib/annual-cron-auth';

export default definePlugin((app) => {
  app.hooks.hook('cloudflare:scheduled', async (event) => {
    if (event.controller.cron !== '* * * * *') return;
    const env = event.env as Record<string, unknown>;
    if (typeof env.AUTH_SECRET !== 'string' || !env.AUTH_SECRET)
      throw new Error('Image queue scheduler is missing authentication');
    const time = String(Date.now());
    // Dispatch internally; neither the key nor a browser session crosses the network.
    const request = Object.assign(
      new Request('https://seedream55ai.com/api/internal/annual-credits', {
        method: 'POST',
        headers: {
          'x-image-queue': '1',
          'x-annual-time': time,
          'x-annual-signature': await annualCronSignature(
            env.AUTH_SECRET,
            time
          ),
        },
      }),
      {
        runtime: {
          name: 'cloudflare',
          cloudflare: { env: event.env, context: event.context },
        },
        waitUntil: event.context.waitUntil.bind(event.context),
      }
    );
    const response = await app.fetch(request);
    if (!response.ok)
      throw new Error(`Image queue scheduler failed (${response.status})`);
  });
});
