import translatedCases from '@/content/prompt-collection-translations.json';
import collections from '@/content/prompt-collections.json';

import type { ContentLocale } from './locale/content';

const metadata = {
  zh: {
    poster: [
      'Seedream 海报提示词：活动、菜单与广告',
      '先确定观众必须读到的标题、日期、地点与下一步。这六个案例区分参考图编辑和新构图，并各自提供检查点。',
    ],
    product: [
      'Seedream 商品摄影提示词：灯光与材质',
      '商品概念可以虚构，商品展示图应保留真实产品。分别指定材质、光源和保留项，再对照原图。',
    ],
    typography: [
      'Seedream 文字排版提示词：层级与校对',
      '图片中的文字是栅格画面。用引号提供准确文案，为每行分配层级；法律条款与细小标签可另用设计编辑器。',
    ],
    ecommerce: [
      'Seedream 电商提示词：主图、细节与广告',
      '区分真实商品展示与创意广告。复用获授权的同款参考，列出保留项，并在审核后添加核实过的价格和宣称。',
    ],
    infographic: [
      'Seedream 信息图提示词：流程与教学卡',
      '先提供标签和关系，再规划视觉版式。六张原创输入图演示信息结构，并非AI生成的事实结果。',
    ],
  },
  ja: {
    poster: [
      'Seedream ポスターのプロンプト：イベント・メニュー・広告',
      '見出し、日付、場所、次の行動を先に決めます。六つの例で参照編集と新規構図を分け、確認点を示します。',
    ],
    product: [
      'Seedream 商品写真のプロンプト：光と素材',
      '構想は創作できますが、商品掲載用の画像は実物を保つ必要があります。素材、光源、残す点を分けて元画像と比較します。',
    ],
    typography: [
      'Seedream 文字のプロンプト：情報階層と校正',
      '画像内の文字はラスターです。正確な文言を引用符で指定し、各行の役割を決めます。法的文言や小さなラベルは編集画面で仕上げます。',
    ],
    ecommerce: [
      'Seedream EC用プロンプト：商品・詳細・広告',
      '実商品の掲載素材と創作広告を分けます。許可のある同じ商品の参考を使い、残す項目を確認し、検証済みの価格や説明を加えます。',
    ],
    infographic: [
      'Seedream 図解プロンプト：手順と教材カード',
      'ラベルと関係を先に示してから配置を決めます。六つの独自入力図は情報構造の例で、AIが生成した事実の結果ではありません。',
    ],
  },
  es: {
    poster: [
      'Prompts Seedream para carteles: eventos, menús y anuncios',
      'Define primero titular, fecha, lugar y siguiente acción. Estos seis encargos separan edición con referencias y composiciones nuevas y ofrecen comprobaciones específicas.',
    ],
    product: [
      'Prompts Seedream de fotografía de productos: luz y materiales',
      'Un concepto puede inventarse; una ficha comercial debe conservar el producto real. Especifica material, luz y detalles que preservar y compara con la referencia.',
    ],
    typography: [
      'Prompts Seedream de tipografía: jerarquía y revisión',
      'Las letras de una imagen son arte rasterizado. Cita las palabras exactas y asigna funciones a cada línea. Reserva texto legal y etiquetas diminutas para el editor de diseño.',
    ],
    ecommerce: [
      'Prompts Seedream para comercio electrónico: fichas y anuncios',
      'Separa imágenes fieles del producto y arte de campaña. Reutiliza una referencia autorizada, comprueba lo que debe conservarse y añade precios y afirmaciones verificados tras revisar.',
    ],
    infographic: [
      'Prompts Seedream para infografías: procesos y fichas didácticas',
      'Proporciona etiquetas y relaciones antes de pedir una composición. Los seis diagramas originales de entrada ilustran estructura informativa; no son resultados factuales generados por IA.',
    ],
  },
};
export function localizedCollection(
  category: keyof typeof collections,
  locale: ContentLocale
) {
  const original = collections[category];
  if (locale === 'en') return original;
  const [title, intro] = metadata[locale][category];
  const cases = translatedCases[category][locale];
  return {
    ...original,
    title,
    intro,
    description: intro,
    cases: original.cases.map((item, index) => ({
      ...item,
      title: cases[index][0],
      note: cases[index][1],
      check: cases[index][2],
    })),
  };
}
export const collectionUi = {
  en: {
    home: 'Home',
    library: 'Prompt library',
    intro:
      'Copy a brief or prepare it in the generator. Preparation is free. Review the selected model, references and live quote before generating.',
    recorded:
      'Recorded Seedream 5.0 Pro edit · 2026-10-29. Input, settings and original output:',
    illustrative:
      'Editorial illustration, not a recorded model result. Artwork origin:',
    source: 'Source record',
    edit: 'Reference edit',
    generate: 'Text to image',
    canvas: 'Canvas',
    model: 'Suggested execution',
    reference:
      'Upload your own authorized reference after applying this brief.',
    review: 'Review / possible failure',
    copy: 'Copy prompt',
    copied: 'Copied',
    copyError: 'Copy was blocked. Select and copy the visible prompt.',
    apply: 'Use this prompt',
    before: 'Before generating',
    all: 'All prompts',
    tool: 'Open related tool',
    guide: 'Read workflow guide',
    pricing: 'Prices and credits',
    free: 'Free preparation and account rewards',
    faq: [
      [
        'Are all images model test results?',
        'No. Recorded reference edits link their evidence. Other images are editorial illustrations or input diagrams, and the new prompt variations are not measured matching outputs.',
      ],
      [
        'How do I preserve the source?',
        'Upload an authorized image, describe changes and details to retain and compare at full size. Lettering, identity and geometry need review; accuracy is not guaranteed.',
      ],
      [
        'Does preparing a brief spend credits?',
        'Copying or applying a brief does not submit a task. Check model, canvas and credits before generating. Batches multiply the unit cost.',
      ],
    ],
  },
  zh: {
    home: '首页',
    library: '提示词库',
    intro:
      '复制提示词或在生成器中准备任务。准备免费，生成前请确认模型、参考图和实际积分报价。',
    recorded: 'Seedream 5.0 Pro 编辑实录 · 2026-10-29。输入、参数与原始输出：',
    illustrative: '原创编辑示意图，非模型实测结果。图片来源：',
    source: '来源记录',
    edit: '参考图编辑',
    generate: '文生图',
    canvas: '画布',
    model: '建议执行模型',
    reference: '载入提示词后，请上传自己的获授权参考图。',
    review: '检查点与可能失败项',
    copy: '复制提示词',
    copied: '已复制',
    copyError: '复制被阻止，请选中可见提示词手动复制。',
    apply: '使用此提示词',
    before: '生成前须知',
    all: '全部提示词',
    tool: '打开相关工具',
    guide: '阅读流程指南',
    pricing: '价格与积分',
    free: '免费准备与账户奖励',
    faq: [
      [
        '所有图片都是模型实测吗？',
        '不是。参考编辑实录提供证据链接，其他图片为原创编辑示意或输入图。新的提示词变体尚无对应实测输出。',
      ],
      [
        '怎样保留原图？',
        '上传获授权图片，明确改变项和保留项，按原尺寸比对。文字、身份与几何均需复核，本页不保证准确率。',
      ],
      [
        '准备提示词会扣积分吗？',
        '复制或载入不会提交生成。生成前检查模型、画布与积分，批量输出会乘以单次成本。',
      ],
    ],
  },
  ja: {
    home: 'ホーム',
    library: 'プロンプト集',
    intro:
      '指示をコピーするか、ジェネレーターに読み込みます。準備は無料です。実行前にモデル、参考画像、見積もりを確認してください。',
    recorded: 'Seedream 5.0 Pro 編集記録 · 2026-10-29。入力・設定・元の出力：',
    illustrative:
      '独自の説明用画像で、モデルの実行記録ではありません。画像の出典：',
    source: '出典記録',
    edit: '参考画像の編集',
    generate: '文章から画像',
    canvas: 'キャンバス',
    model: '推奨する実行モデル',
    reference:
      '指示を読み込んだ後、使用許可のある参考画像をアップロードしてください。',
    review: '確認点と失敗の可能性',
    copy: 'プロンプトをコピー',
    copied: 'コピー済み',
    copyError: 'コピーできません。表示された文章を選択してコピーしてください。',
    apply: 'この指示を使う',
    before: '生成前の確認',
    all: 'すべてのプロンプト',
    tool: '関連ツールを開く',
    guide: '制作ガイドを読む',
    pricing: '料金とクレジット',
    free: '無料の準備とアカウント特典',
    faq: [
      [
        'すべてモデルの実行結果ですか？',
        'いいえ。記録された参照編集には証拠リンクがあります。ほかは独自の説明画像や入力図で、新しい指示のバリエーションに対応する実測結果ではありません。',
      ],
      [
        '元画像を保つには？',
        '使用許可のある画像を使い、変更点と残す点を指定して原寸で比較します。文字、本人らしさ、形状の確認が必要で、精度は保証されません。',
      ],
      [
        '指示の準備でクレジットを消費しますか？',
        'コピーや読み込みだけでは実行しません。生成前にモデル、画面、見積もりを確認します。複数出力は単価に枚数を掛けます。',
      ],
    ],
  },
  es: {
    home: 'Inicio',
    library: 'Biblioteca de prompts',
    intro:
      'Copia el encargo o prepáralo en el generador. La preparación es gratuita. Comprueba modelo, referencias y presupuesto antes de generar.',
    recorded:
      'Edición registrada con Seedream 5.0 Pro · 2026-10-29. Entrada, ajustes y salida original:',
    illustrative:
      'Ilustración editorial, no un resultado registrado del modelo. Procedencia:',
    source: 'Registro de origen',
    edit: 'Edición con referencias',
    generate: 'Texto a imagen',
    canvas: 'Lienzo',
    model: 'Modelo sugerido',
    reference:
      'Después de aplicar el encargo, sube una referencia que tengas permiso para usar.',
    review: 'Revisión y posibles fallos',
    copy: 'Copiar prompt',
    copied: 'Copiado',
    copyError: 'No se pudo copiar. Selecciona el prompt visible y cópialo.',
    apply: 'Usar este prompt',
    before: 'Antes de generar',
    all: 'Todos los prompts',
    tool: 'Abrir herramienta relacionada',
    guide: 'Leer la guía',
    pricing: 'Precios y créditos',
    free: 'Preparación gratuita y recompensas de cuenta',
    faq: [
      [
        '¿Todas las imágenes son pruebas del modelo?',
        'No. Las ediciones registradas enlazan sus evidencias. Las demás imágenes son ilustraciones editoriales o diagramas de entrada; las nuevas variaciones no tienen resultados equivalentes medidos.',
      ],
      [
        '¿Cómo conservo la referencia?',
        'Sube una imagen autorizada, separa cambios y detalles que conservar y compara al tamaño original. Texto, identidad y geometría requieren revisión; no se garantiza precisión.',
      ],
      [
        '¿Preparar un encargo consume créditos?',
        'Copiar o aplicar no envía una tarea. Comprueba modelo, lienzo y créditos antes de generar. Los lotes multiplican el coste unitario.',
      ],
    ],
  },
};
