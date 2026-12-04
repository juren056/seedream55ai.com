import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  esCaseAnswers,
  esComparisonInstructions,
} from '../../src/config/locale/spanish-native-copy';
import {
  formatEditorialDate,
  formatUsdPrice,
  normalizeEditorialDate,
} from '../../src/lib/localized-format';
import { SEEDREAM_IMAGE_PACK } from '../../src/lib/seedream-image-pack';

const messages = Object.fromEntries(
  ['en', 'zh', 'ja', 'es'].map((l) => [
    l,
    JSON.parse(readFileSync(`messages/${l}.json`, 'utf8')),
  ])
);
for (const [locale, items] of Object.entries(messages)) {
  for (const [key, value] of Object.entries(items)) {
    if (key.endsWith('.prompt') || key.endsWith('_prompt')) continue;
    if (locale === 'es')
      assert(
        !/banco de trabajo|palabra de aviso|cuadro de aviso|Cuadro vicenciano|créditoss/i.test(
          value as string
        ),
        `${locale}/${key}`
      );
    if (locale === 'ja')
      assert(
        !/作業台|ワークベンチ|科学的数値|世代クレジット/.test(value as string),
        `${locale}/${key}`
      );
  }
}
assert.equal(messages.ja['prompts.copied'], 'コピーしました');
assert.equal(messages.ja['prompts.close'], '閉じる');
assert.equal(messages.es['settings.generate.compare_clear'], 'Borrar');
assert.equal(messages.es['settings.generate.compare_model'], 'Modelo');
assert.equal(messages.es['settings.generate.seed_random'], 'Semilla aleatoria');
assert.equal(formatUsdPrice(99, 'en'), '$0.99');
assert.match(formatUsdPrice(99, 'es'), /^0,99\s*US\$$/);
assert.match(formatUsdPrice(99, 'ja'), /0\.99/);
assert.match(formatUsdPrice(99, 'zh'), /0\.99/);
const previousTimeZone = process.env.TZ;
process.env.TZ = 'America/Los_Angeles';
assert.equal(normalizeEditorialDate('2026-11-26'), '2026-11-26');
assert.equal(
  normalizeEditorialDate('2026-11-26T13:00:00+09:00'),
  '2026-11-26T04:00:00.000Z'
);
assert.equal(
  formatEditorialDate(normalizeEditorialDate('2026-11-26'), 'en'),
  'Nov 26, 2026'
);
assert.equal(
  formatEditorialDate('2026-11-26', 'es'),
  '26 de noviembre de 2026'
);
assert.equal(formatEditorialDate('2026-11-26', 'ja'), '2026年11月26日');
assert.equal(formatEditorialDate('2026-11-26', 'zh'), '2026年11月26日');
if (previousTimeZone === undefined) delete process.env.TZ;
else process.env.TZ = previousTimeZone;
assert.equal(
  esComparisonInstructions.tryModel('GPT Image 2.5'),
  'Usar este prompt con GPT Image 2.5'
);
assert.equal(
  esComparisonInstructions.docs('Seedream 5.5'),
  'Documentación de Seedream 5.5'
);
assert(
  esCaseAnswers[1].includes('12 créditos') &&
    esCaseAnswers[1].includes('14 créditos')
);
assert.equal(SEEDREAM_IMAGE_PACK.priceInCents, 99);
assert.equal(SEEDREAM_IMAGE_PACK.images, 10);
assert.equal(SEEDREAM_IMAGE_PACK.purchaseLimit, 3);
console.log(
  'PASS: native terminology, dynamic model labels, four-locale USD/date formats and unchanged pack economics.'
);
