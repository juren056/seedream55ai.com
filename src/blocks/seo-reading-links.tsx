import { Link } from '@/core/i18n/navigation';
import { contentLocale } from '@/config/locale/content';
import { spanishPageLinks } from '@/config/locale/spanish-pages';
import { getLocale } from '@/paraglide/runtime.js';

const groups = [
  {
    id: 'models',
    title: ['Choose a model', '选择模型', 'モデルを選ぶ'],
    links: [
      [
        '/blog/seedream-5-5-vs-seedream-5-0-pro',
        'Seedream 5.5 vs 5.0 Pro',
        'Seedream 5.5 与 5.0 Pro',
        'Seedream 5.5 と 5.0 Pro',
      ],
      [
        '/blog/seedream-5-5-vs-nano-banana-2-1',
        'Seedream 5.5 vs Nano Banana 2.1',
        'Seedream 5.5 与 Nano Banana 2.1',
        'Seedream 5.5 と Nano Banana 2.1',
      ],
      [
        '/blog/seedream-5-5-vs-gpt-image-2-5',
        'Seedream 5.5 vs GPT Image 2.5',
        'Seedream 5.5 与 GPT Image 2.5',
        'Seedream 5.5 と GPT Image 2.5',
      ],
      [
        '/blog/seedream-5-5-vs-midjourney',
        'Seedream 5.5 vs Midjourney',
        'Seedream 5.5 与 Midjourney',
        'Seedream 5.5 と Midjourney',
      ],
      [
        '/gpt-image-2-5-flare-vs-sunburst',
        'GPT Image: Flare or Sunburst',
        'GPT Image：Flare 或 Sunburst',
        'GPT Image：Flare と Sunburst',
      ],
    ],
  },
  {
    id: 'budget',
    title: ['Plan your image budget', '估算图片预算', '画像の予算を立てる'],
    links: [
      [
        '/blog/seedream-5-5-price-per-image',
        'Seedream credits per image',
        'Seedream 单图积分估算',
        'Seedream の画像単位のクレジット',
      ],
      [
        '/gpt-image-2-5-api-pricing',
        'GPT Image API and workspace pricing',
        'GPT Image API 与工作台计费',
        'GPT Image API とワークスペースの料金',
      ],
    ],
  },
  {
    id: 'delivery',
    title: [
      'Prepare and review your images',
      '准备与检查图片',
      '画像の準備と確認',
    ],
    links: [
      [
        '/blog/consistent-characters',
        'Keep a character consistent',
        '保持角色一致性',
        'キャラクターの一貫性',
      ],
      [
        '/blog/image-export-resolution',
        'Export sizes and resolution',
        '导出尺寸与分辨率',
        '書き出しサイズと解像度',
      ],
      [
        '/blog/commercial-use-and-watermarks',
        'Commercial use and watermarks',
        '商业使用与水印',
        '商用利用と透かし',
      ],
      [
        '/gpt-image-2-5-product-photo-editor',
        'Edit a product photo',
        '编辑商品照片',
        '商品写真を編集',
      ],
      [
        '/gpt-image-2-5-poster-generator',
        'Create a text-led poster',
        '制作文字海报',
        '文字を使ったポスター制作',
      ],
      [
        '/gpt-image-2-5-4k-generator',
        'Prepare a 4K image brief',
        '准备 4K 图片简报',
        '4K画像の指示を準備',
      ],
    ],
  },
] as const;

/** Crawlable contextual links on interior pages; never mounted on the homepage. */
export function SeoReadingLinks({
  budgetOnly = false,
}: {
  budgetOnly?: boolean;
}) {
  if (getLocale() === 'es')
    return (
      <nav
        className="my-10 space-y-5"
        aria-label="Sigue explorando"
        data-seo-reading-links
      >
        <h2 className="text-2xl font-semibold">Sigue explorando</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {spanishPageLinks
            .filter(
              (item) => !budgetOnly || ['/free', '/pricing'].includes(item.href)
            )
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-primary underline underline-offset-4"
              >
                {item.label}
              </Link>
            ))}
        </div>
        {!budgetOnly && (
          <p>
            <Link
              href="/blog/image-export-resolution"
              className="text-primary underline"
            >
              Calcula las dimensiones y prepara el archivo final
            </Link>
          </p>
        )}
      </nav>
    );
  const locale = contentLocale(getLocale());
  const index = locale === 'zh' ? 1 : locale === 'ja' ? 2 : 0;
  const heading = ['Further reading', '延伸阅读', '関連ガイド'][index];
  return (
    <nav
      aria-label={heading}
      className="my-10 space-y-5"
      data-seo-reading-links
    >
      <h2 className="text-2xl font-semibold">{heading}</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        {groups
          .filter((group) => !budgetOnly || group.id === 'budget')
          .map((group) => (
            <section key={group.id}>
              <h3 className="mb-2 font-semibold">{group.title[index]}</h3>
              <ul className="space-y-2 text-sm leading-6">
                {group.links.map((item) => (
                  <li key={item[0]}>
                    <Link
                      className="text-primary underline underline-offset-4"
                      href={item[0]}
                    >
                      {item[index + 1]}
                    </Link>
                  </li>
                ))}
                {group.id === 'delivery' && locale === 'zh' && (
                  <li>
                    <Link
                      className="text-primary underline underline-offset-4"
                      href="/blog/seedream-5-5-how-to-use"
                    >
                      Seedream 5.5 中文上手步骤
                    </Link>
                  </li>
                )}
              </ul>
            </section>
          ))}
      </div>
    </nav>
  );
}
