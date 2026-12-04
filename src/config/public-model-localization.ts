import type { ContentLocale } from '@/config/locale/content';
import { esModelCopy } from '@/config/locale/spanish-workspace-copy';
import type { PublicModelPage } from '@/config/public-creative';

const summaries: Record<string, readonly [string, string]> = {
  'seedream-5-pro': [
    '使用 Seedream 5.0 Pro 生成高分辨率图片，或以参考图为起点修改商品、材质与构图。提交前可查看积分报价。',
    'Seedream 5.0 Pro で高解像度の画像を生成し、参照画像を使って商品、質感、構図を調整できます。実行前に必要なクレジットを確認できます。',
  ],
  'flux-2-pro': [
    '使用 FLUX.2 [pro] 探索构图、材质和灯光方向。参考编辑前，先在提示词里写清哪些特征需要保留。',
    'FLUX.2 [pro] で構図、質感、光の当て方を検討できます。参照画像を編集するときは、残したい特徴を指示に含めます。',
  ],
  'gpt-image-2.5-flare': [
    '用 GPT Image 2.5 Flare 生成或修改广告创意。先选择画幅和质量，再逐项检查构图、文字与商品细节。',
    'GPT Image 2.5 Flare で広告素材の候補を作成・編集できます。縦横比と品質を選び、構図、文字、商品の細部を順に確認します。',
  ],
  'gpt-image-2.5-sunburst': [
    '用 GPT Image 2.5 Sunburst 生成图片或修改参考图。可以明确要求只调整背景、光线或局部细节，再与源图对照。',
    'GPT Image 2.5 Sunburst で画像を生成し、参照画像を編集できます。背景、照明、一部の細部など変更する範囲を指定し、元画像と見比べます。',
  ],
};

export function publicModelTranslation(
  page: PublicModelPage,
  locale: ContentLocale
) {
  if (locale === 'es') {
    const descriptions: Record<string, string> = {
      'seedream-5-pro':
        'Genera imágenes de alta resolución o edita productos, materiales y composiciones con referencias. Consulta los créditos antes de ejecutar.',
      'flux-2-pro':
        'Explora composición, materiales e iluminación con FLUX.2 [pro]. Describe qué características conservar al editar una referencia.',
      'gpt-image-2.5-flare':
        'Genera y edita conceptos de campaña con GPT Image 2.5 Flare. Elige proporción y calidad y revisa texto y detalles del producto.',
      'gpt-image-2.5-sunburst':
        'Genera imágenes o edita referencias con GPT Image 2.5 Sunburst. Delimita cambios de fondo, luz o detalles y compara con el original.',
    };
    return {
      title: `${page.name}: generación y edición de imágenes`,
      summary:
        descriptions[page.id] ??
        `Crea imágenes y edita referencias con ${page.name}. Revisa los ajustes compatibles y los créditos antes de ejecutar.`,
    };
  }
  const summary = summaries[page.id];
  if (locale === 'en' || !summary) return undefined;
  return locale === 'zh'
    ? { title: `${page.name} 图片生成与编辑`, summary: summary[0] }
    : { title: `${page.name} の画像生成と編集`, summary: summary[1] };
}

export const modelWorkspaceCopy = {
  en: {
    input: 'Configure the input',
    result: 'Review the result',
    generate: 'Generate',
    edit: 'Edit',
    fromText: 'Text to image',
    fromImage: 'Reference edit',
    identity: 'Official provider identity',
    references: (count: number) => `Reference images (up to ${count})`,
    upload: 'Upload the image or references you want to change.',
    describe: 'Describe your image',
    change: 'Describe the change',
    generationExample:
      'A polished product campaign on warm stone, soft studio light...',
    editExample:
      'Keep the subject and label unchanged. Replace the setting with...',
    shape: 'Shape',
    quality: 'Quality',
    credits: (count: number | undefined) => `${count ?? '—'} credits`,
    signIn: 'Sign in to continue',
    checking: 'Checking model connection…',
    checkError: 'Could not check the model connection.',
    unavailable: 'This model is currently unavailable.',
    retry: 'Retry connection check',
    provider: (name: string) =>
      `This page always submits to ${name}. The server verifies availability and billing before starting.`,
    ready: 'Ready to download',
    preview: 'Preview',
    download: 'Download result',
    demo: 'Example · site-owned workflow illustration',
    demoNote:
      'Illustration of the workflow. Review actual model results separately.',
    recipe: 'Recipe',
    useExample: 'Use this example',
    failed: 'The image task failed.',
  },
  zh: {
    input: '设置生成参数',
    result: '检查结果',
    generate: '生成',
    edit: '编辑',
    fromText: '文生图',
    fromImage: '参考图编辑',
    identity: '服务商模型名称',
    references: (count: number) => `参考图（最多 ${count} 张）`,
    upload: '上传要修改的图片或参考素材。',
    describe: '描述想生成的图片',
    change: '描述想做的修改',
    generationExample: '在暖色石材上拍摄产品，采用柔和的棚拍灯光……',
    editExample: '保留主体和标签，把背景换成……',
    shape: '画幅',
    quality: '质量',
    credits: (count: number | undefined) => `${count ?? '—'} 积分`,
    signIn: '登录后继续',
    checking: '正在检查模型连接…',
    checkError: '暂时无法检查模型连接。',
    unavailable: '此模型当前不可用。',
    retry: '重新检查连接',
    provider: (name: string) =>
      `此页面使用 ${name}。服务端会在任务开始前核验可用性与积分。`,
    ready: '可以下载',
    preview: '预览',
    download: '下载结果',
    demo: '本站工作流程示意图',
    demoNote: '此配图用于说明工作流程，实际生成结果需单独检查。',
    recipe: '示例提示词',
    useExample: '载入示例',
    failed: '图片任务失败。',
  },
  ja: {
    input: '入力を設定',
    result: '結果を確認',
    generate: '生成',
    edit: '編集',
    fromText: 'テキストから画像生成',
    fromImage: '参照画像を編集',
    identity: '提供元のモデル名',
    references: (count: number) => `参照画像（最大 ${count} 枚）`,
    upload: '変更したい画像や参照素材をアップロードします。',
    describe: '作りたい画像を入力',
    change: '変更内容を入力',
    generationExample:
      '温かみのある石の上に商品を置き、やわらかいスタジオ照明で撮影…',
    editExample: '被写体とラベルを維持し、背景を次のように変更…',
    shape: '縦横比',
    quality: '品質',
    credits: (count: number | undefined) => `${count ?? '—'} クレジット`,
    signIn: 'ログインして続ける',
    checking: 'モデルの接続を確認中…',
    checkError: 'モデルの接続を確認できませんでした。',
    unavailable: '現在このモデルは利用できません。',
    retry: '接続を再確認',
    provider: (name: string) =>
      `この画面では ${name} を使用します。実行前にサーバーが利用可否と料金を確認します。`,
    ready: 'ダウンロード可能',
    preview: 'プレビュー',
    download: '結果をダウンロード',
    demo: '当サイトの制作手順の参考画像',
    demoNote:
      '制作手順を示すための参考画像です。実際の生成結果は個別に確認してください。',
    recipe: 'プロンプト例',
    useExample: '例を読み込む',
    failed: '画像タスクに失敗しました。',
  },

  es: esModelCopy,
} satisfies Record<ContentLocale | 'es', object>;
