import { createFileRoute } from '@tanstack/react-router';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { esModelsDirectoryCopy } from '@/config/locale/spanish-workspace-copy';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { LaunchUseCaseLinks } from '@/blocks/seedream-launch';
import { ModelsDirectory } from '@/components/public-model-generator';

const localizedModels = {
  zh: {
    label: '图片模型',
    title: '按任务选择图片模型',
    intro:
      '按生成、参考编辑和画幅要求比较模型。进入专属工作台后，可以确认输入限制和本次积分报价。',
    product: '商品图提示词',
    poster: '海报提示词',
    preview: 'API 预览',
    soon: '即将推出',
    open: '试用',
    openPreview: '预览',
    summaries: {
      'seedream-5.5':
        '生成图片并基于参考图编辑。连续修改时保留各轮结果，方便比对。',
      'seedream-5-pro': '适合需要更大输出尺寸的编辑和生成任务。',
      'gpt-image-2.5-flare':
        '为广告创意准备细节丰富的初稿，再检查结构、文字和构图。',
      'gpt-image-2.5-sunburst':
        '用独立端点探索图像方案或迭代编辑，提交前核对积分。',
      'flux-2-pro': '根据提示词与参考图控制构图和美术方向。',
    },
    pro: '查看 Seedream 5.5 Pro 发布进展',
  },
  ja: {
    label: '画像モデル',
    title: '目的に合う画像モデルを選ぶ',
    intro:
      '画像生成、参照画像を使った編集、構図に適したモデルを比較できます。各制作画面で入力条件と必要なクレジットを確認してください。',
    product: '商品画像のプロンプト',
    poster: 'ポスターのプロンプト',
    preview: 'API プレビュー',
    soon: '公開予定',
    open: '試す',
    openPreview: '確認する',
    summaries: {
      'seedream-5.5':
        '画像を生成し、参照画像を使って編集できます。繰り返し編集では各回の出力を残し、変化を比較できます。',
      'seedream-5-pro': '大きな出力サイズが必要な生成や参照編集に使えます。',
      'gpt-image-2.5-flare':
        '広告素材の下案を作り、被写体、文字、構図の細部を確認するためのモデルです。',
      'gpt-image-2.5-sunburst':
        '専用エンドポイントで画像の案出しや編集ができます。実行前に見積もりを確認してください。',
      'flux-2-pro':
        '指示や参照画像を使って、構図やアートディレクションを調整します。',
    },
    pro: 'Seedream 5.5 Pro の公開情報を見る',
  },

  es: esModelsDirectoryCopy,
};

export const Route = createFileRoute('/models')({
  loader: () => {
    const locale = getLocale();
    return {
      locale,
      copy:
        locale === 'zh' || locale === 'ja' || locale === 'es'
          ? localizedModels[locale]
          : undefined,
    };
  },
  head: ({ loaderData }) =>
    loaderData
      ? seoHead({
          locale: loaderData.locale,
          path: '/models',
          title: `${loaderData.copy?.title ?? 'AI Image Models for Generation & Editing'} | ${envConfigs.app_name}`,
          description:
            loaderData.copy?.intro ??
            'Compare image generation and editing models, then open a dedicated generator with accurate inputs, limits, and credit pricing.',
          type: 'website',
          dateModified: '2026-11-15',
        })
      : {},
  component: ModelsPage,
});

function ModelsPage() {
  const { copy } = Route.useLoaderData();
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />
      <ModelsDirectory copy={copy} />
      <div className="mx-auto w-full max-w-6xl px-5">
        {copy ? (
          <Link className="text-primary underline" href="/seedream-5-5-pro">
            {copy.pro}
          </Link>
        ) : (
          <section className="mb-6 space-y-2 rounded-xl border p-5">
            <h2 className="text-lg font-semibold">
              Seedream 5.5 release and model choice
            </h2>
            <p className="text-muted-foreground">
              Seedream 5.5 is available for generation and reference editing.
              For multi-round edits, start with one accepted image and check
              what changed after each round. For cutouts from an existing photo,
              start with the{' '}
              <Link className="underline" href="/image-background-remover">
                background remover
              </Link>
              . To enlarge an existing image, use the{' '}
              <Link className="underline" href="/ai-image-upscaler">
                2× or 4× upscaler
              </Link>
              .
            </p>
            <Link className="text-primary underline" href="/seedream-5-5-pro">
              Seedream 5.5 Pro release status and confirmed details
            </Link>
          </section>
        )}
        <LaunchUseCaseLinks />
      </div>
      <Footer />
    </div>
  );
}
