import assert from 'node:assert/strict';

import {
  CREATIVE_PRICING_VERSION,
  parameterUnitCredits,
} from '../../src/config/creative-pricing';
import {
  SELECTABLE_CREATIVE_MODELS,
  validateCreativeRequest,
} from '../../src/config/creative-studio';
import {
  getAdditionalMembershipProducts,
  getPricingProduct,
  isRetiredPricingProduct,
  listPricingProducts,
} from '../../src/config/pricing';
import { pricingInput } from '../../src/lib/generation-quote';
import {
  imageDimensions,
  readImageDimensions,
} from '../../src/lib/image-dimensions';
import {
  assertConfirmedQuote,
  priceCreativeRequest,
} from '../../src/modules/images/pricing';

async function main() {
  const quote = (model: string, extra: Record<string, unknown> = {}) =>
    validateCreativeRequest({
      model,
      operation: 'generate',
      prompt: 'A ceramic cup',
      ...extra,
    });
  for (const model of ['seedream-5.5', 'seedream-5-pro']) {
    for (const [size, generate, edit] of [
      ['auto_1K', 12, 14],
      ['auto_1.5K', 12, 14],
      ['auto_2K', 24, 26],
      ['square_hd', 12, 14],
    ] as const) {
      assert.equal(quote(model, { size }).credits, generate);
      const refs = Array.from(
        { length: 10 },
        (_, i) => `https://seedream55ai.com/images/${i}.png`
      );
      assert.equal(
        quote(model, { size, operation: 'edit', imageUrls: refs.slice(0, 1) })
          .credits,
        edit
      );
      assert.equal(
        quote(model, { size, operation: 'edit', imageUrls: refs }).credits,
        edit + 9
      );
      assert.throws(
        () =>
          quote(model, {
            size,
            operation: 'edit',
            imageUrls: [...refs, refs[0]],
          }),
        /at most 10/
      );
    }
  }
  for (const [model, cost] of [
    ['seedream-5-flash', 4],
    ['seedream-5-lite', 5],
    ['seedream-4.5', 6],
    ['seedream-4', 4],
    ['seedream-3', 4],
    ['nano-banana-2', 12],
    ['nano-banana-pro', 24],
  ] as const)
    assert.equal(quote(model).credits, cost);
  for (const model of ['nano-banana-2.1', 'nano-banana-2-lite']) {
    assert(
      quote(model, { prompt: 'x'.repeat(4001) }).credits > quote(model).credits
    );
    assert(
      quote(model, {
        operation: 'edit',
        imageUrls: ['https://seedream55ai.com/images/1.png'],
      }).credits > quote(model).credits
    );
    assert.equal(
      quote(model, { outputCount: 4 }).credits,
      quote(model).credits * 4
    );
  }
  for (const model of ['gpt-image-2.5-flare', 'gpt-image-2.5-sunburst']) {
    assert.equal(quote(model, { quality: 'low' }).credits, 8);
    assert.equal(quote(model, { quality: 'max' }).credits, 64);
    assert.equal(quote(model, { quality: 'auto', size: 'auto' }).credits, 256);
    assert.equal(
      quote(model, {
        quality: 'high',
        operation: 'edit',
        imageUrls: ['https://seedream55ai.com/images/1.png'],
      }).credits,
      24
    );
    assert.throws(
      () => quote(model, { quality: 'invented' }),
      /Unsupported quality/
    );
  }
  for (const model of SELECTABLE_CREATIVE_MODELS) {
    assert(quote(model.id).credits > 0);
    assert(Number.isSafeInteger(quote(model.id).credits));
  }
  assert.equal(getPricingProduct('credits_flex')?.credits, 600);
  assert.equal(getPricingProduct('credits_power')?.credits, 1500);
  assert.equal(getPricingProduct('credits_flex_v2')?.credits, 450);
  assert.equal(getPricingProduct('credits_power_v2')?.credits, 1200);
  assert(isRetiredPricingProduct('credits_flex'));
  assert(
    !listPricingProducts().some((p) => isRetiredPricingProduct(p.productId))
  );
  for (const tier of ['starter', 'creator', 'pro']) {
    assert.equal(getPricingProduct(tier + '_yearly'), null);
    assert.equal(
      getPricingProduct(tier + '_yearly_v2')?.creditSchedule?.installments,
      12
    );
    const monthly = getAdditionalMembershipProducts(`${tier}_monthly`)!;
    const annual = getAdditionalMembershipProducts(`${tier}_yearly_v2`)!;
    const prepaid = getAdditionalMembershipProducts(`${tier}_prepaid_monthly`)!;
    assert.equal(monthly.length, 2);
    for (const [index, product] of monthly.entries()) {
      assert.equal(getPricingProduct(product.productId), product);
      assert.equal(product.plan?.interval, 'month');
      assert.deepEqual(product.paymentMethodTypes, ['card']);
      assert.equal(getPricingProduct(annual[index].productId), annual[index]);
      assert.equal(annual[index].plan?.interval, 'year');
      assert.equal(
        annual[index].creditSchedule?.monthlyCredits,
        product.credits
      );
      assert.equal(annual[index].creditSchedule?.installments, 12);
      assert(annual[index].priceInCents < product.priceInCents * 12);
      assert.equal(getPricingProduct(prepaid[index].productId), prepaid[index]);
      assert.equal(prepaid[index].priceInCents, product.priceInCents);
      assert.equal(prepaid[index].credits, product.credits);
      assert.equal(prepaid[index].membership?.durationMonths, 1);
      assert.deepEqual(prepaid[index].paymentMethodTypes, ['alipay']);
    }
  }
  assert.equal(listPricingProducts().length, 30);
  assert.deepEqual(
    ['starter', 'creator', 'pro'].map(
      (t) => getPricingProduct(t + '_monthly')?.credits
    ),
    [400, 1100, 2800]
  );
  assert.throws(
    () => assertConfirmedQuote(8, CREATIVE_PRICING_VERSION, 12),
    /quote changed/
  );
  assert.throws(() => assertConfirmedQuote(12, 'old', 12), /quote changed/);
  assertConfirmedQuote(12, CREATIVE_PRICING_VERSION, 12);
  const png = new Uint8Array(24);
  const view = new DataView(png.buffer);
  view.setUint32(0, 0x89504e47);
  view.setUint32(4, 0x0d0a1a0a);
  view.setUint32(16, 2048);
  view.setUint32(20, 1024);
  assert.deepEqual(imageDimensions(png), { width: 2048, height: 1024 });
  const stream = () =>
    new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(png);
        c.close();
      },
    });
  assert.deepEqual(await readImageDimensions(stream()), {
    width: 2048,
    height: 1024,
  });
  const runtime = globalThis as typeof globalThis & { __CF_ENV__?: unknown };
  const previous = runtime.__CF_ENV__;
  runtime.__CF_ENV__ = {
    ASSETS: { fetch: async () => new Response(stream()) },
  };
  try {
    const measured = await priceCreativeRequest({
      model: 'flux-2-pro',
      operation: 'edit',
      prompt: 'Change the scene',
      imageUrls: ['https://seedream55ai.com/images/test.png'],
    });
    assert.equal(measured.request.credits, 9); // ceil(4.5 + 2 input MP * 2.25)
    assert.deepEqual(measured.inputMegapixels, [2]);
    for (const url of [
      'https://127.0.0.1/test.png',
      'https://example.com/test.png',
      'https://fal.media.evil.example/test.png',
      'https://user:password@fal.media/test.png',
    ])
      await assert.rejects(
        priceCreativeRequest({
          model: 'flux-2-pro',
          operation: 'edit',
          prompt: 'Edit',
          imageUrls: [url],
        }),
        /Upload this reference/
      );
  } finally {
    runtime.__CF_ENV__ = previous;
  }
  assert.equal(
    parameterUnitCredits('flux-2-pro', 'generate', 5, undefined, {
      referenceMegapixels: [],
    }),
    5
  );
  assert.deepEqual(
    pricingInput('/api/images/generate', {
      prompt: 'Cup',
      options: { image_size: 'square_hd' },
    }),
    {
      model: 'flux-2-pro',
      operation: 'generate',
      prompt: 'Cup',
      size: 'square_hd',
      imageUrls: [],
    }
  );
  console.log(
    'PASS pricing v2: tier boundaries, references, quality, prompt budgets, batches, legacy/new products, annual gate, server quote validation, measured pixels and SSRF rejection. No paid calls or customer mutations.'
  );
}
void main();
