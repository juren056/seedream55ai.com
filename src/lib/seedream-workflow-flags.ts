import { envConfigs } from '@/config';

/** Build-time release switch; off by default until the v2 acceptance gate passes. */
export const seedreamWorkflowsV2Enabled =
  envConfigs.seedream55_workflows_v2_enabled === 'true';
/** Layer submission uses a capped quote, atomic reservation and actual-count settlement. */
export const seedreamLayerizeSubmissionEnabled =
  seedreamWorkflowsV2Enabled &&
  envConfigs.seedream55_layerize_enabled === 'true';
