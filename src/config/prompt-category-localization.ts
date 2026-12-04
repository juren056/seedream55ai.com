import type { ContentLocale } from '@/config/locale/content';

const names = {
  en: [
    'Poster',
    'Product',
    'Typography',
    'Infographic',
    'Ecommerce',
    'UI',
    'Illustration',
    'Photography',
    'Chinese',
  ],
  zh: [
    '海报',
    '商品',
    '文字排版',
    '信息图',
    '电商',
    '界面设计',
    '插画',
    '摄影',
    '中文',
  ],
  ja: [
    'ポスター',
    '商品',
    '文字組版',
    '図解',
    'EC',
    'UI',
    'イラスト',
    '写真',
    '中国語',
  ],
  es: [
    'Carteles',
    'Productos',
    'Tipografía',
    'Infografías',
    'Comercio electrónico',
    'Interfaces',
    'Ilustración',
    'Fotografía',
    'Chino',
  ],
};
const categories = [
  'poster',
  'product',
  'typography',
  'infographic',
  'ecommerce',
  'ui',
  'illustration',
  'photography',
  'chinese',
];
export function promptCategoryName(category: string, locale: ContentLocale) {
  return names[locale][categories.indexOf(category)] ?? category;
}
