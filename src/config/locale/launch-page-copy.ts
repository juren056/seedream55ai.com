import type { ContentLocale } from './content';

export const howToCopy = {
  en: {
    title: 'How to use Seedream 5.5: prompts and successive edits',
    h1: 'How do I use Seedream 5.5?',
    description:
      'Choose the model, write a prompt, upload references and review text, transparent edges and exported results.',
    heading: 'From your first image to successive edits',
    open: 'Open the Seedream 5.5 generator',
    steps: [
      'Open the generator and select Seedream 5.5. Define the subject, purpose, composition and exact wording, then choose output size and count.',
      'For an existing image, upload a reference and describe what to change and what to preserve. Change one important factor on the first attempt.',
      'Review the credit quote before submitting. Size, references and output count affect cost; check purchase options if your balance is insufficient.',
      'Inspect the result before the next edit. Compare untouched areas, especially product contours, faces, lettering and backgrounds, against the previous image.',
      'Download and inspect spelling, clarity and crop at the intended size. For transparent assets, select a supported transparent output and inspect alpha edges; a checkerboard preview alone does not prove transparency.',
    ],
  },
  zh: {
    title: 'Seedream 5.5 怎么用：从提示词到连续编辑',
    h1: 'Seedream 5.5 怎么用？',
    description:
      '从选择模型、填写提示词到上传参考图，完成首次生成与局部修改，并检查文字、透明边缘和导出结果。',
    heading: '从首次生成到连续编辑',
    open: '打开 Seedream 5.5 生成器',
    steps: [
      '打开生成器并选择 Seedream 5.5。写清主体、用途、构图和准确文案，再选择输出尺寸与数量。',
      '基于现有图片修改时，上传参考图，分别写明改变项和保留项。第一次只改一个关键因素。',
      '提交前查看积分报价。尺寸、参考图和输出数量都会影响费用；余额不足时先确认购买方案。',
      '检查输出后再进行下一轮修改。对照上一张图片复核未修改区域，尤其是商品轮廓、人脸、文字和背景。',
      '下载文件并按实际尺寸检查拼写、清晰度和裁切。透明素材应选择支持透明的输出并检查 alpha 边缘，不能只凭棋盘格预览判断。',
    ],
  },
  ja: {
    title: 'Seedream 5.5 の使い方：プロンプトから繰り返し編集まで',
    h1: 'Seedream 5.5 の使い方',
    description:
      'モデル選択、プロンプト、参考画像から最初の生成と部分編集へ。文字、透過の輪郭、書き出した画像を確認します。',
    heading: '最初の一枚から繰り返し編集へ',
    open: 'Seedream 5.5 ジェネレーターを開く',
    steps: [
      'ジェネレーターで Seedream 5.5 を選びます。被写体、用途、構図、正確な文言を指定し、出力サイズと枚数を選びます。',
      '既存画像を編集するときは参考画像をアップロードし、変更点と残す点を分けます。最初は重要な一箇所だけを変えます。',
      '実行前にクレジットの見積もりを確認します。サイズ、参考画像、出力枚数で費用が変わります。残高が足りない場合は購入条件を確認します。',
      '次の編集前に出力を確認します。商品輪郭、顔、文字、背景など変更しない部分を前の画像と比較します。',
      'ダウンロード後、実際の使用サイズで文字、鮮明さ、切り抜きを確認します。透過素材では対応する出力形式を選び、アルファの輪郭を確認します。市松模様の表示だけでは透過を証明できません。',
    ],
  },
  es: {
    title: 'Cómo usar Seedream 5.5: prompts y edición sucesiva',
    h1: 'Cómo usar Seedream 5.5',
    description:
      'Elige el modelo, escribe instrucciones, sube referencias y revisa texto, bordes transparentes y archivos exportados.',
    heading: 'De la primera imagen a las ediciones sucesivas',
    open: 'Abrir el generador Seedream 5.5',
    steps: [
      'Abre el generador y selecciona Seedream 5.5. Define sujeto, destino, composición y palabras exactas; elige tamaño y número de resultados.',
      'Para editar una imagen, sube la referencia y separa qué cambiar de qué conservar. En el primer intento cambia un solo factor importante.',
      'Consulta los créditos antes de enviar. Tamaño, referencias y número de resultados afectan al coste; revisa las opciones de compra si falta saldo.',
      'Revisa el resultado antes de otra edición. Compara zonas intactas, especialmente contornos, rostros, texto y fondos, con la imagen anterior.',
      'Descarga y comprueba ortografía, nitidez y recorte al tamaño final. Para recursos transparentes, elige una salida compatible y revisa los bordes alfa: una cuadrícula de vista previa no demuestra transparencia.',
    ],
  },
} satisfies Record<ContentLocale, object>;
const collections = {
  'transparent-assets': {
    en: [
      'Transparent background prompts',
      'Adapt prompts for translucent glass, isolated objects and cutout assets. Check alpha edges and background remnants before use.',
    ],
    zh: [
      '透明背景提示词',
      '为半透明玻璃、独立物体与抠图素材调整提示词。使用前检查 alpha 边缘和残留背景。',
    ],
    ja: [
      '透過背景のプロンプト',
      '半透明のガラス、独立した物体、切り抜き素材の指示例。使用前にアルファの輪郭と背景の残りを確認します。',
    ],
    es: [
      'Prompts para fondos transparentes',
      'Adapta instrucciones para vidrio translúcido y objetos aislados. Comprueba bordes alfa y restos de fondo antes de usarlos.',
    ],
  },
  'multi-round-editing': {
    en: [
      'Change and Keep editing prompts',
      'Plan successive image edits by separating changes from details to preserve. Review both after each revision.',
    ],
    zh: [
      '连续编辑的修改与保留提示词',
      '将改变项与保留项分开，规划连续图像编辑。每轮修改后都复核两类内容。',
    ],
    ja: [
      '繰り返し編集：変更点と残す点のプロンプト',
      '変更する箇所と残す細部を分け、画像編集を進めます。各回の出力で両方を確認します。',
    ],
    es: [
      'Prompts de edición: cambiar y conservar',
      'Planifica ediciones sucesivas separando cambios y detalles que conservar. Comprueba ambos después de cada revisión.',
    ],
  },
  'small-text': {
    en: [
      'Posters and small text prompts',
      'Specify exact wording, hierarchy and spacing for posters. Check spelling and legibility before export.',
    ],
    zh: [
      '海报与小字提示词',
      '为海报指定准确文案、层级和间距。导出前检查拼写与可读性。',
    ],
    ja: [
      'ポスターと小さな文字のプロンプト',
      '正確な文言、情報の優先順位、間隔を指定します。書き出し前に表記と読みやすさを確認します。',
    ],
    es: [
      'Prompts para carteles y texto pequeño',
      'Especifica palabras exactas, jerarquía y espaciado. Revisa ortografía y legibilidad antes de exportar.',
    ],
  },
};
export function launchMetadata(path: string, locale: ContentLocale) {
  if (path.endsWith('how-to-use')) {
    const { title, h1, description } = howToCopy[locale];
    return { title, h1, description };
  }
  const key = path.replace('/prompts/', '') as keyof typeof collections;
  if (key in collections) {
    const [h1, description] = collections[key][locale];
    return { title: `${h1} | Seedream 5.5`, h1, description };
  }
  if (locale !== 'es') return undefined;
  const pages: Record<string, [string, string, string]> = {
    '/examples': [
      'Ejemplos y prompts de Seedream 5.5',
      'Ejemplos Seedream 5.5 para adaptar',
      'Explora ejemplos de productos, edición, recursos transparentes, carteles y retratos. Carga un prompt y ajústalo a tu encargo.',
    ],
    '/seedream-5-5-pro': [
      'Seedream 5.5 Pro: novedades e información confirmada',
      'Seedream 5.5 Pro: qué se ha confirmado',
      'ByteDance Seed anunció una futura versión Pro el 9 de noviembre. Ese anuncio no confirmó fecha de lanzamiento, precio ni especificaciones de API para Pro.',
    ],
    '/blog/seedream-5-5-price-per-image': [
      'Precio por imagen de Seedream 5.5 y créditos',
      '¿Cuántos créditos cuesta una imagen Seedream 5.5?',
      'Una generación estándar utiliza 12 créditos y una edición estándar con una referencia utiliza 14. El presupuesto final depende del tamaño, las referencias y la cantidad de resultados.',
    ],
  };
  const row = pages[path];
  return row ? { title: row[0], h1: row[1], description: row[2] } : undefined;
}
