import {
  HOMEPAGE_SCENARIOS,
  scenarioImage,
  scenarioSelection,
} from './homepage-scenarios';

export const CAPABILITY_EXAMPLES = HOMEPAGE_SCENARIOS.filter(
  (scenario) => scenario.group === 'capability'
).map((scenario) => ({ ...scenario, image: scenarioImage(scenario.id) }));
export const capabilityExampleSelection = scenarioSelection;
