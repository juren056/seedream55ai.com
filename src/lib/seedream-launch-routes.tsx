import { useState } from 'react';
import { redirect, useLoaderData } from '@tanstack/react-router';

import { Link } from '@/core/i18n/navigation';
import {
  contentLocale,
  messageLocale,
  type ContentLocale,
} from '@/config/locale/content';
import { howToCopy, launchMetadata } from '@/config/locale/launch-page-copy';
import {
  esCaseAnswers,
  esCaseQuestions,
  esComparisonChecks,
  esComparisonInstructions,
  esLocalSteps,
  esMarketplaceOutput,
} from '@/config/locale/spanish-native-copy';
import {
  spanishPageLinks,
  spanishWorkflowFaq,
  spanishWorkflows,
} from '@/config/locale/spanish-pages';
import {
  launchCollections,
  launchComparisons,
  launchImageRoot,
  launchRecipes,
  launchRoutes,
  launchUseCases,
  seedreamProductSource,
  seedreamReleaseDate,
  seedreamReleasePath,
  seedreamReleaseSource,
  type LaunchRecipe,
} from '@/config/seedream-launch';
import {
  launchCaseDetails,
  launchLocaleCopy,
} from '@/config/seedream-launch-copy';
import {
  launchPromptGroups,
  launchPromptId,
} from '@/config/seedream-launch-prompts';
import { sitemapLastModified } from '@/config/sitemap-updates';
import { prepareBananaGenerator } from '@/lib/banana-generator-navigation';
import { publicRecipeDraft } from '@/lib/generator-entry';
import { seoHead } from '@/lib/seo';
import { spanishPublicLabel } from '@/lib/spanish-public-label';
import { getLocale } from '@/paraglide/runtime.js';
import { CharacterKit } from '@/blocks/character-kit';
import { CreditUsageGuide } from '@/blocks/credit-usage-guide';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { ModelExampleEvidence } from '@/blocks/model-example-evidence';
import { getNanoGeneratorContent } from '@/blocks/nano-site-content';
import { PageBreadcrumbs } from '@/blocks/page-breadcrumbs';
import { SeedreamComparisonDetails } from '@/blocks/seedream-comparison-details';
import { SeedreamRequestEstimate } from '@/blocks/seedream-credit-estimate';
import {
  launchRecipeHref,
  LaunchReward,
  LaunchUseCaseLinks,
} from '@/blocks/seedream-launch';
import { BananaGenerator } from '@/components/banana-generator';

const recipeLabels: Record<LaunchRecipe, [string, string, string]> = {
  product: [
    'Nautilus audio case',
    '鹦鹉螺耳机盒',
    'オウムガイ型イヤホンケース',
  ],
  edit: ['Optical glass color edit', '光学玻璃换色', '光学ガラスの色変更'],
  alpha: ['Translucent glass koi', '半透明玻璃锦鲤', '半透明のガラスの鯉'],
  poster: [
    'Risograph sound archive poster',
    '声音档案双色海报',
    '音のアーカイブのリソグラフポスター',
  ],
  sticker: [
    'Weather presenter cactus stickers',
    '仙人掌天气主播贴纸',
    'サボテン気象キャスターのステッカー',
  ],
  logo: [
    'Glazed ceramic wordmark',
    '陶釉字标',
    '釉薬をかけた陶器のワードマーク',
  ],
  portrait: [
    'Coastal tram-stop portrait',
    '海边电车站人像',
    '海辺の停留所のポートレート',
  ],
  listing: [
    'White-background keycap set',
    '白底键帽主图',
    '白背景のキーキャップセット',
  ],
};
const comparisonChecks = {
  en: {
    heading: 'Six checks for a side-by-side comparison',
    setup:
      'Use the same original files, prompts, aspect ratio and output count. Save each input and result with the model ID, settings, elapsed time, debited credits and every retry. A failed request is part of the record.',
    note: 'This checklist defines how to compare the two models. Matched output results are pending.',
    rows: [
      [
        'Product photo',
        'Use an original package mockup. Compare silhouette, label placement, cap shape and material at 100% zoom.',
      ],
      [
        'Exact text',
        'Use “FIELD NOTES / VOL. 02 / 18:45”. Transcribe the output and count missing, substituted and extra characters.',
      ],
      [
        'Reference consistency',
        'Move the same product to a different background. Check body proportions, seam placement and color against the source.',
      ],
      [
        'Portrait details',
        'Use an original illustration as reference. Change only the lighting and compare eyes, hairline, expression and jewelry.',
      ],
      [
        'Transparency',
        'Use a glass object with a soft edge. Inspect the saved file for partial alpha and composite it against light and dark backgrounds. Record any separate background-removal step.',
      ],
      [
        'Multi-turn edit',
        'Change lighting, background, crop, surface and one accent in separate rounds. Preserve every input and record the first round where an earlier detail changes.',
      ],
    ],
  },
  zh: {
    heading: '六项同条件对照',
    setup:
      '两款模型使用同一份原创输入、同样的提示词、画幅和输出数量。每轮记录模型 ID、设置、耗时、实扣积分及重试。失败请求也保留记录。',
    note: '以下为对照方法，同条件的成图区别仍待实测。',
    rows: [
      [
        '商品图',
        '使用原创包装稿。放大到 100%，核对外形、标签位置、瓶盖形状和材质。',
      ],
      [
        '准确文字',
        '指定「FIELD NOTES / VOL. 02 / 18:45」。抄录成图文字，逐项统计漏字、错字、多字。',
      ],
      [
        '参考一致性',
        '对同一件商品只换背景。对照原图检查主体比例、接缝位置和颜色。',
      ],
      [
        '人物细节',
        '采用原创插画作为参考，只修改灯光。检查眼睛、发际线、表情和饰品。',
      ],
      [
        '透明边缘',
        '选择带柔和边缘的玻璃主体。检查保存文件的半透明像素，再用浅色和深色背景合成。独立抠图要单独记录。',
      ],
      [
        '连续编辑',
        '分五轮修改灯光、背景、裁切、台面和一处点缀。保留每轮输入，并记录首次前序细节走样的轮次。',
      ],
    ],
  },
  ja: {
    heading: '同じ条件で比較する6項目',
    setup:
      '同じオリジナル素材、指示文、縦横比、出力枚数を使います。モデルID、設定、所要時間、消費クレジット、再試行を記録し、失敗した試行も残します。',
    note: '以下は比較手順です。同条件での出力結果は検証待ちです。',
    rows: [
      [
        '商品写真',
        'オリジナルのパッケージ案を使い、等倍で輪郭、ラベルの位置、ふたの形、質感を確認します。',
      ],
      [
        '文字の正確さ',
        '「FIELD NOTES / VOL. 02 / 18:45」を指定し、出力を書き起こして誤字、脱字、余分な文字を数えます。',
      ],
      [
        '参照画像との一致',
        '同じ商品の背景だけを変更し、元画像と比べて形の比率、継ぎ目、色を確認します。',
      ],
      [
        '人物の細部',
        'オリジナルの人物イラストの照明だけを変更し、目、髪の生え際、表情、装飾品を比べます。',
      ],
      [
        '透過の境界',
        '柔らかい輪郭のガラスを使い、保存画像の半透明部分を測って明暗2種類の背景で確認します。別の背景除去処理も記録します。',
      ],
      [
        '連続編集',
        '照明、背景、トリミング、台、アクセントを1項目ずつ変更し、過去に保った細部が初めて変わった段階を記録します。',
      ],
    ],
  },

  es: esComparisonChecks,
};

const marketplaceOutput = {
  en: [
    'Main-image delivery',
    'Start with a 1:1 canvas and an original reference. Keep the complete product in frame with about 10% clearance, use a clean background, and add no text or props to the main file.',
    'Before exporting, compare SKU color, label, quantity and included accessories against the original. Export a square main image and keep lifestyle or explanatory images as separate gallery assets. Verify the final dimensions and rules for the target marketplace.',
  ],
  zh: [
    '电商主图交付',
    '从 1:1 画幅和有权使用的商品原图开始。商品保持完整，四周预留约 10% 空间，主图使用干净背景，避免附加文字和道具。',
    '导出前逐项核对 SKU 颜色、标签、数量和随附配件。主图单独保存为方图，场景图和说明图放到附图。投放前核对目标平台的实际尺寸与规则。',
  ],
  ja: [
    '商品メイン画像の書き出し',
    '利用権のある商品画像を参照し、1:1の画面で全体を収め、周囲に約10%の余白を取ります。背景を整理し、メイン画像には文字や小道具を加えません。',
    '色、ラベル、数量、付属品を元画像と照合します。正方形のメイン画像と、利用シーンや説明用の補助画像は別に保存してください。掲載先の寸法と規約を確認してから入稿します。',
  ],

  es: esMarketplaceOutput,
};
const casesTitle: Record<LaunchRecipe, string> = {
  product:
    'Seedream 5.5 Product Photo Generator: Realistic Shots, Clean Labels',
  edit: 'Seedream 5.5 Multi-Turn Editing: Refine One Image Across Rounds',
  alpha: 'Seedream 5.5 Transparent PNG Generator: Check and Export Alpha',
  poster: 'Seedream 5.5 Poster Generator: Sharp Headlines & Small Text',
  sticker: 'AI Transparent Sticker Generator with Seedream 5.5',
  logo: 'Transparent Logo Generator: Seedream 5.5 Lettering & Marks',
  portrait: 'Seedream 5.5 Portrait Editor: Natural Skin, Same Face',
  listing:
    'AI Ecommerce Main Image Generator (Seedream 5.5): Marketplace-Ready',
};
const localSteps: Record<
  ContentLocale | 'es',
  Partial<Record<LaunchRecipe, string[]>>
> = {
  en: launchCaseDetails,
  zh: {
    product: [
      '上传能看清轮廓和标签的商品参考图，先制作一张灯光可控的棚拍图。',
      '分别描述台面、光线方向和材质。玻璃要保留边缘和反光，织物要保留纹理。',
      '按原始尺寸比对商品颜色、接缝和标签，再决定是否更换场景。',
    ],
    sticker: [
      '先确定一个容易识别的角色，再制作表情或动作套图。',
      '要求清楚的裁切轮廓，每个动作留足边距。',
      '按聊天贴纸的显示尺寸检查，再放大确认透明边缘。',
    ],
    logo: [
      '从原创字标或标志开始，用引号写出准确拼写。',
      '把材质要求和字体结构分开描述。',
      '分别按小图标和大尺寸检查。需要可缩放轮廓时使用矢量设计流程。',
    ],
    edit: [
      '从可以复用的结果或参考图开始，每轮只设一个编辑目标。',
      '分别填写修改项和保留项，例如保留反光、标志、镜头角度和构图。',
      '每一轮与参考图比对。保留旧版，便于从合适的结果继续编辑。',
    ],
    portrait: [
      '上传有权编辑的清晰人像参考图，确保脸部没有遮挡。',
      '每次只改一项，如灯光、外套或背景，并写清要保留的脸型、发型和表情。',
      '对照原图检查比例、眼睛、皮肤纹理和轮廓。',
    ],
    alpha: [
      '选一个容易分离的主体，例如商品、贴纸或字标，先确定使用场景和画幅。',
      '启用透明背景，说明要保留的边缘和半透明细节，例如玻璃瓶的反光和轮廓。',
      '将 PNG 分别放在明暗背景上检查。确认有透明像素，再用于排版。需要时使用背景移除工具。',
    ],
    poster: [
      '把主标题、副标题、日期和页脚分开，指定每一行的位置和大小。',
      '用引号写准确文字，中文和英文分开排，控制小字长度。',
      '放大逐字检查。价格、条款和联络方式可以最后用可编辑文字排版。',
    ],
    listing: [
      '上传清晰商品参考图，主体完整入镜。先做干净的方形白底图。',
      '主图、场景图和卖点图分开制作，对照参考保持商品颜色、结构和比例。',
      '面向淘宝、京东或拼多多等平台发布时，核对目标类目当前的背景、留白、文字和尺寸要求。',
    ],
  },
  ja: {
    product: [
      '商品の輪郭とラベルが読める参照画像を用意し、まず照明を調整しやすいスタジオ写真を作ります。',
      '背景面、光の向き、素材を個別に指定します。ガラスなら縁と反射、布なら織り目を残します。',
      '元の写真と等倍で比較し、色、継ぎ目、ラベルを確認してから別の場面に展開します。',
    ],
    sticker: [
      'セットを作る前に、シルエットや配色で見分けやすいキャラクターを決めます。',
      'ポーズごとに輪郭と余白を指定し、個別に使う場合は正方形のキャンバスで作ります。',
      'チャットで表示する大きさと等倍の両方で確認し、印刷する場合は裁ち落としと色の指定も確認します。',
    ],
    logo: [
      'オリジナルの文字や記号を用意し、正確なつづりを引用符で囲みます。',
      '書体の形と、陶器や金属などの質感を分けて指定します。',
      '小さなアイコンと大きな表示で確認します。拡大できる輪郭が必要な場合はベクター編集で仕上げます。',
    ],
    edit: [
      '再利用できる出力や参照画像を選び、最初の編集では変更を一つに絞ります。',
      '変更点と保持する特徴を分けて記入します。反射、ロゴ、カメラの角度などを具体的に指定します。',
      '各候補を元画像と比較し、修正しやすい版から次を始めます。前の版も残しておきます。',
    ],
    portrait: [
      '編集する権利のある写真を用意します。顔が隠れていない画像を選びます。',
      '照明、服装、背景など一つずつ変更し、輪郭や髪型、表情など残す部分を指定します。',
      '元画像と照らし合わせ、目、顔の比率、肌の質感、輪郭を確認します。',
    ],
    listing: [
      '全体が写る商品画像を用意し、余白のある正方形に構図を整えます。',
      '白背景の商品画像、使用シーン、特徴の拡大を分け、色や形はそろえます。',
      '掲載先の背景、余白、文字、サイズに関する条件を確認し、実物と比較してから公開します。',
    ],
    alpha: [
      '背景から分離しやすい商品やステッカーを選び、使う場所と比率を決めます。',
      '透過背景を選び、ガラスの輪郭や半透明部分など、残したい細部を指定します。',
      '明るい背景と暗い背景の両方で PNG を確認し、透明なピクセルがあるか確かめます。',
    ],
    poster: [
      '見出し、日付、補足を別々の行にして、位置と大きさを指定します。',
      '正確な文言は引用符で囲みます。小さな文字は短くし、背景との明暗差を確保します。',
      '出力を拡大して一文字ずつ校正します。価格や連絡先は編集可能なテキストで仕上げます。',
    ],
  },

  es: esLocalSteps,
};

function caseFaq(key: LaunchRecipe, locale: ContentLocale) {
  const questions = {
    en: [
      'Can I start from a reference?',
      'How do I check the output?',
      'How much does one image cost?',
      'How can I refine a result?',
      'Which file should I keep?',
    ],
    zh: [
      '可以从参考图开始吗？',
      '怎样检查输出？',
      '一张图需要多少积分？',
      '可以继续修改结果吗？',
      '应该保存哪个文件？',
    ],
    ja: [
      '参考画像を使えますか？',
      '出力をどう確認しますか？',
      '画像1枚に何クレジット必要ですか？',
      '結果を再編集できますか？',
      'どのファイルを保存すればよいですか？',
    ],

    es: esCaseQuestions,
  }[locale];
  const answers = {
    en: [
      'Yes. Select image editing and upload an image you have the right to use.',
      'The generator shows the total before submission. Standard generation starts at 12 credits, and a standard edit with one reference starts at 14.',
      'Open a previous result and choose Edit this result. Specify the change and what to keep.',
      'Keep your original reference and the accepted export. Keep a separate editable copy of text that must be exact.',
    ],
    zh: [
      '可以。在图片编辑模式上传有权使用的图片。',
      '提交前可查看总积分。标准生成 12 积分起，含一张参考图的标准编辑 14 积分起。',
      '打开旧结果，选择「编辑此结果」，分别填写修改项与保留项。',
      '保存原参考图和选定的导出文件。必须精确的文字可单独保存为可编辑文本。',
    ],
    ja: [
      'はい。編集モードで利用権のある画像をアップロードしてください。',
      '送信前に合計を確認できます。標準生成は12クレジット、参考画像1枚の標準編集は14クレジットからです。',
      '以前の結果を開き「この結果を編集」を選び、変える部分と残す部分を指定します。',
      '元の参考画像と採用した書き出しを保存し、正確さが必要な文字は編集可能な状態でも保管します。',
    ],

    es: esCaseAnswers,
  }[locale];
  const review = (localSteps[locale][key] ?? launchCaseDetails[key])[2];
  return questions.map((question, i) => ({
    question,
    answer: [answers[0], review, answers[1], answers[2], answers[3]][i],
  }));
}

function pageInfo(path: string, locale: ContentLocale) {
  const copy = launchLocaleCopy[locale];
  const entry = launchUseCases.find(([slug]) => path === '/' + slug);
  const collection = launchCollections.find(
    ([slug]) => path === '/prompts/' + slug
  );
  const comparison = launchComparisons.find(([slug]) =>
    path.endsWith('/seedream-5-5-vs-' + slug)
  );
  const languageIndex = locale === 'zh' ? 1 : locale === 'ja' ? 2 : 0;
  if (entry) {
    const key = entry[1];
    const label = spanishPublicLabel(entry[languageIndex + 2], locale);
    const steps = localSteps[locale][key] ?? launchCaseDetails[key];
    return {
      title: locale === 'en' ? casesTitle[key] : `Seedream 5.5 ${label}`,
      h1:
        locale === 'en'
          ? `${label} with Seedream 5.5`
          : `Seedream 5.5 ${label}`,
      description: steps[0],
      steps,
      key,
      related: entry[5],
      type: 'case' as const,
    };
  }
  if (collection)
    return {
      title: `${collection[2]} | Seedream 5.5`,
      h1: collection[2],
      description: {
        'transparent-assets':
          'Adapt prompts for translucent glass, isolated objects and cutout assets. Check alpha edges and background remnants before using the result in a design.',
        'multi-round-editing':
          'Use Change and Keep prompt pairs to plan successive image edits. Track what should change and what must survive each revision.',
        'small-text':
          'Try poster and small-text prompts with explicit wording, hierarchy and spacing. Review spelling and legibility before exporting your design.',
      }[collection[0]],
      key: collection[1],
      type: 'collection' as const,
      group: collection[0],
    };
  if (comparison) {
    const name = comparison[1];
    const title = {
      en: `Seedream 5.5 vs ${name}: Workflows, Settings and How to Compare`,
      zh: `Seedream 5.5 与 ${name} 对比：工作流程、设置与验证方法`,
      ja: `Seedream 5.5 と ${name} の比較：制作手順、設定と確認方法`,

      es: `Seedream 5.5 vs. ${name}: flujos de trabajo, ajustes y comparación`,
    }[locale];
    const description = {
      en: `Compare Seedream 5.5 and ${name} by inputs, output formats and the kind of review each project needs.`,
      zh: `按输入条件、输出格式和项目所需的检查项对比 Seedream 5.5 与 ${name}，并了解如何复现测试。`,
      ja: `入力条件、出力形式、制作時の確認項目をもとに Seedream 5.5 と ${name} を比較し、同じ条件で試す方法を紹介します。`,

      es: `Compara Seedream 5.5 y ${name} por entradas, formatos de salida y comprobaciones del proyecto.`,
    }[locale];
    return {
      title,
      h1: title,
      description,
      key: 'poster' as const,
      type: 'comparison' as const,
      comparison,
    };
  }
  if (path === '/examples')
    return {
      title:
        locale === 'ja'
          ? 'Seedream 5.5 の制作例とプロンプト'
          : locale === 'zh'
            ? 'Seedream 5.5 创作示例与提示词'
            : 'Seedream 5.5 Examples: Creative Recipes and Prompts',
      h1:
        locale === 'ja'
          ? 'Seedream 5.5 の制作例'
          : locale === 'zh'
            ? '可载入并改写的 Seedream 5.5 示例'
            : 'Seedream 5.5 examples you can load and remix',
      description:
        locale === 'ja'
          ? '商品写真、画像編集、透過素材、ポスター、人物の制作例を確認できます。気になるプロンプトを読み込み、目的に合わせて調整してください。'
          : locale === 'zh'
            ? '浏览商品图、局部编辑、透明素材、海报和人像示例，载入提示词后按自己的简报调整。'
            : 'Explore creative examples for products, edits, transparent assets, posters and portraits. Load a recipe and adapt it to your own brief.',
      key: 'product' as const,
      type: 'gallery' as const,
    };
  if (path === '/seedream-5-5-pro')
    return {
      title:
        locale === 'zh'
          ? 'Seedream 5.5 Pro 发布进展与已确认信息'
          : locale === 'ja'
            ? 'Seedream 5.5 Pro の発表と公開情報'
            : 'Seedream 5.5 Pro: Release Updates and Confirmed Details',
      h1:
        locale === 'zh'
          ? 'Seedream 5.5 Pro 已确认了什么？'
          : locale === 'ja'
            ? 'Seedream 5.5 Pro の公開情報'
            : 'Seedream 5.5 Pro: what we know so far',
      description:
        locale === 'zh'
          ? '字节跳动 Seed 在 11 月 9 日的发布说明中确认后续会推出 Pro 版本，未公布 Pro 的上线日期、价格或 API 参数。'
          : locale === 'ja'
            ? 'ByteDance Seed は11月9日の発表で Pro 版を予告しました。その発表では Pro 版の公開日、価格、API の仕様は示されていません。'
            : 'In its November 9 release, ByteDance Seed said a Pro version would follow. That announcement gave no Pro release date or pricing.',
      key: 'edit' as const,
      type: 'pro' as const,
    };
  if (path === '/blog/seedream-5-5-price-per-image')
    return {
      title:
        locale === 'zh'
          ? 'Seedream 5.5 单图价格与积分估算'
          : locale === 'ja'
            ? 'Seedream 5.5 の画像1枚あたりの料金とクレジット'
            : 'Seedream 5.5 Price Per Image: Credits and Pack Estimates',
      h1:
        locale === 'zh'
          ? 'Seedream 5.5 生成一张图需要多少积分？'
          : locale === 'ja'
            ? 'Seedream 5.5 の画像1枚に必要なクレジット'
            : 'How much does one Seedream 5.5 image cost?',
      description:
        locale === 'zh'
          ? '标准尺寸生成一张图需 12 积分，使用一张参考图编辑需 14 积分。实际报价取决于图片尺寸、参考图和输出数量。'
          : locale === 'ja'
            ? '標準サイズの生成は12クレジット、参考画像1枚を使う標準編集は14クレジットです。画像サイズ、参考画像、出力枚数によって見積もりが変わります。'
            : 'A standard image uses 12 credits and a standard edit with one reference uses 14. The final quote depends on image size, references and output count.',
      key: 'product' as const,
      type: 'price' as const,
    };
  return {
    title: path.endsWith('how-to-use')
      ? 'Seedream 5.5 怎么用：从提示词到连续编辑'
      : copy.release,
    h1: path.endsWith('how-to-use') ? 'Seedream 5.5 怎么用？' : copy.releaseH1,
    description: path.endsWith('how-to-use')
      ? '从选择 Seedream 5.5、填写提示词到上传参考图，按步骤完成首次生成和局部修改，并检查文字、透明边缘与导出结果。'
      : copy.releaseIntro,
    key: 'product' as const,
    type: 'release' as const,
  };
}

const comparisonInstructions = {
  en: {
    heading: 'Compare with the same brief',
    setup:
      'Use the same source image and prompt. Match the crop and output budget where both tools allow it. Save every output and record the model, settings, credits and date.',
    review:
      'Check spelling, reference details and crop separately. For PNGs, inspect the alpha channel. For follow-up edits, compare the unedited areas against the input. These checks make differences visible even when the two tools expose different settings.',
    tryModel: (name: string) => `Load this prompt with ${name}`,
    docs: (name: string) => `${name} documentation`,
  },
  zh: {
    heading: '用同一份创作简报对照',
    setup:
      '使用同一张参考图和同一条提示词。两边都支持时，统一画面比例和输出预算。保留每一张结果，并记录模型、参数、积分和日期。',
    review:
      '分别核对文字拼写、参考图细节和画面裁切。检查 PNG 的 Alpha 通道；连续编辑时，将应当保留的部分与输入图逐一对照。即使两个工具的设置不同，这些检查仍能帮助找出差异。',
    tryModel: (name: string) => `在 ${name} 中载入同一条提示词`,
    docs: (name: string) => `${name} 官方文档`,
  },
  ja: {
    heading: '同じ制作指示で比較する',
    setup:
      '同じ参照画像とプロンプトを使います。両方で設定できる場合は、縦横比と出力の予算をそろえます。すべての結果を保存し、モデル、設定、消費クレジット、日付を記録します。',
    review:
      '文字の綴り、参照画像の細部、切り抜き範囲を個別に確認します。PNG はアルファチャンネルを調べ、続けて編集した画像は変更対象外の部分を入力画像と見比べます。設定項目が異なるツールでも、この手順なら出力の違いを確認できます。',
    tryModel: (name: string) => `${name} で同じプロンプトを読み込む`,
    docs: (name: string) => `${name} の公式ドキュメント`,
  },

  es: esComparisonInstructions,
};

function RecipeCard({
  recipe,
  locale,
}: {
  recipe: LaunchRecipe;
  locale: ContentLocale | 'es';
}) {
  const data = launchRecipes[recipe];
  const copy =
    locale === 'es'
      ? {
          example: 'Ejemplo creativo',
          prompt: 'Usar este prompt',
          download: 'Descargar PNG',
        }
      : launchLocaleCopy[locale];
  const title =
    locale === 'es'
      ? {
          product: 'Estuche de auriculares Nautilus',
          edit: 'Cambio de color del cristal óptico',
          alpha: 'Carpa de cristal translúcido',
          poster: 'Cartel de archivo sonoro',
          sticker: 'Pegatinas de cactus',
          logo: 'Logotipo de cerámica',
          portrait: 'Retrato en una parada costera',
          listing: 'Teclas sobre fondo blanco',
        }[recipe]
      : spanishPublicLabel(
          recipeLabels[recipe][locale === 'zh' ? 1 : locale === 'ja' ? 2 : 0],
          locale
        );
  const [background, setBackground] = useState<'grid' | 'white' | 'black'>(
    'grid'
  );
  const backgrounds = {
    es: ['Cuadrícula', 'Blanco', 'Negro'],
    en: ['Checkerboard', 'White', 'Black'],
    zh: ['棋盘格', '白色', '黑色'],
    ja: ['市松模様', '白', '黒'],
  }[locale];
  const provenance = {
    es: 'Ilustración editorial creada con OpenAI ImageGen. Utiliza el ejemplo para revisar los bordes y reproducir el proceso.',
    en: 'Editorial illustration created with OpenAI ImageGen. Use the example to inspect edges and reproduce the workflow.',
    zh: '此编辑示例使用 OpenAI ImageGen 制作，可用于观察边缘和复现工作流程。',
    ja: 'OpenAI ImageGen で制作した参考画像です。輪郭の確認と手順の再現に使えます。',
  }[locale];
  return (
    <figure className="bg-card overflow-hidden rounded-xl border">
      <img
        className="aspect-[3/2] w-full object-contain"
        width={960}
        height={640}
        loading="lazy"
        src={`${launchImageRoot}/${data.image}`}
        alt={title}
        style={
          recipe === 'alpha'
            ? {
                background:
                  background === 'grid'
                    ? 'repeating-conic-gradient(#ddd 0% 25%, #f8f8f8 0% 50%) 0 0 / 24px 24px'
                    : background,
              }
            : undefined
        }
      />
      <figcaption className="space-y-2 p-4">
        <p className="text-muted-foreground text-sm">{copy.example}</p>
        <p className="text-muted-foreground text-sm">{provenance}</p>
        <h3 className="font-semibold">{title}</h3>
        {recipe === 'alpha' && (
          <div className="flex flex-wrap gap-2">
            {(['grid', 'white', 'black'] as const).map((color, index) => (
              <button
                key={color}
                type="button"
                aria-pressed={background === color}
                className="aria-pressed:bg-muted rounded-md border px-3 py-2 text-sm"
                onClick={() => setBackground(color)}
              >
                {backgrounds[index]}
              </button>
            ))}
          </div>
        )}
        <p lang="en" className="text-sm leading-relaxed">
          {data.prompt}
        </p>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link
            className="text-primary font-semibold underline"
            href={launchRecipeHref(recipe)}
          >
            {copy.prompt}
          </Link>
          {data.image.endsWith('.png') && (
            <a
              className="underline"
              href={`${launchImageRoot}/${data.image}`}
              download
            >
              {copy.download}
            </a>
          )}
        </div>
      </figcaption>
    </figure>
  );
}

function LaunchGallery({ locale }: { locale: ContentLocale }) {
  const [filter, setFilter] = useState('all');
  const recipes = Object.keys(launchRecipes) as LaunchRecipe[];
  const shown = recipes.filter(
    (key) =>
      filter === 'all' ||
      (filter === 'alpha' && launchRecipes[key].image.endsWith('.png')) ||
      (filter === 'edit' && key === 'edit') ||
      (filter === 'product' && ['product', 'listing'].includes(key))
  );
  return (
    <section className="my-8">
      <label className="text-sm">
        {locale === 'ja'
          ? '制作方法'
          : locale === 'zh'
            ? '工作流'
            : spanishPublicLabel('Workflow', getLocale())}
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="bg-background ml-3 rounded border p-2"
        >
          <option value="all">
            {locale === 'ja'
              ? 'すべての制作例'
              : locale === 'zh'
                ? '全部示例'
                : spanishPublicLabel('All examples', getLocale())}
          </option>
          <option value="alpha">
            {locale === 'ja'
              ? '透過 PNG'
              : locale === 'zh'
                ? '透明 PNG'
                : spanishPublicLabel('Transparent PNG', getLocale())}
          </option>
          <option value="edit">
            {locale === 'ja'
              ? '参照画像の編集'
              : locale === 'zh'
                ? '参考图编辑'
                : spanishPublicLabel('Reference edit', getLocale())}
          </option>
          <option value="product">
            {locale === 'ja'
              ? '商品画像'
              : locale === 'zh'
                ? '商品图'
                : spanishPublicLabel('Product images', getLocale())}
          </option>
        </select>
      </label>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {shown.map((recipe) => (
          <RecipeCard key={recipe} recipe={recipe} locale={locale} />
        ))}
      </div>
    </section>
  );
}

function PosterTextDraft({ locale }: { locale: ContentLocale | 'es' }) {
  const [headline, setHeadline] = useState('LISTEN TO THE CITY');
  const [subtitle, setSubtitle] = useState('FIELD RECORDING ARCHIVE');
  const [footer, setFooter] = useState('21 NOV • 19:30 • HALL 04');
  const [zoom, setZoom] = useState(false);
  const copy = {
    es: [
      'Revisar el texto del cartel',
      'Título',
      'Subtítulo',
      'Pie del cartel',
      'Cargar el texto exacto en el borrador',
      'Ampliar el pie',
    ],
    en: [
      'Poster text proof',
      'Headline',
      'Subtitle',
      'Footer',
      'Load exact text into draft',
      'Magnify footer',
    ],
    zh: [
      '核对海报文字',
      '标题',
      '副标题',
      '页脚',
      '将准确文字载入草稿',
      '放大页脚',
    ],
    ja: [
      'ポスターの文字校正',
      '見出し',
      '副見出し',
      'フッター',
      '文字を下書きに入れる',
      'フッターを拡大',
    ],
  }[locale];
  return (
    <section className="my-8 space-y-4 rounded-xl border p-4 sm:p-6">
      <h2 className="text-xl font-semibold">{copy[0]}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            [copy[1], headline, setHeadline],
            [copy[2], subtitle, setSubtitle],
            [copy[3], footer, setFooter],
          ] as const
        ).map(([label, value, setValue]) => (
          <label key={label} className="grid gap-1 text-sm">
            {label}
            <input
              className="bg-background min-w-0 rounded-md border px-3 py-2"
              value={value}
              maxLength={100}
              onChange={(event) => setValue(event.currentTarget.value)}
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        disabled={!headline.trim()}
        className="bg-primary text-primary-foreground rounded-md px-4 py-2 disabled:opacity-50"
        onClick={() =>
          prepareBananaGenerator({
            model: 'seedream-5.5',
            mode: 'generate',
            focus: 'prompt',
            prompt: [
              'Design a vermilion and cobalt risograph poster on uncoated paper.',
              'Use the following text verbatim. Omit empty fields.',
              `Headline (top): ${JSON.stringify(headline.trim())}`,
              `Subtitle (below headline): ${JSON.stringify(subtitle.trim())}`,
              `Footer (bottom): ${JSON.stringify(footer.trim())}`,
            ].join('\n'),
          })
        }
      >
        {copy[4]}
      </button>
      <div className="bg-card overflow-hidden rounded-lg">
        <img
          src={`${launchImageRoot}/${launchRecipes.poster.image}`}
          width={960}
          height={640}
          loading="lazy"
          alt={spanishPublicLabel(
            recipeLabels.poster[locale === 'zh' ? 1 : locale === 'ja' ? 2 : 0],
            locale
          )}
          className={`mx-auto w-full max-w-lg ${zoom ? 'origin-bottom-right scale-150' : ''}`}
        />
      </div>
      <button
        type="button"
        aria-pressed={zoom}
        className="aria-pressed:bg-muted rounded-md border px-3 py-2 text-sm"
        onClick={() => setZoom((active) => !active)}
      >
        {copy[5]}
      </button>
    </section>
  );
}

function localizedPageInfo(path: string, locale: ContentLocale | 'es') {
  const base = {
    ...pageInfo(path, contentLocale(locale)),
    ...launchMetadata(path, contentLocale(locale)),
  };
  if (locale !== 'es' || base.type !== 'case') return base;
  const translated = spanishWorkflows[path as keyof typeof spanishWorkflows];
  if (!translated) return base;
  return { ...base, ...translated, steps: [...translated.steps] };
}

export function launchRouteOptions(path: string) {
  const route = launchRoutes.find((item) => item.path === path)!;
  return {
    loader: () => {
      const active = messageLocale(getLocale());
      const locale = route.locales.includes(active)
        ? active
        : (route.locales[0] as ContentLocale);
      return {
        locale,
        active,
        page: localizedPageInfo(path, locale),
      };
    },
    head: ({
      loaderData,
    }: {
      loaderData?: {
        active: ContentLocale | 'es';
        locale: ContentLocale | 'es';
        page: ReturnType<typeof localizedPageInfo>;
      };
    }) =>
      loaderData
        ? seoHead({
            locale: loaderData.active,
            path,
            title: loaderData.page.title,
            description: loaderData.page.description,
            indexableLocales: route.locales,
            datePublished: seedreamReleaseDate,
            dateModified: sitemapLastModified(
              path,
              path === seedreamReleasePath || path === '/seedream-5-5-pro'
                ? '2026-11-15'
                : seedreamReleaseDate
            ),
            image: `${launchImageRoot}/${launchRecipes[loaderData.page.key].image}`,
            imageWidth: 960,
            imageHeight: 640,
            faqItems:
              loaderData.page.type === 'case'
                ? loaderData.locale === 'es'
                  ? path in spanishWorkflows
                    ? spanishWorkflowFaq(loaderData.page.key)
                    : caseFaq(loaderData.page.key, 'es')
                  : caseFaq(loaderData.page.key, loaderData.locale)
                : [],
          })
        : {},
    component: function LaunchPage() {
      const { locale, page } = useLoaderData({ strict: false }) as {
        locale: ContentLocale | 'es';
        page: ReturnType<typeof localizedPageInfo>;
      };
      if (locale === 'es' && path in spanishWorkflows)
        return <SpanishLaunchPage path={path} />;
      const copy = launchLocaleCopy[locale];
      const images: LaunchRecipe[] =
        page.type === 'release'
          ? ['edit', 'alpha', 'poster']
          : page.type === 'case'
            ? [page.key, ...(page.key === 'edit' ? (['product'] as const) : [])]
            : page.type === 'collection'
              ? [page.key]
              : [];
      const workbench =
        page.type === 'case' ? getNanoGeneratorContent(locale) : undefined;
      return (
        <div className="bg-background text-foreground min-h-screen">
          <Header />
          <main className="mx-auto max-w-5xl px-5 py-10" lang={locale}>
            <PageBreadcrumbs current={page.h1} path={path} className="mb-4" />
            <nav
              className="mb-5 flex flex-wrap gap-4 text-sm"
              aria-label={copy.other}
            >
              <Link className="underline" href="/#generator">
                Seedream55ai
              </Link>
              <Link className="underline" href="/guide">
                {copy.steps}
              </Link>
              <Link className="underline" href="/prompts">
                {locale === 'ja'
                  ? 'プロンプト集'
                  : locale === 'zh'
                    ? '提示词库'
                    : spanishPublicLabel('Prompts', getLocale())}
              </Link>
            </nav>
            <h1 className="mb-4 text-4xl font-semibold tracking-tight sm:text-5xl">
              {page.h1}
            </h1>
            <p className="text-muted-foreground mb-6 max-w-3xl text-lg leading-relaxed">
              {page.description}
            </p>
            <Link
              className="bg-primary text-primary-foreground inline-flex rounded-lg px-4 py-2 font-medium"
              href={launchRecipeHref(page.key)}
            >
              {page.type === 'pro' && locale === 'en'
                ? 'Try the available Seedream 5.5 model'
                : copy.next}
            </Link>
            {path === seedreamReleasePath && locale === 'en' && (
              <p className="mt-5 max-w-3xl">
                ByteDance Seed also announced a future Pro version. Follow{' '}
                <Link
                  className="text-primary underline"
                  href="/seedream-5-5-pro"
                >
                  confirmed Seedream 5.5 Pro release details
                </Link>
                . For the available models and their supported workflows, see
                the{' '}
                <Link className="text-primary underline" href="/models">
                  image model directory
                </Link>
                .
              </p>
            )}
            {path === seedreamReleasePath && locale !== 'en' && (
              <p className="mt-5 max-w-3xl">
                <Link
                  className="text-primary underline"
                  href="/seedream-5-5-pro"
                >
                  {locale === 'ja'
                    ? 'Seedream 5.5 Pro の公開情報'
                    : spanishPublicLabel(
                        '查看 Seedream 5.5 Pro 发布进展',
                        getLocale()
                      )}
                </Link>
                {' · '}
                <Link className="text-primary underline" href="/models">
                  {locale === 'ja'
                    ? '画像モデル一覧'
                    : spanishPublicLabel('图片模型目录', getLocale())}
                </Link>
              </p>
            )}
            {workbench && (
              <section className="mt-8 scroll-mt-20" id="generator">
                <BananaGenerator
                  copy={workbench.copy}
                  recipes={[]}
                  returnPath={path}
                  initialDraft={
                    publicRecipeDraft(`launch-${page.key}`) ?? undefined
                  }
                />
              </section>
            )}
            <ModelExampleEvidence path={path} />
            {page.type === 'case' && page.key === 'poster' && (
              <PosterTextDraft locale={locale} />
            )}
            {path === '/transparent-sticker-generator' && <CharacterKit />}
            {page.type === 'release' && (
              <section className="my-8 grid gap-4 md:grid-cols-3">
                {copy.labels.map((label, index) => (
                  <article
                    className="bg-card rounded-xl border p-5"
                    key={label}
                  >
                    <h2 className="mb-2 text-lg font-semibold">{label}</h2>
                    <p>{copy.features[index]}</p>
                  </article>
                ))}
              </section>
            )}
            {path === '/blog/seedream-5-5-how-to-use' && (
              <section className="my-8 space-y-4">
                <h2 className="text-2xl font-semibold">
                  {howToCopy[locale].heading}
                </h2>
                <ol className="list-decimal space-y-3 pl-6">
                  {howToCopy[locale].steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <Link
                  className="text-primary underline"
                  href="/?model=seedream-5.5#generator"
                >
                  {howToCopy[locale].open}
                </Link>
              </section>
            )}
            {page.type === 'case' && page.steps && (
              <section className="my-8">
                <h2 className="mb-3 text-2xl font-semibold">{copy.steps}</h2>
                <ol className="list-decimal space-y-3 pl-6">
                  {page.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                {page.related && (
                  <p className="mt-4">
                    <Link className="underline" href={page.related}>
                      {copy.other}
                    </Link>
                  </p>
                )}
              </section>
            )}
            {!!images.length && (
              <section
                className="my-8 grid gap-4 md:grid-cols-2"
                aria-label={copy.example}
              >
                {images.map((recipe) => (
                  <RecipeCard key={recipe} recipe={recipe} locale={locale} />
                ))}
              </section>
            )}
            {page.type === 'gallery' && <LaunchGallery locale={locale} />}
            {page.type === 'collection' && page.group && (
              <ol className="my-8 grid gap-4 sm:grid-cols-2">
                {launchPromptGroups[page.group].map((prompt, index) => (
                  <li className="space-y-3 rounded-lg border p-4" key={prompt}>
                    <p lang="en">{prompt}</p>
                    <Link
                      className="text-primary underline"
                      href={`/?recipe=${launchPromptId(page.group, index)}#generator`}
                    >
                      {copy.prompt}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
            {page.type === 'comparison' && page.comparison && (
              <section className="my-8 space-y-4">
                <SeedreamComparisonDetails
                  slug={page.comparison[0]}
                  locale={locale}
                />
                <h2 className="text-2xl font-semibold">
                  {comparisonInstructions[locale].heading}
                </h2>
                <p>{comparisonInstructions[locale].setup}</p>
                <p>{comparisonInstructions[locale].review}</p>
                {['seedream-5-pro', 'nano-banana-2.1'].includes(
                  page.comparison[2]
                ) && (
                  <section className="space-y-3 rounded-lg border p-4">
                    <h3 className="text-lg font-semibold">
                      {comparisonChecks[locale].heading}
                    </h3>
                    <p>{comparisonChecks[locale].setup}</p>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      {comparisonChecks[locale].rows.map(([label, detail]) => (
                        <div key={label}>
                          <dt className="font-semibold">{label}</dt>
                          <dd className="text-muted-foreground">{detail}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="text-muted-foreground">
                      {comparisonChecks[locale].note}
                    </p>
                    <Link
                      className="text-primary underline"
                      href={launchRecipeHref('poster')}
                    >
                      {comparisonInstructions[locale].tryModel('Seedream 5.5')}
                    </Link>
                  </section>
                )}
                {page.comparison[2] && (
                  <Link
                    className="text-primary underline"
                    href={`/?model=${page.comparison[2]}&prompt=${encodeURIComponent(launchRecipes.poster.prompt)}#generator`}
                  >
                    {comparisonInstructions[locale].tryModel(
                      page.comparison[1]
                    )}
                  </Link>
                )}
                <p>
                  <a className="underline" href={page.comparison[3]}>
                    {comparisonInstructions[locale].docs(page.comparison[1])}
                  </a>
                </p>
              </section>
            )}
            {page.type === 'price' && (
              <>
                <SeedreamRequestEstimate />
                <CreditUsageGuide />
              </>
            )}
            {page.type === 'case' && page.key === 'listing' && (
              <section className="my-8 space-y-3 rounded-lg border p-5">
                <h2 className="text-2xl font-semibold">
                  {marketplaceOutput[locale][0]}
                </h2>
                {marketplaceOutput[locale].slice(1).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            )}
            {page.type === 'case' && (
              <section className="my-8 space-y-3">
                <h2 className="text-2xl font-semibold">{copy.faq}</h2>
                {caseFaq(page.key, locale).map(({ question, answer }) => (
                  <details key={question} className="rounded-lg border p-4">
                    <summary className="cursor-pointer font-medium">
                      {question}
                    </summary>
                    <p className="text-muted-foreground mt-2">{answer}</p>
                  </details>
                ))}
              </section>
            )}
            {page.type === 'pro' && locale !== 'en' && (
              <section className="my-8 max-w-3xl space-y-3">
                <h2 className="text-2xl font-semibold">
                  {locale === 'ja'
                    ? '現時点で確認できる情報'
                    : spanishPublicLabel('已确认和仍待公布的信息', locale)}
                </h2>
                <p>
                  {locale === 'ja'
                    ? '公開されている繰り返し編集、小さな文字、透過素材の事例は通常版 Seedream 5.5 のものです。上のボタンから現在利用できる通常版を開けます。'
                    : spanishPublicLabel(
                        '已公开的连续编辑、小字与透明素材示例来自 Seedream 5.5 标准版。上方入口打开的是当前可用的标准版。',
                        locale
                      )}
                </p>
                <Link className="text-primary underline" href="/seedream-5-pro">
                  {locale === 'ja'
                    ? '別モデルの Seedream 5.0 Pro を見る'
                    : spanishPublicLabel(
                        '查看另一款模型 Seedream 5.0 Pro',
                        locale
                      )}
                </Link>
              </section>
            )}
            {page.type === 'pro' && locale === 'en' && (
              <section className="my-8 max-w-3xl space-y-3">
                <h2 className="text-2xl font-semibold">
                  Confirmed and still pending
                </h2>
                <p>
                  ByteDance Seed announced Seedream 5.5 on November 9, 2026 and
                  confirmed that a Pro version would follow. The announcement
                  gave no Pro release date, pricing, API model ID or input and
                  output limits.
                </p>
                <p>
                  The published examples of multi-round editing, small text and
                  transparent assets are for Seedream 5.5. The generator above
                  opens the available 5.5 model. The separately released{' '}
                  <Link
                    className="text-primary underline"
                    href="/seedream-5-pro"
                  >
                    Seedream 5.0 Pro
                  </Link>{' '}
                  is also listed in the model directory.
                </p>
              </section>
            )}
            <section className="my-8 space-y-3">
              <h2 className="text-xl font-semibold">{copy.workshop}</h2>
              <LaunchReward />
              <Link className="text-primary underline" href="/pricing">
                {locale === 'ja'
                  ? '料金'
                  : locale === 'zh'
                    ? '价格'
                    : spanishPublicLabel('Pricing', getLocale())}
              </Link>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">{copy.sources}</h2>
              <ul className="list-disc space-y-2 pl-6">
                <li>
                  <a className="underline" href={seedreamReleaseSource}>
                    ByteDance Seed · Seedream 5.5 release
                  </a>
                </li>
                <li>
                  <a className="underline" href={seedreamProductSource}>
                    ByteDance Seed · Seedream 5.5
                  </a>
                </li>
                {path !== seedreamReleasePath && (
                  <li>
                    <Link className="underline" href={seedreamReleasePath}>
                      {copy.releaseH1}
                    </Link>
                  </li>
                )}
              </ul>
            </section>
            <LaunchUseCaseLinks />
          </main>
          <Footer />
        </div>
      );
    },
  };
}

/** Spanish shares the live generator, recipe actions and preview controls. */
function SpanishLaunchPage({ path }: { path: string }) {
  const page = spanishWorkflows[path as keyof typeof spanishWorkflows];
  const workbench = getNanoGeneratorContent('es');
  return (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10" lang="es">
        <PageBreadcrumbs current={page.h1} path={path} className="mb-4" />
        <nav
          className="mb-5 flex flex-wrap gap-4 text-sm"
          aria-label="Flujos relacionados"
        >
          <Link className="underline" href="/#generator">
            Seedream55ai
          </Link>
          <Link className="underline" href="/prompts">
            Prompts
          </Link>
          <Link className="underline" href="/pricing">
            Precios
          </Link>
        </nav>
        <h1 className="mb-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          {page.h1}
        </h1>
        <p className="text-muted-foreground mb-6 max-w-3xl text-lg leading-relaxed">
          {page.description}
        </p>
        <Link
          className="bg-primary text-primary-foreground inline-flex rounded-lg px-4 py-2 font-medium"
          href={launchRecipeHref(page.key)}
        >
          Continuar en el generador
        </Link>
        <section className="mt-8 scroll-mt-20" id="generator">
          <BananaGenerator
            copy={workbench.copy}
            recipes={[]}
            returnPath={path}
            initialDraft={publicRecipeDraft(`launch-${page.key}`) ?? undefined}
          />
        </section>
        <ModelExampleEvidence path={path} />
        {page.key === 'poster' && <PosterTextDraft locale="es" />}
        <section className="my-8">
          <h2 className="mb-3 text-2xl font-semibold">Cómo empezar</h2>
          <ol className="list-decimal space-y-3 pl-6">
            {page.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section
          className="my-8 grid gap-4 md:grid-cols-2"
          aria-label="Ejemplos creativos"
        >
          <RecipeCard recipe={page.key} locale="es" />
          {page.key === 'edit' && <RecipeCard recipe="product" locale="es" />}
        </section>
        <section className="my-8 space-y-3">
          <h2 className="text-2xl font-semibold">Preguntas frecuentes</h2>
          {spanishWorkflowFaq(page.key).map(({ question, answer }) => (
            <details key={question} className="rounded-lg border p-4">
              <summary className="cursor-pointer font-medium">
                {question}
              </summary>
              <p className="text-muted-foreground mt-2">{answer}</p>
            </details>
          ))}
        </section>
        <section className="my-8 space-y-3">
          <h2 className="text-xl font-semibold">Prueba Seedream55ai</h2>
          <LaunchReward />
          <Link className="text-primary underline" href="/pricing">
            Ver precios y créditos
          </Link>
        </section>
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Fuentes oficiales</h2>
          <p>
            <a className="underline" href={seedreamReleaseSource}>
              ByteDance Seed · Lanzamiento de Seedream 5.5
            </a>
          </p>
          <p>
            <a className="underline" href={seedreamProductSource}>
              ByteDance Seed · Seedream 5.5
            </a>
          </p>
        </section>
        <nav
          className="bg-card my-8 rounded-xl border p-5"
          aria-label="Otros flujos de creación"
        >
          <h2 className="mb-3 text-lg font-semibold">Sigue creando</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
            {spanishPageLinks
              .filter((item) => item.href !== path)
              .map((item) => (
                <Link
                  className="text-primary underline"
                  key={item.href}
                  href={item.href}
                >
                  {item.label}
                </Link>
              ))}
          </div>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
