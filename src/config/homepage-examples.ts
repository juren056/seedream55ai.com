import {
  HOMEPAGE_SCENARIOS,
  HOMEPAGE_SCENE_REVISION,
  scenarioImage,
  scenarioSelection,
} from './homepage-scenarios';

export const HOMEPAGE_IMAGE_REVISION = HOMEPAGE_SCENE_REVISION;
export const homepageImage = scenarioImage;
export const homepageExampleSelection = scenarioSelection;
export const HOMEPAGE_EXAMPLES = HOMEPAGE_SCENARIOS.map((scenario) => ({
  ...scenario,
  imageId: scenario.id,
}));
export const HOMEPAGE_PREVIEW_EXAMPLES = HOMEPAGE_EXAMPLES.filter(
  (scenario) => scenario.group === 'preview'
);
export const HOMEPAGE_FEATURE_EXAMPLES = HOMEPAGE_EXAMPLES.filter(
  (scenario) => scenario.group === 'feature'
);
export const HOMEPAGE_USECASE_EXAMPLES = HOMEPAGE_EXAMPLES.filter(
  (scenario) => scenario.group === 'usecase'
);
