import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';

import { MicrosoftClarity } from '../src/components/analytics/microsoft-clarity';

const markup = renderToStaticMarkup(
  <MicrosoftClarity projectId="testproject" />
);
const script = markup.match(/<script[^>]*>([\s\S]*?)<\/script>/)![1];
for (const ready of ['loading', 'complete']) {
  for (const idle of [true, false]) {
    const inserted: Array<{ src?: string; async?: boolean }> = [];
    let onLoad: (() => void) | undefined;
    let queued: (() => void) | undefined;
    const document = {
      readyState: ready,
      head: { appendChild: (element: object) => inserted.push(element) },
      createElement: () => ({}),
    };
    const window: Record<string, unknown> = {
      addEventListener: (
        event: string,
        callback: () => void,
        options: { once?: boolean }
      ) => {
        assert.equal(event, 'load');
        assert.equal(options.once, true);
        onLoad = callback;
      },
      setTimeout: (callback: () => void) => {
        queued = callback;
      },
      ...(idle
        ? {
            requestIdleCallback: (
              callback: () => void,
              options: { timeout: number }
            ) => {
              assert.equal(options.timeout, 2000);
              queued = callback;
            },
          }
        : {}),
    };
    runInNewContext(script, { window, document });
    assert.equal(typeof window.clarity, 'function');
    assert.equal(inserted.length, 0);
    if (ready === 'loading') {
      assert.equal(queued, undefined);
      onLoad!();
    }
    queued!();
    queued!();
    assert.equal(inserted.length, 1);
    assert.equal(inserted[0].src, 'https://www.clarity.ms/tag/testproject');
    assert.equal(Boolean(inserted[0].async), true);
  }
}
assert.equal(
  renderToStaticMarkup(<MicrosoftClarity projectId={'invalid"id'} />),
  ''
);
console.log(
  'Clarity: deferred load, idle fallback, queue, deduplication and invalid-ID checks passed; no network requests.'
);
