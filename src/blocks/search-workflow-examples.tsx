import { Link } from '@/core/i18n/navigation';
import { getLocale } from '@/paraglide/runtime.js';

const assetRoot = '/images/seedream55/workflow-examples';
const launchAssets = '/images/seedream55/launch-v2';
const sectionClass = 'mx-auto w-full max-w-5xl space-y-4 px-5 py-8';

export function PixelArtGridExample() {
  if (getLocale() !== 'zh') return null;

  return (
    <section className={sectionClass}>
      <h2 className="text-2xl font-semibold">
        从有轨电车草图到 32×32 像素素材
      </h2>
      <figure className="space-y-3">
        <img
          src={`${assetRoot}/tram-sprite-preview.png`}
          width={384}
          height={384}
          loading="lazy"
          alt="32 像素橙色有轨电车在蓝色夜景中，以最近邻放大显示"
          className="w-full max-w-72 rounded-lg"
        />
        <figcaption>
          这是手工绘制的网格参考。预览用最近邻放大，方便检查轮廓和像素边缘。{' '}
          <a
            className="underline"
            href={`${assetRoot}/tram-sprite-32.png`}
            download
          >
            下载 32×32 原图
          </a>
        </figcaption>
      </figure>
      <p>
        把原图或放大图作为参考，要求 Seedream
        保留橙色车身、蓝色夜景和两个车轮，限制色板，并避免抗锯齿和渐变。生成结果可以有像素画风格。需要游戏素材时，用像素编辑器整理到目标网格，再以
        100% 大小检查车轮是否可辨认。
      </p>
      <Link className="text-primary underline" href="/tools">
        查看 Seedream 图片工具
      </Link>
    </section>
  );
}

export function MatchaColorExample() {
  const locale = getLocale();
  if (locale !== 'en' && locale !== 'zh') return null;
  const zh = locale === 'zh';
  const images = [
    {
      file: 'white-balance-green-cast.webp',
      caption: zh
        ? '输入 · 人为叠加的绿色偏色'
        : 'Input · simulated green cast',
    },
    {
      file: 'white-balance-reference.webp',
      caption: zh
        ? '对照 · 加偏色前的原图'
        : 'Reference · original colors before the cast',
    },
  ];

  return (
    <section className={sectionClass}>
      <h2 className="text-2xl font-semibold">
        {zh
          ? '用人像检查绿色偏色'
          : 'Use a portrait to check green-cast correction'}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {images.map(({ file, caption }) => (
          <figure key={file} className="space-y-2">
            <img
              className="rounded-lg"
              src={`${assetRoot}/${file}`}
              width={720}
              height={480}
              loading="lazy"
              alt={caption}
            />
            <figcaption className="text-sm">{caption}</figcaption>
          </figure>
        ))}
      </div>
      <p>
        {zh
          ? '这是用同一张站内人像制作的校色练习。下载或保存左图后上传。检查肤色和灰色区域是否回到自然色调，同时确认构图、人物和小细节保持一致。右图是原图对照，用来判断偏色修正的方向。强滤镜如果抹掉了原有色彩，工具只能估计。'
          : 'This exercise uses the same Seedream editorial portrait in both panels. Save and upload the green-cast input, then compare skin and neutral areas against the original reference. Check that composition and fine details still match. The reference is the original before the simulated cast was applied. Colors lost to a strong filter can only be estimated.'}
      </p>
      <Link
        className="text-primary underline"
        href="/seedream-5-5-portrait-editor"
      >
        {zh
          ? '查看 Seedream 人像编辑流程'
          : 'Explore the Seedream portrait editing workflow'}
      </Link>
    </section>
  );
}

export function BackgroundCutoutExample() {
  const locale = getLocale();
  if (locale !== 'en' && locale !== 'zh') return null;
  const zh = locale === 'zh';

  return (
    <section className={sectionClass}>
      <h2 className="text-2xl font-semibold">
        {zh
          ? '用玻璃锦鲤检查 PNG 抠图边缘'
          : 'Check a PNG cutout on contrasting backgrounds'}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <figure className="space-y-2">
          <img
            className="rounded-lg"
            src={`${assetRoot}/cutout-on-solid.webp`}
            width={720}
            height={480}
            loading="lazy"
            alt={
              zh
                ? '叠加在蓝灰色背景上的玻璃锦鲤'
                : 'Glass koi flattened onto a blue-gray background'
            }
          />
          <figcaption className="text-sm">
            {zh
              ? '练习输入 · 已合成到纯色背景'
              : 'Practice input · composited on a solid background'}
          </figcaption>
        </figure>
        <figure className="space-y-2">
          <img
            className="rounded-lg bg-slate-900"
            src={`${launchAssets}/alpha.png`}
            width={960}
            height={640}
            loading="lazy"
            alt={
              zh
                ? '在深色底上查看带透明通道的锦鲤 PNG'
                : 'Reference glass koi PNG displayed against a dark background'
            }
          />
          <figcaption className="text-sm">
            {zh
              ? '参考素材 · 原始透明 PNG'
              : 'Reference asset · original transparent PNG'}
          </figcaption>
        </figure>
      </div>
      <p>
        {zh
          ? '保存左图作为练习输入。将抠出的 PNG 分别放在浅色和深色背景上，放大检查鱼鳍旁的色边与缺口。右侧是制作输入图时使用的原始透明素材。玻璃上的颜色可能已经和背景混合，抠图后仍可能需要手工修边。'
          : 'Save the flattened image as a practice input. Place the resulting PNG on a light and a dark background and zoom in to check for colored halos or missing fin details. The reference is the transparent asset used to make the practice input. The original background color can show through glass, so some edges may require manual cleanup.'}
      </p>
      <Link
        className="text-primary underline"
        href="/seedream-5-5-transparent-png"
      >
        {zh
          ? '从提示词生成透明 PNG'
          : 'Generate a transparent PNG from a prompt'}
      </Link>
    </section>
  );
}

export function UpscaleExportExample() {
  if (getLocale() !== 'en') return null;

  return (
    <section className={sectionClass}>
      <h2 className="text-2xl font-semibold">
        Choose 2× or 4× for your target export
      </h2>
      <p>
        Use this 960 × 640 product photo as a practice input. At 2× the target
        dimensions are 1,920 × 1,280, and at 4× they are 3,840 × 2,560. Start
        with the smallest option that meets your destination’s size requirement.
      </p>
      <img
        className="w-full max-w-sm rounded-lg"
        src={`${launchAssets}/listing.webp`}
        width={960}
        height={640}
        loading="lazy"
        alt="Keycap product photo on white with fine edges to inspect after upscaling"
      />
      <p>
        Review the export at 100% zoom. Compare keycap edges and lettering
        against the input, since upscaling may introduce halos or invent fine
        detail. See the{' '}
        <Link
          className="text-primary underline"
          href="/blog/image-export-resolution"
        >
          image export resolution guide
        </Link>{' '}
        for sizing and file format choices.
      </p>
    </section>
  );
}

const exportCopy = {
  en: {
    title: 'Work through a 960 × 640 product image',
    intro:
      'This downloadable editorial sample is 960 × 640 pixels. Use it to check the sizing calculation before spending credits on an upscale. The dimensions below are targets, not measured AI output.',
    alt: 'Keycap product image used for the export sizing exercise',
    download: 'Open the 960 × 640 source image',
    rows: ['Original', '2× target', '4× target'],
    note: 'A square crop of the original can retain at most 640 × 640 pixels. For a 1,200 × 1,200 square delivery, crop first, then choose a supported upscale large enough for that target. Check the downloaded dimensions and lettering at 100% zoom; a larger file does not guarantee accurate new detail.',
    tools: 'Continue with the right tool',
    background: 'Remove a background for a transparent PNG',
    upscale: 'Upscale an image that is too small',
    pixel: 'Prepare pixel art on a fixed grid',
    color: 'Correct a green color cast before export',
  },
  zh: {
    title: '用一张 960 × 640 商品图计算导出尺寸',
    intro:
      '这张可下载的编辑示例图为 960 × 640 像素。先用它计算目标尺寸，再决定是否消耗积分放大。下面列的是目标尺寸，并非实测的 AI 输出。',
    alt: '用于计算导出尺寸的键帽商品示例图',
    download: '打开 960 × 640 原图',
    rows: ['原图', '2 倍目标', '4 倍目标'],
    note: '原图裁成正方形，最多保留 640 × 640 像素。如果需要交付 1,200 × 1,200 方图，先裁切，再选择能达到目标尺寸的受支持放大选项。下载后核对实际尺寸，以 100% 比例检查文字；像素变多不代表新细节一定准确。',
    tools: '按需求继续处理',
    background: '移除背景，准备透明 PNG',
    upscale: '放大尺寸不足的图片',
    pixel: '按固定网格整理像素画',
    color: '导出前修正绿色偏色',
  },
  ja: {
    title: '960 × 640の商品画像で書き出しサイズを計算する',
    intro:
      'このダウンロード可能な編集用サンプルは960 × 640ピクセルです。拡大にクレジットを使う前に、必要なサイズを計算できます。以下は目標サイズであり、AIの出力を実測した値ではありません。',
    alt: '書き出しサイズの計算に使うキーキャップの商品画像',
    download: '960 × 640の元画像を開く',
    rows: ['元画像', '2倍の目標', '4倍の目標'],
    note: '元画像を正方形に切り抜くと、残せるサイズは最大640 × 640ピクセルです。1,200 × 1,200で納品する場合は、先に切り抜き、目標を満たす拡大設定を選びます。ダウンロード後に実際のサイズを確認し、100%表示で文字を点検してください。画素数が増えても、追加された細部が正確とは限りません。',
    tools: '目的に合うツールで仕上げる',
    background: '背景を削除して透過PNGを準備',
    upscale: '小さな画像を拡大',
    pixel: '固定グリッドでピクセルアートを整える',
    color: '書き出す前に緑かぶりを補正',
  },
  es: {
    title: 'Calcula el tamaño con una foto de producto de 960 × 640',
    intro:
      'Esta muestra editorial descargable mide 960 × 640 píxeles. Úsala para calcular el tamaño necesario antes de gastar créditos en una ampliación. Las cifras siguientes son tamaños objetivo, no resultados medidos de IA.',
    alt: 'Foto de teclas utilizada para calcular el tamaño de exportación',
    download: 'Abrir el original de 960 × 640',
    rows: ['Original', 'Objetivo 2×', 'Objetivo 4×'],
    note: 'Un recorte cuadrado del original conserva como máximo 640 × 640 píxeles. Para entregar una imagen de 1.200 × 1.200, recorta primero y elige una ampliación compatible que alcance ese tamaño. Comprueba las dimensiones del archivo descargado y revisa las letras al 100 %: más píxeles no garantizan detalles nuevos correctos.',
    tools: 'Continúa con la herramienta adecuada',
    background: 'Quitar el fondo para preparar un PNG transparente',
    upscale: 'Ampliar una imagen demasiado pequeña',
    pixel: 'Preparar pixel art en una cuadrícula fija',
    color: 'Corregir el tono verdoso antes de exportar',
  },
};

export function ExportGuideToolLinks() {
  const locale = getLocale();
  const copy = exportCopy[locale as keyof typeof exportCopy] ?? exportCopy.en;
  return (
    <section className="my-8 space-y-4" data-export-sizing-example>
      <h2 className="text-xl font-semibold">{copy.title}</h2>
      <p>{copy.intro}</p>
      <figure className="space-y-2">
        <img
          src={`${launchAssets}/listing.webp`}
          width={960}
          height={640}
          loading="eager"
          fetchPriority="high"
          alt={copy.alt}
          className="h-auto w-full max-w-sm rounded-lg"
        />
        <figcaption>
          <a
            href={`${launchAssets}/listing.webp`}
            className="text-primary underline"
          >
            {copy.download}
          </a>
        </figcaption>
      </figure>
      <dl className="grid gap-3 sm:grid-cols-3">
        {['960 × 640', '1,920 × 1,280', '3,840 × 2,560'].map((size, i) => (
          <div key={size} className="rounded-lg border p-3">
            <dt>{copy.rows[i]}</dt>
            <dd className="font-semibold">{size}</dd>
          </div>
        ))}
      </dl>
      <p>{copy.note}</p>
      <h3 className="font-semibold">{copy.tools}</h3>
      <ul className="space-y-2">
        {[
          ['/image-background-remover', copy.background],
          ['/ai-image-upscaler', copy.upscale],
          ['/pixel-art-generator', copy.pixel],
          ['/remove-matcha-filter', copy.color],
        ].map(([href, label]) => (
          <li key={href}>
            <Link className="text-primary underline" href={href}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
