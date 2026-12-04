import { Link } from '@/core/i18n/navigation';
import { contentLocale, messageLocale } from '@/config/locale/content';
import { spanishPageLinks } from '@/config/locale/spanish-pages';
import { DEFAULT_IMAGE_QUOTES, welcomeReward } from '@/config/product-facts';
import {
  launchUseCases,
  seedreamReleasePath,
  type LaunchRecipe,
} from '@/config/seedream-launch';
import { getLocale } from '@/paraglide/runtime.js';
import { usePublicConfig } from '@/hooks/use-public-config';
import { OfficialEditingShowcase } from '@/blocks/official-editing-showcase';

const strings = {
  es: {
    banner: 'Seedream 5.5 ya está disponible',
    try: 'Probar Seedream 5.5',
    recap: 'Notas del lanzamiento',
    close: 'Cerrar el anuncio',
    heading: 'Explora los flujos de Seedream 5.5',
    tabs: ['Edición por etapas', 'Recursos transparentes', 'Texto pequeño'],
    description: [
      'Compara el original y una edición de color. Usa un resultado como referencia para el siguiente cambio.',
      'Revisa el mismo PNG sobre tres fondos.',
      'Amplía el cartel para revisar cada línea.',
    ],
    stages: ['Original', 'Editado'],
    diff: 'Mostrar cambios',
    backgrounds: ['Cuadrícula', 'Oscuro', 'Página de producto'],
    zoom: 'Ampliar',
    load: 'Usar este prompt',
    useCases: 'Usos de Seedream 5.5',
    gallery: 'Ejemplos',
    rewards: 'créditos para nuevas cuentas que cumplan las condiciones',
    days: 'días de validez',
    first: 'Una imagen estándar utiliza',
  },
  en: {
    banner: 'Seedream 5.5 is here',
    try: 'Try Seedream 5.5',
    recap: 'Release notes',
    close: 'Dismiss launch announcement',
    heading: 'Explore the Seedream 5.5 workflows',
    tabs: ['Edit in rounds', 'Transparent assets', 'Small text'],
    description: [
      'Compare the original and a targeted color edit. Use one image as the reference for the next change.',
      'Preview the same PNG on three backgrounds and inspect its edges.',
      'Zoom in to proof the headline, subtitle and small footer.',
    ],
    stages: ['Original', 'Edited'],
    diff: 'Show changes',
    backgrounds: ['Checkerboard', 'Dark', 'Product page'],
    zoom: 'Zoom',
    load: 'Use this prompt',
    useCases: 'Seedream 5.5 use cases',
    gallery: 'Examples',
    rewards: 'credits for eligible new accounts',
    days: 'days of validity',
    first: 'A standard image uses',
  },
  zh: {
    banner: 'Seedream 5.5 已发布',
    try: '立即试用',
    recap: '发布解读',
    close: '关闭发布横幅',
    heading: '探索 Seedream 5.5 创作方式',
    tabs: ['连续编辑', '透明素材', '小字海报'],
    description: [
      '对比原图与局部换色结果，把上一张图作为下一次修改的参考。',
      '在三种背景上预览同一张 PNG，检查边缘和半透明细节。',
      '放大检查海报标题、副标题和底部小字。',
    ],
    stages: ['原图', '编辑后'],
    diff: '显示差异',
    backgrounds: ['棋盘格', '深色', '商品页'],
    zoom: '放大',
    load: '使用提示词',
    useCases: 'Seedream 5.5 创作用例',
    gallery: '创作示例',
    rewards: '积分赠给符合条件的新账号',
    days: '天有效',
    first: '标准图片使用',
  },
  ja: {
    banner: 'Seedream 5.5 リリース',
    try: '今すぐ試す',
    recap: 'リリース解説',
    close: 'リリースのお知らせを閉じる',
    heading: 'Seedream 5.5 の制作ワークフロー',
    tabs: ['繰り返し編集', '透過素材', '小さな文字'],
    description: [
      '元画像と色を変えた画像を比較し、前の結果を次の編集に使えます。',
      '同じ PNG を3種類の背景に置き、輪郭や半透明部分を確認できます。',
      '見出しやフッターを拡大して読みやすさを確認できます。',
    ],
    stages: ['元画像', '編集後'],
    diff: '差分を表示',
    backgrounds: ['市松模様', 'ダーク', '商品ページ'],
    zoom: '拡大',
    load: 'このプロンプトを使う',
    useCases: 'Seedream 5.5 の活用例',
    gallery: '制作例',
    rewards: 'クレジットを対象の新規アカウントに進呈',
    days: '日間有効',
    first: '標準画像に必要なクレジット',
  },
};

export function launchRecipeHref(recipe: LaunchRecipe) {
  return `/?recipe=launch-${recipe}#generator`;
}

export function LaunchUseCaseLinks() {
  if (getLocale() === 'es')
    return (
      <nav
        className="bg-card my-8 rounded-xl border p-5"
        aria-label="Flujos relacionados"
      >
        <h2 className="mb-3 text-lg font-semibold">Explora Seedream 5.5</h2>
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {spanishPageLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-primary underline"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    );
  const locale = contentLocale(getLocale());
  const copy = strings[locale];
  const labelIndex = locale === 'zh' ? 3 : locale === 'ja' ? 4 : 2;
  return (
    <nav
      aria-label={copy.useCases}
      className="bg-card my-8 rounded-xl border p-5"
    >
      <h2 className="mb-3 text-lg font-semibold">{copy.useCases}</h2>
      <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
        {launchUseCases.map((entry) => (
          <Link
            className="text-primary underline"
            href={'/' + entry[0]}
            key={entry[0]}
          >
            {entry[labelIndex]}
          </Link>
        ))}
        <Link className="text-primary underline" href="/examples">
          {copy.gallery}
        </Link>
        <Link className="text-primary underline" href={seedreamReleasePath}>
          {copy.recap}
        </Link>
      </div>
    </nav>
  );
}

export function LaunchToolLink({
  recipe,
}: {
  recipe: 'alpha' | 'poster' | 'listing';
}) {
  const locale = contentLocale(getLocale());
  const entry = launchUseCases.find((item) => item[1] === recipe)!;
  const labelIndex = locale === 'zh' ? 3 : locale === 'ja' ? 4 : 2;
  return (
    <p className="mx-auto my-6 w-full max-w-5xl px-5 text-sm">
      <Link href={'/' + entry[0]} className="text-primary underline">
        Seedream 5.5 · {entry[labelIndex]}
      </Link>
    </p>
  );
}

export function LaunchNotes({
  topic,
}: {
  topic: 'guide' | 'prompts' | 'api' | 'text';
}) {
  const locale = messageLocale(getLocale());
  const copy = strings[locale];
  const notes = {
    es: {
      guide: [
        'Novedades de Seedream 5.5',
        'Empieza con una descripción y usa cada resultado como referencia para la siguiente edición. Revisa el PNG y el texto pequeño antes de publicar.',
      ],
      prompts: [
        'Prompts para Seedream 5.5',
        'Para editar, indica qué cambiar y qué conservar. Para un recurso aislado, describe el borde y el fondo. En carteles, especifica las palabras exactas y su posición.',
      ],
      api: [
        'Acceso a Seedream 5.5',
        'Este sitio ofrece un espacio de creación web. Los proveedores gestionan por separado sus API y precios.',
      ],
      text: [
        'Carteles con texto pequeño',
        'Cita las palabras exactas, asigna una posición a cada línea y revisa el resultado al tamaño final.',
      ],
    },
    en: {
      guide: [
        "What's new in Seedream 5.5",
        'Start with a brief, use a result as a reference for the next edit, and check the exported PNG and any small text before publishing.',
      ],
      prompts: [
        'Seedream 5.5 prompt patterns',
        'For an edit, name one change and what to keep. For an isolated asset, describe the edge and background. For a poster, put the exact words and their positions in the brief.',
      ],
      api: [
        'Seedream 5.5 access',
        'Seedream55ai provides a web workspace. A provider’s API access and pricing are managed by that provider. Site credits pay for tasks in this workspace.',
      ],
      text: [
        'Seedream 5.5 small-text workflows',
        'Quote the exact wording, assign each line a position, and keep the smallest text short. Proofread the final size and use editable text for details that must be exact.',
      ],
    },
    zh: {
      guide: [
        'Seedream 5.5 有哪些新变化',
        '从简报开始，将生成结果用作下一轮编辑的参考。发布前检查 PNG 透明度并校对小字。',
      ],
      prompts: [
        'Seedream 5.5 提示词写法',
        '编辑时分别列出修改项和保留项。透明素材要描述轮廓与背景。海报要写明每行文案和位置。',
      ],
      api: [
        'Seedream 5.5 使用方式',
        'Seedream55ai 提供网页创作工作台。供应商各自管理 API 访问与计费，站内积分用于这里的创作任务。',
      ],
      text: [
        'Seedream 5.5 小字海报',
        '用引号指定准确文案，分配每行的位置并精简小字。按最终尺寸校对，必须准确的细节可用可编辑文字排版。',
      ],
    },
    ja: {
      guide: [
        'Seedream 5.5 の新しい使い方',
        '制作の指示から始め、結果を次の編集の参考にします。公開前に PNG の透過と小さな文字を確認してください。',
      ],
      prompts: [
        'Seedream 5.5 のプロンプト',
        '編集する部分と残す部分を分けます。透過素材では輪郭を指定し、ポスターでは正確な文言と配置を指定します。',
      ],
      api: [
        'Seedream 5.5 の利用方法',
        'Seedream55ai はウェブの制作環境です。API の提供と料金は各提供元が管理し、サイト内クレジットはこの制作環境で使います。',
      ],
      text: [
        'Seedream 5.5 で小さな文字を使う',
        '正確な文言を引用符で囲み、行ごとの位置を指定します。実寸で校正し、正確さが必要な箇所は編集可能な文字で仕上げます。',
      ],
    },
  }[locale][topic];
  return (
    <section className="bg-card my-8 space-y-3 rounded-xl border p-5">
      <h2 className="text-xl font-semibold">{notes[0]}</h2>
      <p>{notes[1]}</p>
      <div className="flex flex-wrap gap-4">
        <Link className="text-primary underline" href={seedreamReleasePath}>
          {copy.recap}
        </Link>
        {topic !== 'api' &&
          (topic === 'text' ? [2] : [0, 1, 2]).map((i) => (
            <Link
              className="text-primary underline"
              key={i}
              href={
                [
                  '/prompts/multi-round-editing',
                  '/prompts/transparent-assets',
                  '/prompts/small-text',
                ][i]
              }
            >
              {copy.tabs[i]}
            </Link>
          ))}
      </div>
    </section>
  );
}

export function LaunchReward() {
  const copy = strings[messageLocale(getLocale())];
  const { data } = usePublicConfig();
  const reward = welcomeReward(data);
  return (
    <div className="text-muted-foreground min-h-6 text-sm">
      {reward && (
        <>
          <strong>{reward.amount}</strong> {copy.rewards}
          {reward.days > 0 && (
            <>
              {' '}
              · {reward.days} {copy.days}
            </>
          )}{' '}
          · {copy.first} {DEFAULT_IMAGE_QUOTES.credits}
        </>
      )}
    </div>
  );
}

export function LaunchDemo() {
  return (
    <>
      <OfficialEditingShowcase />
      <OfficialEditingShowcase kind="transparency" />
    </>
  );
}
