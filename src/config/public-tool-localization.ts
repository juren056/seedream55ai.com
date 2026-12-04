import type { CreativeToolId } from '@/config/creative-tools';
import type { ContentLocale } from '@/config/locale/content';
import { esToolCopy } from '@/config/locale/spanish-workspace-copy';

type ToolCopy = readonly [name: string, summary: string];

export const publicToolTranslations = {
  zh: {
    T01: ['AI 图片生成器', '用文字描述主体、构图和光线，生成图片并检查输出。'],
    T02: ['AI 图片编辑器', '上传参考图，指明要改的内容与应保留的细节。'],
    T03: ['图片背景移除', '分离照片主体，检查边缘并导出透明 PNG。'],
    T04: ['更换图片背景', '将主体放在纯色、渐变或新场景中。'],
    T05: ['给图片添加阴影', '调整阴影的透明度、模糊和偏移。'],
    T06: ['AI 图片打光', '选择光线方向和氛围，检查主体的颜色与阴影。'],
    T07: ['图片物体移除', '框选要移除的物体，并检查填补区域的边缘。'],
    T08: ['AI 局部重绘', '标记需要替换的区域，并描述填补内容。'],
    T09: ['AI 图片扩展', '扩展画布边界，保留原图的尺寸和构图。'],
    T10: ['AI 图片放大', '以 2 倍或 4 倍放大图片，并比较输出尺寸。'],
    T11: ['图片图层编辑器', '排列、隐藏、锁定图层并调整透明度。'],
    T12: ['给图片加字', '放置独立的文字图层，调整大小、颜色和位置。'],
    T13: ['在线图片编辑器', '在浏览器中调整裁剪、旋转和翻转，再导出文件。'],
    T14: ['批量图片编辑', '为一组图片选择相同的处理操作，逐张检查结果。'],
    T15: ['图片尺寸调整', '设置目标宽高和适配方式，预览后导出。'],
    T16: ['品牌素材包', '在一个项目里保存配色、标志和风格方向。'],
    T17: ['商品套图生成', '从同一件商品生成白底图、场景图或广告构图。'],
    T18: ['图片转 SVG', '将适合追踪轮廓的图片转换成矢量图。'],
    T19: ['SVG 编辑器', '预览和调整 SVG 的颜色与尺寸。'],
    T20: ['AI 标志生成器', '用名称和风格说明探索字标、图标和组合标志。'],
    T21: ['设计模板', '用预设版式开始商品、活动与社交素材设计。'],
    T22: ['草图生成图片', '上传草图或在画布上绘制，作为布局参考。'],
    T23: ['标注并编辑图片', '用框、箭头或画笔标记修改区域。'],
    T24: ['提示词制作与分享', '整理可复用的创作指令，再检查分享内容。'],
    T25: ['图片工作流编排', '按顺序准备编辑、增强和导出步骤，并检查各步成本。'],
  },
  ja: {
    T01: [
      'AI画像ジェネレーター',
      '被写体、構図、光を文章で指定し、生成した画像を確認します。',
    ],
    T02: [
      'AI画像編集',
      '参照画像をアップロードし、変更する箇所と残す部分を指定します。',
    ],
    T03: [
      '画像の背景除去',
      '写真から被写体を切り抜き、輪郭を確認して透過 PNG に書き出します。',
    ],
    T04: [
      '画像の背景変更',
      '被写体を単色、グラデーション、別の風景に重ねます。',
    ],
    T05: ['画像に影を追加', '影の濃さ、ぼかし、位置を調整します。'],
    T06: [
      'AI画像の照明調整',
      '光の向きと雰囲気を選び、被写体の色と影を確認します。',
    ],
    T07: [
      '写真から物体を消す',
      '消す範囲を選び、補完された部分の境界を確認します。',
    ],
    T08: ['AI部分修正', '置き換える部分を選択し、追加したい内容を指定します。'],
    T09: [
      '画像の外側を拡張',
      '元画像を引き伸ばさず、キャンバスの外側を補います。',
    ],
    T10: [
      'AI画像アップスケーラー',
      '画像を2倍または4倍に拡大し、出力サイズを比較します。',
    ],
    T11: [
      '画像のレイヤー編集',
      'レイヤーの順番、表示、ロック、不透明度を調整します。',
    ],
    T12: [
      '画像に文字を入れる',
      '文字を別レイヤーに置き、サイズ、色、位置を調整します。',
    ],
    T13: [
      'オンライン画像編集',
      'ブラウザーで画像を切り抜き、回転、反転して書き出します。',
    ],
    T14: [
      '画像の一括編集',
      '同じ処理を複数の画像に適用し、個別に結果を確認します。',
    ],
    T15: [
      '画像サイズ変更',
      '幅と高さ、配置方法を指定して、プレビューしてから書き出します。',
    ],
    T16: ['ブランドキット', '配色、ロゴ、制作の方向性をまとめて管理します。'],
    T17: [
      '商品画像セット作成',
      '同じ商品から白背景、使用シーン、広告向けの画像を作ります。',
    ],
    T18: [
      '画像を SVG に変換',
      '輪郭を追跡しやすい画像をベクター形式に変換します。',
    ],
    T19: ['SVG エディター', 'SVG をプレビューし、色やサイズを調整します。'],
    T20: [
      'AIロゴジェネレーター',
      '名前とデザインの指示から文字ロゴやアイコンの案を作ります。',
    ],
    T21: [
      'デザインテンプレート',
      '商品、イベント、SNS 向けに用意された配置から始めます。',
    ],
    T22: [
      'スケッチから画像を生成',
      'アップロードしたスケッチやキャンバスに描いた絵を構図の参考にします。',
    ],
    T23: [
      '画像に印を付けて編集',
      '四角、矢印、ブラシで変更する場所を示します。',
    ],
    T24: [
      'プロンプトの作成と共有',
      '再利用できる指示を組み立て、共有前に内容を確認します。',
    ],
    T25: [
      '画像ワークフローの作成',
      '編集、画質調整、書き出しを順に組み立て、各工程の費用を確認します。',
    ],
  },

  es: {
    T01: [
      'Generador de imágenes con IA',
      'Describe qué quieres crear, la composición y la luz. Genera la imagen y revisa el resultado.',
    ],
    T02: [
      'Editor de imágenes con IA',
      'Sube una referencia y describe por separado qué cambiar y qué conservar.',
    ],
    T03: [
      'Eliminar fondos',
      'Aísla el sujeto de una foto, revisa los bordes y descarga un PNG transparente.',
    ],
    T04: [
      'Cambiar el fondo',
      'Coloca el sujeto sobre un color liso, un degradado o una nueva escena.',
    ],
    T05: [
      'Añadir sombras',
      'Ajusta la opacidad, el desenfoque y la posición de la sombra.',
    ],
    T06: [
      'Iluminar imágenes con IA',
      'Elige la dirección de la luz y el ambiente, y revisa los colores y las sombras.',
    ],
    T07: [
      'Eliminar objetos',
      'Marca el objeto que quieres eliminar y revisa los bordes del relleno.',
    ],
    T08: [
      'Relleno generativo',
      'Pinta la zona que quieres editar y describe el contenido que debe sustituirla.',
    ],
    T09: [
      'Ampliar el lienzo',
      'Amplía el lienzo conservando la imagen original como punto de partida.',
    ],
    T10: [
      'Ampliar imágenes con IA',
      'Amplía la imagen 2× o 4× y comprueba sus dimensiones.',
    ],
    T11: [
      'Editor de capas',
      'Ordena, oculta y bloquea capas y ajusta su opacidad.',
    ],
    T12: [
      'Añadir texto',
      'Añade una capa de texto independiente y ajusta tamaño, color y posición.',
    ],
    T13: [
      'Editor de imágenes en línea',
      'Recorta, gira o voltea la imagen en el navegador y exporta el archivo.',
    ],
    T14: [
      'Editar imágenes por lotes',
      'Aplica una misma operación a varias imágenes y revisa cada resultado.',
    ],
    T15: [
      'Cambiar tamaño',
      'Define anchura, altura y ajuste de la imagen, previsualiza y exporta.',
    ],
    T16: [
      'Kit de marca',
      'Guarda colores, logotipos y pautas de estilo en un proyecto.',
    ],
    T17: [
      'Crear un conjunto de fotos de producto',
      'Crea fotos de estudio, escenas de uso o anuncios del mismo producto.',
    ],
    T18: [
      'Convertir imagen a SVG',
      'Convierte imágenes de contornos definidos en gráficos vectoriales.',
    ],
    T19: [
      'Editor SVG',
      'Previsualiza un SVG y ajusta sus colores y dimensiones.',
    ],
    T20: [
      'Generador de logotipos',
      'Explora logotipos tipográficos, símbolos y combinaciones a partir de un nombre y un estilo.',
    ],
    T21: [
      'Plantillas de diseño',
      'Empieza un diseño de producto, evento o redes sociales con una plantilla.',
    ],
    T22: [
      'De boceto a imagen',
      'Sube o dibuja un boceto como referencia de composición.',
    ],
    T23: [
      'Anotar y editar imágenes',
      'Marca cambios con recuadros, flechas o pinceles.',
    ],
    T24: [
      'Crear y compartir prompts',
      'Organiza instrucciones reutilizables y revisa qué información compartirás.',
    ],
    T25: [
      'Flujos de trabajo de imágenes',
      'Prepara una secuencia de edición, mejora y exportación y revisa el costo de cada paso.',
    ],
  },
} satisfies Record<'zh' | 'ja' | 'es', Record<CreativeToolId, ToolCopy>>;

export function publicToolTranslation(
  tool: CreativeToolId,
  locale: ContentLocale
) {
  return locale === 'en' || tool === 'T03'
    ? undefined
    : publicToolTranslations[locale][tool];
}

export const publicToolWorkspaceCopy = {
  zh: {
    controls: '设置输入',
    stage: '预览结果',
    upload: '上传图片',
    uploadMany: '上传多张图片',
    fileHint: '支持 PNG、JPG 或 WebP，每张最多 10 MB。',
    example: '使用示例图片',
    inspect: '下载或继续编辑前请检查输出。',
    open: '打开工作台',
    run: '开始处理',
    cost: (count: number) => `${count} 积分`,
    fromCost: (count: number) => `${count} 积分起`,
    offline: '此功能暂时不可用。',
    checking: '正在检查可用性…',
    signIn: '登录后继续',
    localNote: '预览在浏览器中进行。使用收费功能前，请查看所选模型和积分报价。',
  },
  ja: {
    controls: '入力を設定',
    stage: '結果をプレビュー',
    upload: '画像をアップロード',
    uploadMany: '複数の画像をアップロード',
    fileHint: 'PNG、JPG、WebP に対応。1 枚あたり最大 10 MB。',
    example: 'サンプル画像を使う',
    inspect: 'ダウンロードや続けて編集する前に出力を確認します。',
    open: '制作画面を開く',
    run: '処理を開始',
    cost: (count: number) => `${count} クレジット`,
    fromCost: (count: number) => `${count} クレジットから`,
    offline: 'この機能は現在利用できません。',
    checking: '利用可否を確認中…',
    signIn: 'ログインして続ける',
    localNote:
      'プレビューはブラウザーで行います。有料の処理を実行する前に、モデルと必要なクレジットを確認してください。',
  },

  es: esToolCopy,
};

export const publicToolReview = {
  zh: {
    T01: '先描述主体和构图，再指定光线和材质。对照简报检查细节，并按最终显示尺寸检查。',
    T02: '先上传清晰原图。把想修改的元素和必须保留的细节分开写，导出前与原图对照。',
    T03: '',
    T04: '背景色应让主体边缘易于辨认。合成后放大检查发丝、玻璃和接触阴影。',
    T05: '先调整偏移，让影子与物体接触。然后降低远端的对比度，检查光线方向是否一致。',
    T06: '每次尝试一种主光方向。对比商品颜色、材质和人物面部的变化。',
    T07: '选区可略大于要移除的物体，并为纹理重建留出空间。放大检查填补边缘。',
    T08: '只涂需要改动的部分。在提示词中写明填入什么，检查周边纹理和光线是否接得上。',
    T09: '先设置扩展方向，再描述原图边缘的光线、建筑或纹理。检查新旧区域的交界。',
    T10: '先选 2 倍做一张对照，再决定是否需要 4 倍。检查输出像素尺寸和边缘伪影。',
    T11: '上传多张图片，调整顺序、位置和透明度。锁定已完成图层再挪动其他元素。',
    T12: '先输入准确文字，再设置字号、颜色和对齐。导出后文字会成为图片的一部分。',
    T13: '先确定裁切范围，然后旋转或翻转。导出前确认应显示的内容仍在画面里。',
    T14: '先挑选尺寸和任务相近的图片，确认处理方式后再批量操作。逐张查看结果与失败状态。',
    T15: '希望保留完整画面时选择完整适配。允许裁切时可填满目标区域，导出前核对实际像素尺寸。',
    T16: '保存一份确认过的配色和标志。用精确色值记录各颜色，便于之后重用。',
    T17: '挑选轮廓和包装信息清楚的参考图。每张生成图都需要对照真实商品复核标志和形状。',
    T18: '先用边界清晰、颜色较少的图稿试转，再放大检查路径。复杂纹理往往需要手动清理。',
    T19: '粘贴或上传 SVG 并调整颜色和宽度。导出后检查缩放与轮廓，尤其注意旧文件中的复杂特效。',
    T20: '从短名称和清晰轮廓出发。缩到应用图标尺寸后复核辨识度，并核对商标与拼写。',
    T21: '按商品、活动或社交发帖等用途选版式，替换文字和参考图后进入相应工具。',
    T22: '用清楚的线条标记基本构图，再描述材质和场景。检查成图的空间关系是否符合草图。',
    T23: '给每个标注只安排一个改动，按编号写出要求，避免几个标记指向同一位置。',
    T24: '在可复用指令中使用明确的变量名。分享前查看预览并移除私密细节。',
    T25: '按顺序安排生成、编辑与导出。运行前查看最高积分估算，逐步复核中间结果。',
  },
  ja: {
    T01: '被写体と構図を決めてから光と質感を指定します。指示と細部を見比べ、実際の表示サイズでも確認します。',
    T02: '鮮明な元画像を用意します。変更する要素と残す部分を分けて入力し、書き出す前に元画像と見比べます。',
    T03: '',
    T04: '輪郭が見やすい背景色を選びます。合成した後は髪、ガラス、接地部分の影を拡大して確認します。',
    T05: 'まず影の位置を調整して物体に接地させます。離れた位置の影を薄くし、光の向きが揃っているか確認します。',
    T06: '主な光の方向を一つずつ試します。商品の色、材質、人物の顔の変化を元画像と見比べます。',
    T07: '消す物体の外側にも少し余白を取ります。出力を拡大し、補完部分の輪郭や模様を確認します。',
    T08: '修正したい箇所だけを塗り、置き換える内容を指定します。周囲の質感や照明と自然につながるかを確認します。',
    T09: '拡張する方向を選び、元画像の端にある光、建物、模様を説明します。新旧部分の継ぎ目を確認します。',
    T10: 'まず 2 倍の出力を見比べてから、4 倍が必要か判断します。ピクセル数と輪郭の乱れを確認します。',
    T11: '複数の画像を読み込み、重なる順序、位置、透明度を調整します。位置が決まったレイヤーはロックします。',
    T12: '文字を正確に入力し、サイズ、色、配置を調整します。書き出した画像では文字も画像の一部になります。',
    T13: '先に切り抜き範囲を決め、回転や反転を行います。書き出す前に必要な部分が残っているか確認します。',
    T14: '寸法と処理内容が近い画像をまとめ、操作を確認してから一括処理します。結果や失敗した画像は個別に確認します。',
    T15: '全体を残す場合は画像全体を収める設定を使います。切り抜ける場合は枠全体を使い、出力のピクセル数を確認します。',
    T16: '確認済みのロゴと配色を一つにまとめます。色は正確な値で記録すると別の制作でも再利用できます。',
    T17: '輪郭と表示が明瞭な商品画像を用意します。生成した画像ごとにロゴ、文字、形状を実物と照合します。',
    T18: '境界が明瞭で色数の少ない画像から試します。パスを拡大して確認し、複雑な質感は必要に応じて手直しします。',
    T19: 'SVG を貼り付けるかアップロードして色と幅を調整します。書き出した後に拡大表示と複雑な効果を確認します。',
    T20: '短い名前と分かりやすい輪郭から始めます。アイコンの大きさで見分けられるか確かめ、綴りや商標も確認します。',
    T21: '商品、イベント、SNS などの用途でレイアウトを選びます。文字や参考画像を入れ替え、対応するツールを開きます。',
    T22: 'はっきりした線で構図を描き、質感や場面を指定します。結果の位置関係がスケッチに沿っているか確認します。',
    T23: '注釈一つにつき一つの変更を、番号順に指定します。複数の印が同じ場所に重ならないようにします。',
    T24: '繰り返し使う指示には分かりやすい変数名を使います。共有前にプレビューし、個人的な情報を取り除きます。',
    T25: '生成、編集、書き出しを必要な順に並べます。実行前に最大クレジット数を確認し、途中の結果も各工程で見直します。',
  },

  es: {
    T01: 'Define primero el sujeto y la composición y después la luz y los materiales. Revisa la imagen según tu encargo y al tamaño de uso.',
    T02: 'Usa un original nítido. Separa qué cambiar de qué conservar y compara con la referencia antes de exportar.',
    T03: '',
    T04: 'Elige un fondo que permita distinguir los bordes. Amplía para revisar pelo, vidrio y sombra de contacto.',
    T05: 'Ajusta la posición para que la sombra toque el objeto. Reduce el contraste hacia el extremo y comprueba la dirección de la luz.',
    T06: 'Prueba una sola luz principal cada vez. Revisa cambios de color, materiales y rasgos del rostro.',
    T07: 'Marca una zona algo mayor que el objeto para dejar espacio al relleno. Amplía y revisa sus bordes.',
    T08: 'Pinta solo la zona que debe cambiar. Describe el relleno y comprueba la continuidad de texturas y luz.',
    T09: 'Define la dirección de ampliación y describe luz, arquitectura y texturas junto al borde original. Revisa la unión entre zonas.',
    T10: 'Prueba primero una ampliación 2× antes de decidir si necesitas 4×. Comprueba píxeles y posibles artefactos en los bordes.',
    T11: 'Añade imágenes y ajusta orden, posición y opacidad. Bloquea las capas terminadas antes de mover las demás.',
    T12: 'Introduce el texto exacto y ajusta tamaño, color y alineación. Al exportar, el texto pasa a formar parte de la imagen.',
    T13: 'Define el recorte antes de girar o voltear. Confirma que todo lo importante quede dentro del encuadre.',
    T14: 'Agrupa imágenes de tamaño y finalidad similares. Revisa cada salida y los posibles fallos después de procesarlas.',
    T15: 'Para conservar toda la imagen, usa el ajuste completo. Si permites recorte, llena el formato y verifica las dimensiones finales.',
    T16: 'Guarda una paleta y un logotipo aprobados. Registra los valores de color para reutilizarlos con precisión.',
    T17: 'Usa una referencia con contorno y etiqueta claros. Compara cada salida con el producto real para comprobar logotipo y forma.',
    T18: 'Prueba con bordes definidos y pocos colores. Amplía las rutas; las texturas complejas suelen requerir limpieza manual.',
    T19: 'Pega o sube un SVG y ajusta color y anchura. Revisa escala y contornos, especialmente si el archivo incluye efectos complejos.',
    T20: 'Empieza con un nombre corto y una silueta clara. Prueba el tamaño de icono y revisa ortografía y marcas existentes.',
    T21: 'Elige una plantilla según el destino, sustituye texto y referencias y continúa en la herramienta correspondiente.',
    T22: 'Dibuja la estructura principal o sube un boceto. Indica qué debe conservarse y qué materiales o luz quieres añadir.',
    T23: 'Usa marcas claras y describe cada cambio por separado. Comprueba que las anotaciones sean instrucciones y no parte del resultado.',
    T24: 'Define las variables reutilizables y elimina datos privados antes de compartir. Comprueba que el prompt mantenga su intención.',
    T25: 'Revisa el orden, la salida y el costo de cada paso antes de ejecutar. Comprueba los resultados intermedios.',
  },
} satisfies Record<'zh' | 'ja' | 'es', Record<CreativeToolId, string>>;
