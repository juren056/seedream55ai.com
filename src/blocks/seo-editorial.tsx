import { SeedreamEditorial } from '@/blocks/seedream-editorial';

export function SeoEditorial({ id }: { id: string }) {
  return <SeedreamEditorial pricing={id === 'pricing'} />;
}
