import { Link } from '@/core/i18n/navigation';
import type { ContentLocale } from '@/config/locale/content';

// Editorial guidance, not benchmark results. Provider capabilities and this
// site's available controls are deliberately described separately.
const details = {
  midjourney: {
    source:
      'https://docs.midjourney.com/hc/en-us/articles/32764383466893-Editor',
    en: [
      'Choose by editing workflow',
      'Start with Seedream 5.5 when your task is a sequence of written changes to an existing image. Consider Midjourney when selecting and arranging regions in its dedicated Editor is central to your process. This is a workflow distinction, not a quality ranking.',
      'Midjourney documents an Editor with layers, selection and erasing. Transparent regions are regenerated; Retexture is a separate whole-image operation. A written “keep this unchanged” instruction and a manually erased region are different inputs, so compare the finished task rather than pretending the controls are identical.',
      'Seedream can be opened in the generator on this site. Midjourney is not in our model selector: run that side of the comparison in Midjourney and bring the exported files into the same review. Do not assume an editing mask or layer stack transfers between the two.',
      'For a product campaign, keep the same source photo and target composition. In Seedream, request one background change; in Midjourney, mark the region to replace. Compare product silhouette, shadows and unintended changes at the same display size. Record manual selection time as well as retries.',
      'This site charges credits for Seedream requests. Midjourney usage is billed separately under its own plan; our credit balance does not buy Midjourney generations. Compare total task cost and editing time, not a direct conversion between credits and plan allowances.',
    ],
    zh: [
      '按编辑方式选择',
      '如果任务是对已有图片连续提出文字修改，可以先试 Seedream 5.5；如果制作流程依赖在专用 Editor 中手动选择、摆放和擦除区域，可以考虑 Midjourney。这是工作流建议，不是画质排名。',
      'Midjourney 的 Editor 文档介绍了图层、选区与擦除：透明区域会重新生成，Retexture 则是另一项全图操作。文字中的“保持不变”和手动擦除区域是不同输入，应比较任务完成情况，而不是假设控件完全对应。',
      '本站生成器可使用 Seedream；模型列表没有 Midjourney。请在 Midjourney 中完成另一组操作，再导出文件进行统一检查。不要假定编辑蒙版或图层能在两个工具之间直接传递。',
      '制作产品广告时，使用同一张源图和目标构图。Seedream 只要求更换背景，Midjourney 则标出需要替换的区域。按相同显示尺寸检查产品轮廓、阴影和意外变化，同时记录手动选择区域的时间与重试次数。',
      '本站的 Seedream 请求消耗积分，Midjourney 由其自己的套餐单独计费；本站积分不能用于 Midjourney。比较整个任务的费用与编辑时间，不要直接把积分换算成另一平台的套餐额度。',
    ],
    ja: [
      '編集の進め方で選ぶ',
      '既存画像に文章で変更を重ねるなら、まず Seedream 5.5 を試せます。専用 Editor で領域を選び、配置し、消す作業が中心なら Midjourney も候補です。これは制作手順の提案であり、画質の順位ではありません。',
      'Midjourney の Editor 文書ではレイヤー、選択、消去を説明しています。透明な領域を再生成する操作と、画像全体を変える Retexture は別です。「維持する」という文章と手動の消去範囲は異なる入力なので、同じ操作とみなさず完成した仕事を比較します。',
      'このサイトの生成画面では Seedream を使えますが、Midjourney はモデル一覧にありません。Midjourney 側はそのサービスで操作し、書き出したファイルを比較してください。マスクやレイヤーをそのまま移せるとは限りません。',
      '商品広告なら同じ元写真と目標構図を用意します。Seedream には背景だけの変更を指示し、Midjourney では置き換える領域を指定します。同じ表示サイズで商品の輪郭、影、意図しない変化を確認し、選択操作の時間と再試行も記録します。',
      'このサイトの Seedream はクレジットで課金されます。Midjourney は独自プランによる別料金で、当サイトの残高は使えません。クレジットとプランの枠を直接換算せず、作業全体の費用と編集時間を比べてください。',
    ],

    es: [
      'Seleccionar por edición',
      'Si la tarea es proponer continuamente modificaciones de texto a imágenes existentes, puedes probar Seedream 5.5 primero; Si el proceso de producción se basa en seleccionar, colocar y borrar áreas manualmente en un editor dedicado, puede considerar Midjourney. Esta es una sugerencia de flujo de trabajo, no una clasificación de calidad de imagen.',
      'La documentación del Editor de Midjourney explica las capas, las selecciones y el borrado: las áreas transparentes se regeneran y la retextura es otra operación de imagen completa. "Mantener sin cambios" en el texto y borrar manualmente el área son entradas diferentes y la finalización de la tarea debe compararse en lugar de asumir que los controles corresponden exactamente.',
      'El generador de este sitio funciona con Seedream; la lista de modelos no incluye Midjourney. Complete otro conjunto de operaciones en Midjourney y luego exporte el archivo para una inspección unificada. No asuma que las máscaras o capas de edición se pueden transferir directamente entre las dos herramientas.',
      'Al crear anuncios de productos, utilice la misma imagen de origen y composición de destino. Seedream solo pide que se reemplace el fondo, mientras que Midjourney resalta las áreas que necesitan ser reemplazadas. Verifique los contornos de los productos, las sombras y los cambios inesperados en el mismo tamaño de pantalla, mientras registra el tiempo y los reintentos de selección manual de áreas.',
      'Las solicitudes de Seedream de este sitio consumen puntos y Midjourney se factura por separado mediante su propio paquete; Los puntos de este sitio no se pueden utilizar para Midjourney. Compare el costo de toda la tarea con el tiempo de edición y no convierta directamente los puntos en el monto de un paquete en otra plataforma.',
    ],
  },
  'gpt-image-2-5': {
    source: 'https://fal.ai/gpt-image-2.5',
    en: [
      'Compare quality settings as well as the model name',
      'Try Seedream 5.5 for an edit sequence with explicit changes and preserved elements. Consider GPT Image 2.5 when you want to explore the quality controls exposed by its selected variant. First decide the required output size and acceptable text errors; a model label alone is not a reproducible setup.',
      'fal lists Flare and Sunburst variants for GPT Image 2.5 and documents quality settings. The link on this page selects Sunburst on our site. Results from another variant or quality level should be recorded separately, even when the prompt is identical.',
      'Use the generator’s controls for the selected model. Provider API options are not a promise that every setting is exposed here. Match the delivered dimensions and requested background, and inspect the exported file rather than relying on the preview.',
      'For a bilingual poster, lock the exact headline, small print and line breaks. Compare missing characters, unintended extra text and the space reserved for the logo. Then request one date change and check whether the other text and layout survive. Save the variant and quality setting with each output.',
      'The provider bills API usage separately from our retail credits. On this site, use the request quote after selecting model, quality, size and output count. Compare credits per accepted poster, including retries; do not label different quality tiers as an equal-cost benchmark.',
    ],
    zh: [
      '比较模型，也比较质量档位',
      '需要连续修改并明确保留元素时，可以先试 Seedream 5.5；希望探索所选版本提供的质量档位时，可以考虑 GPT Image 2.5。先确定交付尺寸和可接受的文字错误，仅记录模型名称不足以复现设置。',
      'fal 列出了 GPT Image 2.5 的 Flare 和 Sunburst 版本及质量设置。本页入口选择本站的 Sunburst。即使提示词相同，不同版本或质量档位的结果也应分开记录。',
      '以本站所选模型实际显示的控件为准；供应商 API 提供的选项不代表本站全部开放。统一交付尺寸与背景要求，检查导出的文件，不只看预览。',
      '测试双语海报时，固定标题、小字和换行，检查缺字、多余文字与 Logo 留白。随后只修改日期，观察其他文字和布局是否保留。每张输出都应附上版本与质量档位。',
      '供应商 API 费用与本站零售积分是两套计费。本站应在选择模型、质量、尺寸和数量后查看请求报价。按包含重试的每张合格海报消耗比较，不要把不同质量档位描述为等成本测试。',
    ],
    ja: [
      'モデル名だけでなく品質設定も比較する',
      '変更箇所と維持する要素を指定して編集を重ねるなら Seedream 5.5 を試せます。選んだバリアントの品質設定を試したい場合は GPT Image 2.5 も候補です。まず納品サイズと許容できる文字の誤りを決めます。モデル名だけでは条件を再現できません。',
      'fal は GPT Image 2.5 の Flare と Sunburst、および品質設定を案内しています。このページのリンクは当サイトの Sunburst を選択します。同じプロンプトでも、別のバリアントや品質設定の結果は分けて記録してください。',
      '選択したモデルの画面にある設定を使います。提供元 API の全項目を当サイトで使えるとは限りません。納品寸法と背景条件をそろえ、プレビューだけでなく書き出したファイルを確認します。',
      '二言語ポスターなら見出し、小さな文字、改行を固定します。欠けた文字、余分な文章、ロゴ用の余白を比べ、その後は日付だけ変更して他の文字と配置が保たれるかを確認します。各画像にバリアントと品質設定を記録します。',
      '提供元の API 料金と当サイトのクレジットは別です。当サイトではモデル、品質、サイズ、枚数を選んだ後の見積もりを確認します。再試行を含む採用画像1枚の消費量を比べ、異なる品質設定を同額のテストと呼ばないでください。',
    ],

    es: [
      'Compara modelos y también compara niveles de calidad.',
      'Cuando necesite modificar continuamente y preservar explícitamente elementos, puede probar Seedream 5.5 primero; Cuando desee explorar los niveles de calidad que ofrece la versión elegida, puede considerar GPT Image 2.5. Primero determine las dimensiones de entrega y los errores de texto aceptables. Simplemente registrar el nombre del modelo no es suficiente para reproducir la configuración.',
      'fal enumera las versiones Flare y Sunburst y las configuraciones de calidad de GPT Image 2.5. Para ingresar a esta página, seleccione Sunburst en este sitio. Incluso si las palabras clave son las mismas, los resultados para diferentes versiones o niveles de calidad deben registrarse por separado.',
      'Prevalecerán los controles efectivamente mostrados en el modelo seleccionado en este sitio; Las opciones proporcionadas por la API del proveedor no significan que todas las opciones en este sitio estén abiertas. Unifique el tamaño de entrega y los requisitos de fondo, verifique los archivos exportados, no solo la vista previa.',
      'Cuando pruebe carteles bilingües, corrija el título, las fuentes pequeñas y los saltos de línea, y compruebe si faltan palabras, texto adicional y espacios en blanco para el logotipo. Luego solo modifique la fecha y observe si se conservan otros textos y diseños. Cada resultado debe ir acompañado de su versión y nivel de calidad.',
      'Las tarifas de API de proveedores y los puntos de venta minorista de este sitio se facturan en dos conjuntos. Solicitar una cotización debe consultarse en este sitio luego de seleccionar el modelo, calidad, tamaño y cantidad. Compare por consumo por cartel calificado, incluidos los reintentos, y no describa diferentes niveles de calidad como pruebas de igual costo.',
    ],
  },
  'seedream-5-0-pro': {
    source: 'https://fal.ai/seedream-5.0',
    en: [
      'Separate the existing Pro workflow from the newer model',
      'Keep Seedream 5.0 Pro as a comparison point when you already have approved prompts or production images made with it. Try Seedream 5.5 on the specific revisions that matter to your next delivery. A newer version does not establish that every existing prompt will improve.',
      'fal describes Seedream 5.0 Pro generation and editing, including multilingual layouts. ByteDance’s Seedream 5.5 material highlights iterative editing and transparent assets. These are documented capabilities, not measurements from a controlled test on this site.',
      'Seedream 5.0 Pro and Seedream 5.5 are separate selections here. The “Pro” in 5.0 Pro does not mean the same thing as a future or separately announced 5.5 Pro product. Record the complete model label, input images and exported dimensions for each run.',
      'Use a previously approved packaging image. First change one printed line, then change only the lighting. Check letter shapes, alignment, package edges and whether the second edit reverses the first. Include the original approved image in the review so a merely different result is not mistaken for an improvement.',
      'Check each model’s request quote with the same output count and comparable dimensions. Generation and reference-image editing can have different credit costs. An existing 5.0 Pro budget is not evidence of a 5.5 price; measure the total credits needed to reach an accepted revision.',
    ],
    zh: [
      '区分已有 Pro 工作流与新版本',
      '如果已有用 Seedream 5.0 Pro 验收的提示词或生产图片，保留它作为对照；再用 Seedream 5.5 测试下一次交付真正需要的修改。版本更新本身不能证明每条旧提示词都会改善。',
      'fal 介绍了 Seedream 5.0 Pro 的生成、编辑及多语言排版能力；字节跳动的 Seedream 5.5 资料重点展示连续编辑与透明素材。这些是公开能力说明，不是本站受控测试得出的成绩。',
      '本站将 Seedream 5.0 Pro 与 Seedream 5.5 分开列出。5.0 Pro 名称中的 Pro 不等于另行公布或后续推出的 5.5 Pro。每次运行请记录完整模型名、输入图和导出尺寸。',
      '取一张已经验收的包装图，先只改一行文字，再只调整光照。检查字形、对齐、包装边缘，以及第二轮是否撤销第一轮的修改。保留已验收原图作对照，避免把“不同”误判为“更好”。',
      '在输出数量相同、尺寸可比时查看各模型的请求报价。生成与带参考图编辑可能消耗不同积分；现有 5.0 Pro 预算不能代表 5.5 的价格。记录得到合格修改所需的总积分。',
    ],
    ja: [
      '既存の Pro 制作手順と新しいモデルを分けて考える',
      'Seedream 5.0 Pro で承認済みのプロンプトや制作画像があるなら、それを比較対象として残します。次の納品で必要な修正を Seedream 5.5 で試してください。新しい版だからすべての既存プロンプトが改善するとは限りません。',
      'fal は Seedream 5.0 Pro の生成、編集、多言語レイアウトを案内しています。ByteDance の Seedream 5.5 資料は反復編集と透過素材を紹介しています。これらは公開された機能説明で、当サイトの管理された比較実験の成績ではありません。',
      '当サイトでは Seedream 5.0 Pro と Seedream 5.5 は別の選択肢です。5.0 Pro の Pro は、別途発表される 5.5 Pro 製品と同じ意味ではありません。完全なモデル名、入力画像、書き出し寸法を記録します。',
      '承認済みのパッケージ画像で、まず印刷文字の1行だけを変更し、次に照明だけを変えます。文字形、位置、箱の輪郭と、2回目の編集で最初の修正が戻っていないかを確認します。元の承認画像も並べ、違いを改善と取り違えないようにします。',
      '枚数と比較可能な寸法をそろえて各モデルの見積もりを確認します。生成と参照画像を使う編集で消費量が異なる場合があります。既存の 5.0 Pro 予算を 5.5 の料金とみなさず、採用できる修正までの合計クレジットを記録します。',
    ],

    es: [
      'Diferenciar entre los flujos de trabajo Pro existentes y las nuevas versiones',
      'Si ya existe una palabra o imagen de producción para su aceptación usando Seedream 5.0 Pro, manténgala como control; luego use Seedream 5.5 para probar los cambios que realmente se necesitan para la próxima entrega. Las actualizaciones de versión por sí solas no prueban que todas las palabras antiguas mejorarán.',
      'fal presentó las capacidades de generación, edición y composición tipográfica en varios idiomas de Seedream 5.0 Pro; Los materiales Seedream 5.5 de ByteDance se centraron en la edición continua y materiales transparentes. Estas son declaraciones públicas de competencia, no resultados de pruebas controladas en este sitio.',
      'Este sitio enumera Seedream 5.0 Pro y Seedream 5.5 por separado. El Pro con el nombre 5.0 Pro no es igual al 5.5 Pro que se anunciará o lanzará más adelante. Registre el nombre completo del modelo, el dibujo de entrada y las dimensiones exportadas para cada ejecución.',
      'Tome una fotografía de empaque aprobada, primero cambie solo una línea de texto y luego ajuste solo la iluminación. Comprueba los glifos, la alineación, los bordes envolventes y si la segunda pasada deshace los cambios de la primera. Conserve los dibujos originales aceptados para compararlos y evitar juzgar erróneamente “diferente” como “mejor”.',
      'Vea las cotizaciones solicitadas para cada modelo cuando la producción sea la misma cantidad y las dimensiones sean comparables. Generar y editar con imágenes de referencia puede costar diferentes puntos; El presupuesto actual de 5.0 Pro no puede representar el precio de 5.5. Registre el número total de puntos necesarios para obtener una modificación calificada.',
    ],
  },
  'nano-banana-2-1': {
    source: 'https://fal.ai/models/google/nano-banana-2.1',
    en: [
      'Choose the deliverable before the resolution tier',
      'Try Seedream 5.5 when preserving specific elements through successive edits is your main question. Consider Nano Banana 2.1 when you need to evaluate the 1K, 2K and 4K choices available in its workflow. Larger dimensions alone do not prove better detail or more accurate text.',
      'fal documents generation and a separate editing endpoint for Nano Banana 2.1, with 1K, 2K and 4K output choices. Its provider documentation also covers options beyond the basic prompt. Only rely on options actually shown in this site’s generator; a provider feature is not automatically enabled here.',
      'Select Nano Banana 2.1 before choosing its resolution. Seedream 5.5 uses its own size controls, so identical-looking labels are not enough: inspect the downloaded pixel dimensions and compare at the size used in the final design.',
      'For a catalog image, keep one product reference and request the same background and framing. Compare label spelling, material texture and edge quality at the intended crop. Then test a higher resolution only if the smaller result fails the delivery requirement; record whether it fixes the actual defect.',
      'Changing Nano Banana’s resolution changes the request cost on this site, and multiple outputs multiply the selected unit cost. Compare the final quote for each setup and the credits per accepted catalog image, rather than treating every generation as one interchangeable unit.',
    ],
    zh: [
      '先确定交付，再选择分辨率',
      '重点是连续修改中保留特定元素时，可以先试 Seedream 5.5；需要评估 1K、2K、4K 输出选择时，可以考虑 Nano Banana 2.1。更大的像素尺寸不自动意味着更多有效细节或更准确的文字。',
      'fal 为 Nano Banana 2.1 提供生成和独立编辑端点，并列出 1K、2K、4K 输出。供应商文档还介绍了基本提示词以外的选项。本站使用时以生成器实际显示的选项为准，不能假设供应商功能已全部接入。',
      '先选择 Nano Banana 2.1，再选择它的分辨率。Seedream 5.5 有自己的尺寸控件，因此不能仅凭相似标签比较；应检查下载文件的像素尺寸，并按最终设计中的使用大小查看。',
      '测试商品目录图时，固定一张产品参考图、背景与取景。按最终裁切检查标签拼写、材质与边缘。只有较小尺寸不能满足交付要求时，再测试更高分辨率，并记录它是否修复了真正的问题。',
      '本站 Nano Banana 的分辨率会影响请求费用，多张输出会乘以所选档位的单图费用。比较各组最终报价与每张合格商品图消耗的积分，不要把每次生成视作价格相同的单位。',
    ],
    ja: [
      '解像度より先に納品条件を決める',
      '繰り返す編集で特定の要素を維持したいなら Seedream 5.5 を試せます。1K、2K、4K の出力を検討するなら Nano Banana 2.1 も候補です。ピクセル数が大きいだけで、有効な細部や文字の正確さが増すとは限りません。',
      'fal は Nano Banana 2.1 の生成と独立した編集エンドポイント、1K、2K、4K の出力を案内しています。提供元の文書には基本プロンプト以外の設定もありますが、当サイトでは生成画面に表示される項目を使ってください。すべての提供元機能が接続されているとは限りません。',
      'Nano Banana 2.1 を選択してから解像度を選びます。Seedream 5.5 には別のサイズ設定があるため、似たラベルだけで比較せず、ダウンロードした画像の寸法を確認し、納品物で使う大きさで見比べます。',
      '商品カタログなら参照画像、背景、構図を固定します。最終的な切り抜きでラベルの綴り、質感、輪郭を確認します。小さいサイズが納品条件を満たさない場合に高解像度を試し、実際の問題が直ったかを記録します。',
      '当サイトでは Nano Banana の解像度によって料金が変わり、複数枚では選んだ単価に枚数を掛けます。各条件の見積もりと採用画像1枚あたりのクレジットを比較し、すべての生成を同じ料金の単位として扱わないでください。',
    ],

    es: [
      'Primero confirma la entrega y luego elige la resolución.',
      'El punto es que al conservar elementos específicos en modificaciones continuas, puedes probar Seedream 5.5 primero; cuando necesite evaluar opciones de salida de 1K, 2K y 4K, puede considerar Nano Banana 2.1. Un tamaño de píxel más grande no significa automáticamente detalles más efectivos ni texto más preciso.',
      'fal proporciona puntos finales de compilación y edición independiente para Nano Banana 2.1 y enumera salidas de 1K, 2K y 4K. La documentación del proveedor también describe opciones más allá de las palabras básicas. Al utilizar este sitio prevalecerán las opciones efectivamente mostradas por el generador. No se puede dar por sentado que se haya accedido a todas las funciones del proveedor.',
      'Seleccione Nano Banana 2.1 primero y luego seleccione su resolución. Seedream 5.5 tiene sus propios controles de tamaño, por lo que las comparaciones no pueden basarse únicamente en etiquetas similares; Los archivos descargados deben verificarse para determinar las dimensiones en píxeles y verse en el tamaño utilizado en el diseño final.',
      'Al probar imágenes de catálogos de productos, corrija una imagen de referencia del producto, un fondo y un marco. Verifique la ortografía de la etiqueta, el material y los bordes antes del corte final. Cuando solo el tamaño más pequeño no cumple con los requisitos de entrega, pruebe la resolución más alta y documente si soluciona el problema real.',
      'La resolución de Nano Banana en este sitio afectará la tarifa de solicitud y las salidas múltiples se multiplicarán por la tarifa de imagen única del rango seleccionado. Compare la cotización final de cada grupo con los puntos consumidos por cada imagen de producto calificada y no trate a cada generación como una unidad con el mismo precio.',
    ],
  },
} as const;

export function SeedreamComparisonDetails({
  slug,
  locale,
}: {
  slug: string;
  locale: ContentLocale;
}) {
  const entry = details[slug as keyof typeof details];
  if (!entry) return null;
  const copy = entry[locale];
  const labels = {
    en: [
      'Provider documentation',
      'Using these models here',
      'A task worth comparing',
      'Compare costs',
      'Reviewed November 21, 2026. This is a documented workflow comparison, not a scored benchmark.',
      'Seedream 5.5 documentation',
      'Other model documentation',
      'Current plans and credits',
    ],
    zh: [
      '供应商公开说明',
      '在本站如何使用',
      '值得测试的具体任务',
      '如何比较成本',
      '核查日期：2026 年 11 月 21 日。本文基于公开资料与现有工作流，不是带评分的实测榜单。',
      'Seedream 5.5 官方资料',
      '另一模型的资料',
      '当前套餐与积分',
    ],
    ja: [
      '提供元の公開資料',
      '当サイトでの利用',
      '比較する具体的な作業',
      '費用の比べ方',
      '確認日：2026年11月21日。公開資料と制作手順に基づく比較で、採点付きの実測ではありません。',
      'Seedream 5.5 の公式資料',
      '比較モデルの資料',
      '現在のプランとクレジット',
    ],

    es: [
      'Declaración de divulgación del proveedor',
      'Cómo utilizar este sitio',
      'Tareas específicas que vale la pena probar',
      'Cómo comparar costos',
      'Fecha de verificación: 21 de noviembre de 2026. Este artículo se basa en información pública y flujos de trabajo existentes, y no es una lista de prueba real con calificaciones.',
      'Información oficial de Seedream 5.5',
      'Datos de otro modelo',
      'Paquetes y puntos actuales.',
    ],
  }[locale];
  return (
    <section className="my-8 space-y-6" data-comparison-details={slug}>
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">{copy[0]}</h2>
        <p>{copy[1]}</p>
      </div>
      {copy.slice(2).map((paragraph, index) => (
        <div className="space-y-2" key={labels[index]}>
          <h3 className="text-lg font-semibold">{labels[index]}</h3>
          <p>{paragraph}</p>
        </div>
      ))}
      <p className="text-muted-foreground text-sm">{labels[4]}</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm underline">
        <li>
          <a href="https://seed.bytedance.com/en/seedream5_5">{labels[5]}</a>
        </li>
        <li>
          <a href={entry.source}>{labels[6]}</a>
        </li>
        <li>
          <Link href="/pricing">{labels[7]}</Link>
        </li>
      </ul>
    </section>
  );
}
