import { Link } from '@/core/i18n/navigation';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { getLocale } from '@/paraglide/runtime.js';

const copy = {
  en: {
    title: 'Seedream 5.5 model example',
    note: 'Published model output, not a generation recorded on this site. The suggested prompt below is adapted for trying a similar composition; results vary.',
    prompt: 'Suggested prompt',
    action: 'Try this composition',
    details:
      'Use 1K as a starting point, then review the live credit quote. Inspect faces, small text and product details in the output. For a transparent asset, check the PNG alpha channel after download.',
    seasonal: 'Make Christmas portraits, pets and cards →',
  },
  zh: {
    title: 'Seedream 5.5 模型示例',
    note: '模型公开成图，并非本站生成记录。下方提示词是用于尝试类似构图的改写版本，实际结果会有差异。',
    prompt: '建议提示词',
    action: '尝试这个构图',
    details:
      '可先选择 1K，并在生成前确认实时积分报价。检查成图中的人脸、小字及商品细节；透明素材下载后还需检查 PNG 的透明通道。',
    seasonal: '',
  },
  ja: {
    title: 'Seedream 5.5 の生成例',
    note: '公開されているモデルの出力例であり、本サイトで生成した記録ではありません。以下のプロンプトは似た構図を試すために書き直したものです。結果は異なります。',
    prompt: '試してみるプロンプト',
    action: 'この構図を試す',
    details:
      'まずは 1K を選び、生成前に表示される必要クレジットを確認してください。顔、細かい文字、商品の形状を確認し、透過素材はダウンロードした PNG のアルファチャンネルも確認してください。',
    seasonal: '',
  },
  es: {
    title: 'Ejemplo del modelo Seedream 5.5',
    note: 'Resultado publicado del modelo, no una generación realizada en este sitio. El prompt se ha adaptado para probar una composición similar; los resultados pueden variar.',
    prompt: 'Prompt sugerido',
    action: 'Probar esta composición',
    details:
      'Empieza con 1K y revisa el coste en créditos antes de generar. Comprueba las caras, el texto pequeño y los detalles del producto. Para imágenes transparentes, verifica el canal alfa del PNG descargado.',
    seasonal: '',
  },
};
export function ModelExampleEvidence({ path }: { path: string }) {
  const locale = getLocale();
  const t = copy[locale as keyof typeof copy] ?? copy.en;
  const portrait = path === '/seedream-5-5-portrait-editor';
  const transparent = path === '/seedream-5-5-transparent-png';
  if (!portrait && !transparent && path !== '/seedream-5-5-product-photo')
    return null;
  const prompt = portrait
    ? 'A candid street portrait of a woman in warm afternoon sunlight, natural skin texture, soft city background, realistic proportions and relaxed expression. No text.'
    : 'An acrylic Christmas display with a red and green vinyl record surrounded by evergreen branches, paper snowflakes and small golden stars. Detailed material textures, clean composition, transparent background.';
  return (
    <section className="bg-card my-8 rounded-2xl border p-5 sm:p-7">
      <h2 className="text-2xl font-semibold">{t.title}</h2>
      <p className="text-muted-foreground mt-3 max-w-3xl text-sm leading-6">
        {t.note}
      </p>
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <img
          src={
            portrait
              ? '/imgs/model-examples/street-portrait.webp'
              : '/imgs/model-examples/christmas-vinyl.webp'
          }
          alt={
            portrait
              ? 'Seedream 5.5 — street portrait'
              : 'Seedream 5.5 — Christmas acrylic display'
          }
          width={portrait ? 1024 : 1024}
          height={portrait ? 682 : 1536}
          loading="lazy"
          className="bg-muted h-80 w-full rounded-xl object-contain"
        />
        <div>
          <h3 className="font-semibold">{t.prompt}</h3>
          <p className="text-muted-foreground mt-3 text-sm leading-7">
            {prompt}
          </p>
          <button
            type="button"
            className="bg-primary text-primary-foreground mt-5 min-h-11 rounded-lg px-4 font-medium"
            onClick={() =>
              prepareBananaGenerator({
                model: 'seedream-5.5',
                mode: 'generate',
                prompt,
                aspectRatio: portrait ? '3:4' : '3:4',
                resolution: '1K',
                outputCount: 1,
                imageUrls: [],
                scene: 'model_example',
                focus: 'prompt',
              })
            }
          >
            {t.action}
          </button>
          <p className="text-muted-foreground mt-5 text-sm leading-6">
            {t.details}
          </p>
        </div>
      </div>
      {locale === 'en' && !transparent && (
        <p className="mt-6">
          <Link
            href="/ai-christmas-photo-generator"
            className="text-primary underline"
          >
            {t.seasonal}
          </Link>
        </p>
      )}
    </section>
  );
}
