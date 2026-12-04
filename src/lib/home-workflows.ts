import type { referenceRoles } from './reference-sets';

export const homeWorkflowIds = [
  'create',
  'edit',
  'transparent',
  'references',
  'product',
  'character',
] as const;
export type HomeWorkflowId = (typeof homeWorkflowIds)[number];
export type HomeWorkflowItem = {
  id: HomeWorkflowId;
  label: string;
  description: string;
  href: string;
  image: string;
  video?: string;
  example: string;
  prompt: string;
};
export type HomeWorkflowConfig = {
  title: string;
  details: string;
  examples: string;
  load: string;
  notice: string;
  reference: string;
  play: string;
  pause: string;
  source: string;
  items: HomeWorkflowItem[];
  roles: Record<(typeof referenceRoles)[number], string>;
};
export function homeWorkflowFromSearch(
  search: string
): HomeWorkflowId | undefined {
  const params = new URLSearchParams(search);
  const value = params.get('workflow');
  if (homeWorkflowIds.includes(value as HomeWorkflowId))
    return value as HomeWorkflowId;
  if (params.has('productProject')) return 'product';
  if (params.has('characterProject')) return 'character';
  return undefined;
}
export function workflowMode(id: HomeWorkflowId) {
  return id === 'edit' || id === 'references' || id === 'product'
    ? ('edit' as const)
    : ('generate' as const);
}
