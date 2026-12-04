import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

import { FalProvider } from '../../src/core/ai/fal';
import {
  appendAsset,
  createEmptyStudioState,
} from '../../src/lib/creative-canvas';
import {
  selectEditAsset,
  validateEditMetadata,
} from '../../src/lib/creative-edit-history';
import {
  assertLayerizeReleaseReady,
  editableOcrLines,
  validateLayerInput,
} from '../../src/lib/layer-editor';
import {
  boundedLayerZip,
  buildLayerManifest,
} from '../../src/lib/layer-export';
import { verifyPngAlpha } from '../../src/lib/png-alpha-verification';
import {
  layerPlacement,
  seedream55EditInput,
  seedream55GenerateInput,
  seedream55LayerizeInput,
  seedream55LayerizeOutput,
} from '../../src/lib/seedream55-contract';
import {
  issueGenerationQuote,
  verifyGenerationQuote,
} from '../../src/lib/signed-generation-quote';

async function main() {
  const request = {
    userId: 'fixture-user',
    intent: 'fixture_intent_123456',
    input: {
      model: 'seedream-5.5',
      imageUrls: [
        'https://fixtures.invalid/one.png',
        'https://fixtures.invalid/two.png',
      ],
    },
    secret: 'fixture-only-not-a-real-secret-123456',
    now: 1000,
  };
  const token = await issueGenerationQuote({
    ...request,
    credits: 14,
    version: 'fixture',
  });
  const verified = await verifyGenerationQuote({ ...request, token });
  assert.equal(verified.credits, 14);
  assert.deepEqual(
    await verifyGenerationQuote({ ...request, token }),
    verified
  );
  await assert.rejects(() =>
    verifyGenerationQuote({ ...request, token, userId: 'other-user' })
  );
  await assert.rejects(() =>
    verifyGenerationQuote({ ...request, token, intent: 'different_intent_123' })
  );
  await assert.rejects(() =>
    verifyGenerationQuote({ ...request, token, now: 301000 })
  );
  await assert.rejects(() =>
    verifyGenerationQuote({
      ...request,
      token,
      input: {
        ...request.input,
        imageUrls: [...request.input.imageUrls].reverse(),
      },
    })
  );
  await assert.rejects(() =>
    verifyGenerationQuote({ ...request, token: token.replace(/.$/, 'X') })
  );
  const image = {
    url: 'https://fixtures.invalid/base.png',
    width: 100,
    height: 80,
  };
  assert.throws(() =>
    seedream55EditInput.parse({
      prompt: 'edit',
      image_urls: Array(11).fill(image.url),
    })
  );
  assert.equal(
    seedream55EditInput.parse({
      prompt: 'edit',
      image_urls: Array(10).fill(image.url),
    }).image_urls.length,
    10
  );
  assert.throws(() =>
    seedream55GenerateInput.parse({ prompt: 'x', enable_safety_checker: false })
  );
  assert.throws(() =>
    seedream55GenerateInput.parse({
      prompt: 'x',
      background: 'transparent',
      output_format: 'jpeg',
    })
  );
  assert.throws(() =>
    seedream55GenerateInput.parse({
      prompt: 'x',
      image_size: { width: 100000, height: 100000 },
    })
  );
  assert.throws(() =>
    seedream55LayerizeInput.parse({ image_url: image.url, max_images: 100 })
  );
  assert.throws(() =>
    seedream55LayerizeInput.parse({
      image_url: 'data:image/png;base64,AA==',
      max_images: 6,
    })
  );
  const bbox = { absolute: [10, 20, 60, 40], normalized: [100, 250, 600, 500] };
  const payload = {
    images: [image, { ...image, url: 'https://fixtures.invalid/text.png' }],
    layers: [
      { image, z_index: 0, bounding_box: null },
      {
        image: { ...image, url: 'https://fixtures.invalid/text.png' },
        z_index: 1,
        bounding_box: bbox,
        text_recognition: {
          text: 'First\nSecond',
          lines: [
            {
              bounding_box: bbox,
              runs: [
                {
                  text: 'First',
                  style: {
                    foreground_color: '#FFFFFF',
                    similar_font_family: 'unknown',
                    bold: true,
                  },
                },
              ],
            },
            {
              bounding_box: bbox,
              runs: [{ text: 'Second', style: { italic: true } }],
            },
          ],
        },
      },
    ],
  };
  const parsed = seedream55LayerizeOutput.parse(payload);
  assert.equal(editableOcrLines(parsed.layers[1], image).length, 2);
  assert.equal(
    editableOcrLines(parsed.layers[1], image)[0].fontFamily,
    'sans-serif'
  );
  assert.equal(editableOcrLines(parsed.layers[0], image).length, 0);
  assert.throws(() =>
    assertLayerizeReleaseReady({ enabled: true, verified: true })
  );
  assert.throws(() =>
    validateLayerInput(31 * 1024 * 1024, 1024, 1024, 'image/png')
  );
  validateLayerInput(1024, 1024, 1024, 'image/png');
  let project = createEmptyStudioState();
  for (let round = 0; round < 6; round++)
    project = appendAsset(project, {
      parentAssetId: project.selectedAssetId,
      url: image.url,
      operation: 'fixture-edit',
      sourceTaskId: `fixture-${round}`,
    });
  const originalTip = project.selectedAssetId;
  project = selectEditAsset(project, project.assets[2].id, true);
  for (let round = 0; round < 2; round++)
    project = appendAsset(project, {
      parentAssetId: project.selectedAssetId,
      url: image.url,
      operation: 'fixture-branch',
      sourceTaskId: `branch-${round}`,
    });
  validateEditMetadata(project);
  assert.equal(project.assets.length, 8);
  assert.ok(project.assets.some((asset) => asset.id === originalTip));
  assert.equal(
    selectEditAsset(project, originalTip!).selectedAssetId,
    originalTip
  );
  assert.throws(() => selectEditAsset(project, 'another-project-asset'));
  const restored = JSON.parse(JSON.stringify(project));
  validateEditMetadata(restored);
  assert.equal(restored.selectedAssetId, project.selectedAssetId);
  assert.equal(
    restored.assets.at(-1).parentAssetId,
    project.assets.at(-1)?.parentAssetId
  );
  assert.deepEqual(layerPlacement(parsed.layers[1], image), {
    x: 10,
    y: 20,
    width: 50,
    height: 20,
  });
  assert.equal(
    layerPlacement(parsed.layers[1], { width: 20, height: 10 }),
    null
  );
  assert.equal(layerPlacement(parsed.layers[1], {}), null);
  const provider = new FalProvider({
    apiKey: 'fixture-only',
    customStorage: true,
    saveFiles: async (files) =>
      files.map((file, index) => ({
        ...file,
        url: `https://owned.invalid/${index}.png`,
      })),
  });
  const normalized = await provider.normalizeWebhookPayload(payload);
  assert.equal(
    normalized.taskInfo?.layers?.[1].image.url,
    'https://owned.invalid/1.png'
  );
  assert.deepEqual(
    normalized.taskInfo?.layers?.[1].text_recognition,
    payload.layers[1].text_recognition
  );
  assert.equal(
    normalized.taskResult.layers[1].image.url,
    payload.layers[1].image.url
  );
  const rgba = Buffer.from([10, 20, 30, 0, 40, 50, 60, 128, 70, 80, 90, 255]);
  const png = await sharp(rgba, { raw: { width: 3, height: 1, channels: 4 } })
    .png()
    .toBuffer();
  const alpha = await verifyPngAlpha(png);
  assert.equal(alpha.transparentPixels, 1);
  assert.equal(alpha.semiTransparentPixels, 1);
  assert.equal(alpha.verified, true);
  const opaque = await sharp({
    create: { width: 2, height: 2, channels: 4, background: '#ffffff' },
  })
    .png()
    .toBuffer();
  assert.equal((await verifyPngAlpha(opaque)).verified, false);
  await assert.rejects(() => verifyPngAlpha(new Uint8Array([1, 2, 3])));
  await assert.rejects(() => verifyPngAlpha(png.subarray(0, png.length - 15)));
  const broken = new Uint8Array(png);
  broken[29] ^= 1;
  await assert.rejects(() => verifyPngAlpha(broken));
  const zip = boundedLayerZip([
    { name: 'layers/layer-0.png', bytes: png },
    { name: 'layers/layer-1.png', bytes: opaque },
    { name: 'composite.png', bytes: opaque },
    {
      name: 'manifest.json',
      bytes: new TextEncoder().encode(
        JSON.stringify({
          ...buildLayerManifest(parsed.layers),
          evidence: 'fixture-only',
        })
      ),
    },
    {
      name: 'ocr.json',
      bytes: new TextEncoder().encode(
        JSON.stringify(parsed.layers[1].text_recognition)
      ),
    },
  ]);
  writeFileSync(
    '.artifacts/seedream55-v2/layer-fixture.zip',
    new Uint8Array(await zip.arrayBuffer())
  );
  assert.throws(() => boundedLayerZip([{ name: '../escape.png', bytes: png }]));
  assert.throws(() =>
    boundedLayerZip(Array(21).fill({ name: 'a.png', bytes: png }))
  );
  console.log(
    'PASS: Seedream v2 contract, limits, safety, coordinates, OCR preservation, durable URL mapping and decoded alpha fixtures. No paid API requests.'
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
