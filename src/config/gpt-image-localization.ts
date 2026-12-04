import type { GptImageOpportunityKind } from '@/config/gpt-image-opportunities';
import type { ContentLocale } from '@/config/locale/content';
import { esGptCopy } from '@/config/locale/spanish-workspace-copy';

type Copy = readonly [title: string, description: string, review: string];

const translations = {
  zh: {
    comparison: [
      'GPT Image 2.5 Flare 与 Sunburst 对比',
      '在同一工作台分别运行 Flare 和 Sunburst，使用相同输入比较构图、局部编辑和细节。',
      '先固定提示词、画幅与质量。记录各次生成使用的积分，按同样的裁切范围检查文字、产品轮廓与编辑范围。',
    ],
    'product-photo': [
      'GPT Image 2.5 商品图编辑器',
      '使用商品参考图重新布置背景或调整光线，同时要求保留标签、结构与材质。',
      '使用标签和商品边缘清楚的原图。编辑时把修改要求与保留要求分开写，按原尺寸核对徽标、商品颜色与包装文字。',
    ],
    poster: [
      'GPT Image 2.5 海报生成器',
      '从海报构图、准确文字和层级要求出发，生成活动或商品海报草稿。',
      '用引号给出标题和日期。生成后放大检查每行文字，对价格、时间和联系方式等内容保留可编辑的排版。',
    ],
    'four-k': [
      'GPT Image 2.5 4K 图片生成指南',
      '在工作台查看模型支持的画幅和质量选项，并确认生成图片是否适合用作大尺寸交付。',
      '先记录目标宽高。保存结果后检查实际像素尺寸；确有需要时，再使用独立图片放大工具并复检文字和边缘。',
    ],
    'api-pricing': [
      'GPT Image 2.5 API 定价与积分',
      '区分服务商 API 的计费方式与本站的积分报价，运行前在工作台确认所选参数的价格。',
      '在服务商文档核对当前费率与计费单位；本站请查看生成按钮附近的实际报价。改用编辑、不同画幅或更高质量时，重新核对报价。',
    ],
  },
  ja: {
    comparison: [
      'GPT Image 2.5 Flare と Sunburst の比較',
      '同じ画面から Flare と Sunburst を切り替え、同じ入力で構図、部分編集、細部を見比べます。',
      'プロンプト、縦横比、品質をそろえます。消費クレジットを記録し、同じ範囲で文字、商品の輪郭、編集箇所を確認します。',
    ],
    'product-photo': [
      'GPT Image 2.5 の商品画像エディター',
      '商品の参照画像を使って背景や照明を変え、ラベル、形状、質感を維持するよう指定します。',
      'ラベルと輪郭が明瞭な元画像を使います。変更点と残す点を分けて指定し、原寸でロゴ、色、パッケージの文字を確認します。',
    ],
    poster: [
      'GPT Image 2.5 のポスター生成',
      '構図、掲載する文字、情報の優先順位を指定し、イベントや商品のポスター案を作成します。',
      '見出しと日付を引用符で囲んで指定します。出力を拡大して一行ずつ確認し、価格、時刻、連絡先は後から修正できる形で配置します。',
    ],
    'four-k': [
      'GPT Image 2.5 の 4K 画像制作ガイド',
      'モデルが対応する縦横比と品質を確認し、大きなサイズで納品できるかを判断します。',
      '先に必要な幅と高さを決め、保存した画像のピクセル数を確認します。必要な場合は画像拡大ツールを使い、文字や輪郭をもう一度確認します。',
    ],
    'api-pricing': [
      'GPT Image 2.5 の API 料金とクレジット',
      '提供元の API 料金と当サイトのクレジットを区別し、選んだ設定の見積もりを実行前に確認します。',
      '提供元の資料で最新の単価と課金単位を確認します。当サイトでは生成ボタン付近の見積もりを参照します。編集、縦横比、品質を変更したら料金も確認し直します。',
    ],
  },

  es: esGptCopy,
} satisfies Record<'zh' | 'ja' | 'es', Record<GptImageOpportunityKind, Copy>>;

export function gptImageTranslation(
  kind: GptImageOpportunityKind,
  locale: ContentLocale
) {
  return locale === 'en' ? undefined : translations[locale][kind];
}
