import { esLaunchCopy } from '@/config/locale/spanish-workspace-copy';
import type { LaunchRecipe } from '@/config/seedream-launch';

export const launchCaseDetails: Record<LaunchRecipe, [string, string, string]> =
  {
    product: [
      'Use a sharp product reference with the full silhouette and the readable face of the package. Start with one controlled studio frame before asking for a lifestyle setting.',
      'Describe the surface, light direction and material. For glass, keep its contours and reflections. For metal, specify brushed or polished finish. For fabric, name the weave and preserve its texture.',
      'Compare the output with the original at full size. Check the lid, seams, label, contact shadow and color against the item you sell. Keep a clean reference when you move to another scene.',
    ],
    alpha: [
      'Start with one clearly separated subject, such as a product cutout, sticker or wordmark. Decide where you will place it before choosing the crop and size.',
      'Ask for a transparent background and describe details you want to preserve, such as the rim of a glass bottle, gaps between feathers or a light fabric edge.',
      'Check the PNG over both light and dark colors. Make sure the background has transparent pixels and inspect for halos. If it comes back opaque, revise the request or use the background remover.',
    ],
    sticker: [
      'Define one recognizable character before building a set. Keep its silhouette, face, outfit and palette consistent across the poses.',
      'Ask for a visible die-cut outline and enough space between stickers. If you need individual files, generate or crop each pose to its own square canvas.',
      'Inspect at chat size, then check the full-size edges. Leave a margin for printing and confirm the printer’s bleed, resolution and color requirements.',
    ],
    logo: [
      'Start with an original wordmark or symbol. Use the fewest elements you need and put the exact spelling in quotes.',
      'Describe the material separately from the letters. Yarn, polished metal and neon can give the same name very different weights and silhouettes.',
      'Review the design at favicon and full size. Check existing trademarks before commercial use and use a vector design workflow when you need scalable outlines.',
    ],
    poster: [
      'Separate the headline, subtitle, date and footer in the brief. Give each a priority and a fixed location so they remain distinct.',
      'Quote exact words and line breaks, and specify a readable size, color contrast and alignment. For bilingual copy, give each language its own line.',
      'Zoom in and proof every line against the source text. Keep dense copy short. Set legal copy, prices or contact details as editable text when exactness matters.',
    ],
    edit: [
      'Start from a result or a reference you can reuse. Give the first revision a single goal, such as changing the optical glass color or softening the shadows.',
      'Use Change for the requested difference and Keep for the features that should stay. Include distinctive features such as reflections, surface detail, logo or camera angle.',
      'Compare each candidate against its reference. When you find a better starting point, reopen that result and continue from it. Keep earlier versions so a later change is reversible.',
    ],
    portrait: [
      'Upload a photo you have permission to edit. A clear adult portrait with an unobstructed face gives you a better reference for pose and identity.',
      'Describe one change at a time, for example the lighting, a jacket or the backdrop. Name features you want to retain, including face shape, hairstyle and expression.',
      'Compare proportions, eyes, skin texture and edges against the reference. Avoid using the workflow to impersonate another person.',
    ],
    listing: [
      'Start with a product reference and a square brief. Keep the complete item inside the frame, with room around the silhouette.',
      'Prepare a neutral main image, a second lifestyle frame, and an optional feature detail. Keep product color and construction consistent across them.',
      'Check the destination marketplace’s current rules on backgrounds, margins, text and size. Inspect the final image against the product before upload.',
    ],
  };

export const launchLocaleCopy = {
  en: {
    release: "Seedream 5.5 Released (Nov 9, 2026): What's New & How to Use It",
    releaseH1: "Seedream 5.5 is here: what's new and how to use it",
    releaseIntro:
      'ByteDance Seed introduced Seedream 5.5 on November 9, 2026. The release focuses on repeated edits, native RGBA output and clearer text and materials. Use the examples below to plan a brief and try the available workflow in the Seedream55ai workspace.',
    features: [
      'ByteDance Seed demonstrated 100 successive edits by passing each result into the next round. In your own work, keep the earlier version and verify what stayed in place after each change.',
      'The released model supports full and partial transparency. For any exported PNG, inspect the alpha channel or preview it against multiple backgrounds before placing it in a layout.',
      'Seed reports better handling of dense Chinese and English text. Quote the exact lines, set a clear hierarchy and proof the smallest copy at the final display size.',
    ],
    labels: ['Edit in rounds', 'Inspect transparency', 'Proof small text'],
    workshop: 'Try it on Seedream55ai',
    steps: 'How to use it',
    prompt: 'Use this prompt',
    example: 'Creative example',
    faq: 'Frequently asked questions',
    next: 'Continue in the workspace',
    sources: 'Sources and further reading',
    other: 'Related workflows',
    change: 'Change / Keep',
    download: 'Download PNG',
  },
  zh: {
    release: 'Seedream 5.5 发布：连续编辑、透明素材与小字海报',
    releaseH1: 'Seedream 5.5 发布了，怎么用？',
    releaseIntro:
      '字节跳动 Seed 团队于 2026 年 11 月 9 日发布 Seedream 5.5，重点改进连续编辑、原生 RGBA 输出、小字和材质表现。可参考下方示例编写创作简报，在 Seedream55ai 工作台尝试。',
    features: [
      '字节 Seed 将每一轮结果传给下一轮，演示了连续 100 轮的编辑。实际工作时建议保留旧版本，每轮只改一项并核对保留区域。',
      '发布的模型支持完全透明和半透明。下载 PNG 后可以换几种背景观察边缘，也可以检查像素的 alpha 通道。',
      '字节 Seed 报告称中英文密集文字表现有所提升。请用引号写出准确文案，分清标题、副标题和小字，并按最终尺寸校对。',
    ],
    labels: ['连续编辑', '检查透明度', '校对小字'],
    workshop: '在 Seedream55ai 试用',
    steps: '使用步骤',
    prompt: '载入提示词',
    example: '创作示例',
    faq: '常见问题',
    next: '进入工作台',
    sources: '来源和延伸阅读',
    other: '相关创作流程',
    change: '修改 / 保留',
    download: '下载 PNG',
  },
  ja: {
    release: 'Seedream 5.5 リリース：繰り返し編集・透過素材・小さな文字',
    releaseH1: 'Seedream 5.5 の新機能と使い方',
    releaseIntro:
      'ByteDance Seed は2026年11月9日に Seedream 5.5 を発表しました。繰り返し編集、RGBA 出力、小さな文字と素材の描写が主な更新点です。制作例を参考に、Seedream55ai で使う指示を組み立ててみましょう。',
    features: [
      'ByteDance Seed は各回の結果を次に渡して100回編集する例を公開しました。実際の制作でも元の版を残し、変えた箇所と残す箇所を毎回確認します。',
      '発表モデルは透明および半透明に対応しています。PNG を複数の背景に重ねるか、アルファチャンネルを調べて輪郭を確認してください。',
      'ByteDance Seed は細かい中国語と英語の文字描写の改善を報告しました。正確な文言を引用符で囲み、表示する大きさで誤字を確認します。',
    ],
    labels: ['繰り返し編集', '透過を確認', '小さな文字を校正'],
    workshop: 'Seedream55ai で試す',
    steps: '使い方',
    prompt: 'プロンプトを読み込む',
    example: '制作例',
    faq: 'よくある質問',
    next: '制作画面へ進む',
    sources: '参考資料',
    other: '関連ワークフロー',
    change: '変更 / 保持',
    download: 'PNG をダウンロード',
  },

  es: esLaunchCopy,
};
