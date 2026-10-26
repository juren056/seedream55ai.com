import { envConfigs } from '@/config';
import type { BananaGeneratorSelection } from '@/lib/banana-generator-navigation';

import data from './homepage-scenarios.json';

export type HomepageScenario = {
  id: string;
  group: 'preview' | 'feature' | 'capability' | 'usecase';
  mode: 'generate' | 'edit';
  scene: string;
  ratio: string;
  prompt: string;
  referenceImage?: string;
};
/** One editorial scene per permanent homepage slot. */
export const HOMEPAGE_SCENARIOS = data as readonly HomepageScenario[];
export const HOMEPAGE_SCENE_REVISION = 'scenes-20261025';
export const scenarioImage = (id: string) =>
  `/images/seedream55/scenes/${id}.webp?v=${HOMEPAGE_SCENE_REVISION}`;
export function scenarioSelection(
  scenario: HomepageScenario
): BananaGeneratorSelection {
  return {
    model: 'seedream-5.5',
    mode: scenario.mode,
    prompt: scenario.prompt,
    aspectRatio: scenario.ratio,
    scene:
      scenario.scene === 'portrait'
        ? 'character'
        : scenario.scene === 'story'
          ? 'general'
          : scenario.scene,
    focus: 'prompt',
    // Use the source panel, never the finished comparison illustration.
    imageUrls:
      scenario.mode === 'edit' && scenario.referenceImage
        ? [new URL(scenario.referenceImage, envConfigs.app_url).href]
        : [],
  };
}
