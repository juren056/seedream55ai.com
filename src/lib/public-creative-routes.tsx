import { envConfigs } from '@/config';
import type { CreativeModelId } from '@/config/creative-studio';
import type { CreativeToolId } from '@/config/creative-tools';
import { contentLocale } from '@/config/locale/content';
import { findPublicModel, findPublicTool } from '@/config/public-creative';
import { publicModelTranslation } from '@/config/public-model-localization';
import { publicToolTranslation } from '@/config/public-tool-localization';
import { seoHead } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { UpscaleExportExample } from '@/blocks/search-workflow-examples';
import { LayerReviewEntry } from '@/blocks/seedream-layer-review';
import { SeedreamLayerSubmit } from '@/blocks/seedream-layer-submit';
import { TextEditingToolNotes } from '@/blocks/text-editing-guide';
import { DedicatedToolPage } from '@/components/dedicated-tool-workspace';
import { PublicModelPage } from '@/components/public-model-generator';

export function publicModelRouteOptions(modelId: CreativeModelId) {
  const page = findPublicModel(modelId)!;
  const isPreview = page.availability !== undefined;
  return {
    loader: () => {
      const locale = contentLocale(getLocale());
      return { locale, translation: publicModelTranslation(page, locale) };
    },
    head: ({
      loaderData,
    }: {
      loaderData?: {
        locale: string;
        translation?: ReturnType<typeof publicModelTranslation>;
      };
    }) =>
      loaderData
        ? seoHead({
            locale: loaderData.locale,
            path: page.path,
            title:
              loaderData.translation?.title ||
              page.seoTitle ||
              (isPreview
                ? `${page.name} Image Generator — API Preview | ${envConfigs.app_name}`
                : `${page.name} Image Generator & Editor | ${envConfigs.app_name}`),
            description:
              loaderData.translation?.summary ||
              page.seoDescription ||
              (isPreview
                ? `${page.summary} Preview the prepared workspace; generation stays disabled until the official API and pricing are verified.`
                : `${page.summary} Use the dedicated ${page.name} workflow with accurate inputs, reference limits, and server-verified credit pricing.`),
            type: 'website',
            dateModified:
              page.dateModified || (isPreview ? '2026-09-20' : '2026-09-12'),
            image: page.image,
            indexableLocales: isPreview ? ['en'] : ['en', 'zh', 'ja', 'es'],
            extraSchemas: isPreview
              ? []
              : [
                  {
                    '@type': 'WebApplication',
                    name: page.name,
                    applicationCategory: 'MultimediaApplication',
                    operatingSystem: 'Web',
                  },
                ],
          })
        : {},
    component: () => (
      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <Header />
        <PublicModelPage modelId={modelId} />
        <Footer />
      </div>
    ),
  };
}

export function publicToolRouteOptions(toolId: CreativeToolId) {
  const tool = findPublicTool(toolId)!;
  return {
    loader: () => {
      const locale = contentLocale(getLocale());
      return { locale, translation: publicToolTranslation(toolId, locale) };
    },
    head: ({
      loaderData,
    }: {
      loaderData?: {
        locale: string;
        translation?: ReturnType<typeof publicToolTranslation>;
      };
    }) =>
      loaderData
        ? seoHead({
            locale: loaderData.locale,
            path: tool.path,
            title:
              loaderData.translation?.[0] ||
              tool.seoTitle ||
              `${tool.name} Online | ${envConfigs.app_name}`,
            description:
              loaderData.translation?.[1] ||
              tool.seoDescription ||
              `${tool.summary} Open a task-specific workspace with visible controls, result preview, and clear processing costs.`,
            type: 'website',
            dateModified: toolId === 'T10' ? '2026-11-15' : '2026-09-12',
            image: tool.image,
            indexableLocales: ['en', 'zh', 'ja', 'es'],
            extraSchemas: [
              {
                '@type': 'WebApplication',
                name: loaderData.translation?.[0] || tool.name,
                applicationCategory: 'MultimediaApplication',
                operatingSystem: 'Web',
              },
            ],
          })
        : {},
    component: () => (
      <div className="bg-background text-foreground flex min-h-screen flex-col">
        <Header />
        {(toolId === 'T11' || toolId === 'T12') && <SeedreamLayerSubmit />}
        <DedicatedToolPage toolId={toolId} />
        {(toolId === 'T11' || toolId === 'T12') && <LayerReviewEntry />}
        {toolId === 'T10' && <UpscaleExportExample />}
        {(toolId === 'T11' || toolId === 'T12') && (
          <TextEditingToolNotes layers={toolId === 'T11'} />
        )}
        <Footer />
      </div>
    ),
  };
}
