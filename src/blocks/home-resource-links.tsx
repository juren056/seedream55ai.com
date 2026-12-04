import {
  ArrowUpRight,
  Boxes,
  Image,
  Snowflake,
  WandSparkles,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { getLocale } from '@/paraglide/runtime.js';

import '@/styles/tool-navigation.css';

const copy = {
  en: [
    'Image utilities',
    'Create with AI',
    'Christmas studio',
    'Model previews',
    'Browse all tools',
    'All free image tools',
    'Compress an image',
    'Convert an image',
    'Make a photo collage',
    'Product photos',
    'Posters',
    'Logo design',
    'Scientific figures',
    'Explore models',
    'Free options',
    'Christmas photo generator',
    'Christmas prompts',
  ],
  zh: [
    '图片处理',
    'AI 创作',
    '圣诞创作',
    '模型预览',
    '浏览全部工具',
    '全部免费图片工具',
    '图片压缩',
    '图片格式转换',
    '照片拼贴',
    '商品摄影',
    '海报生成',
    '标志设计',
    '科研配图',
    '浏览模型',
    '免费体验',
    '圣诞照片生成器',
    '圣诞提示词',
  ],
  ja: [
    '画像ツール',
    'AI で作成',
    'クリスマス特集',
    'モデルプレビュー',
    'すべてのツールを見る',
    '無料画像ツール一覧',
    '画像を圧縮',
    '画像形式を変換',
    'フォトコラージュ',
    '商品写真',
    'ポスター作成',
    'ロゴデザイン',
    '科学図版',
    'モデル一覧',
    '無料で試す',
    'クリスマス写真の作成',
    'クリスマス用プロンプト',
  ],
  es: [
    'Edición de imágenes',
    'Crear con IA',
    'Navidad',
    'Vista previa de modelos',
    'Ver todas las herramientas',
    'Herramientas gratuitas',
    'Comprimir imágenes',
    'Convertir imágenes',
    'Crear un collage',
    'Fotos de productos',
    'Carteles',
    'Diseño de logotipos',
    'Figuras científicas',
    'Explorar modelos',
    'Opciones gratuitas',
    'Generador de fotos navideñas',
    'Prompts de Navidad',
  ],
};

export function HomeResourceLinks({
  onNavigate,
  mobile,
}: {
  onNavigate: () => void;
  mobile?: boolean;
}) {
  const locale = getLocale();
  const c = copy[locale as keyof typeof copy] || copy.en;
  const groups = [
    {
      title: c[0],
      icon: Image,
      links: [
        ['/free-tools', c[5]],
        ['/image-compressor', c[6]],
        ['/image-converter', c[7]],
        ['/photo-collage-maker', c[8]],
      ],
    },
    {
      title: c[1],
      icon: WandSparkles,
      links:
        locale === 'es'
          ? [
              ['/seedream-5-5-product-photo', c[9]],
              ['/seedream-5-5-poster-generator', c[10]],
              ['/seedream-5-5-transparent-png', 'PNG transparente'],
              ['/seedream-5-5-multi-turn-editing', 'Edición por etapas'],
              ['/prompts', 'Biblioteca de prompts'],
              ['/free', c[14]],
            ]
          : [
              ['/ai-product-photo-generator', c[9]],
              ['/ai-poster-generator', c[10]],
              ['/logo', c[11]],
              ['/scientific-figures', c[12]],
              ['/models', c[13]],
              ['/free', c[14]],
            ],
    },
    {
      title: c[2],
      icon: Snowflake,
      english: true,
      links: [
        ['/ai-christmas-photo-generator', c[15]],
        ['/christmas-ai-prompts', c[16]],
      ],
    },
    {
      title: c[3],
      icon: Boxes,
      english: true,
      links: [
        ['/gpt-image-2-6', 'GPT Image 2.6'],
        ['/nano-banana-3', 'Nano Banana 3'],
        ['/magi-2', 'MAGI-2'],
      ],
    },
  ];
  return (
    <div className="tool-directory" data-resource-menu="">
      <div className="tool-directory-groups">
        {groups.map(({ title, icon: Icon, english, links }, index) => {
          const heading = (
            <>
              <Icon size={17} aria-hidden="true" />
              <strong>{title}</strong>
              {english && locale !== 'en' && <small>EN</small>}
            </>
          );
          const items = (
            <ul>
              {links.map(([href, label]) => (
                <li key={href}>
                  {english ? (
                    <a href={href} hrefLang="en" onClick={onNavigate}>
                      {label}
                    </a>
                  ) : (
                    <Link href={href} onClick={onNavigate}>
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          );
          return mobile ? (
            <details
              key={title}
              open={index === 0}
              className="tool-directory-group"
            >
              <summary>{heading}</summary>
              {items}
            </details>
          ) : (
            <div key={title} className="tool-directory-group">
              <div className="tool-directory-title">{heading}</div>
              {items}
            </div>
          );
        })}
      </div>
      <Link href="/tools" className="tool-directory-all" onClick={onNavigate}>
        {c[4]} <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
