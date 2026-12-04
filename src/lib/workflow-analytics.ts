import { trackFunnelEvent } from '@/lib/analytics-events';

export type WorkflowEvent =
  | 'workflow_open'
  | 'workflow_exit'
  | 'workflow_error'
  | 'workflow_branch'
  | 'workflow_saved'
  | 'workflow_export'
  | 'workflow_export_failed';
type Workflow =
  | 'edit'
  | 'layer_review'
  | 'reference_set'
  | 'product_set'
  | 'character_set';
/** An allowlist, not a denylist: prompts, task IDs, URLs and OCR text cannot enter telemetry. */
export function workflowEventParams(input: {
  workflow: Workflow;
  count?: number;
  format?: 'png' | 'zip' | 'json';
}) {
  return {
    workflow: input.workflow,
    ...(Number.isInteger(input.count) &&
    input.count! >= 0 &&
    input.count! <= 500
      ? { count: input.count! }
      : {}),
    ...(['png', 'zip', 'json'].includes(input.format || '')
      ? { format: input.format! }
      : {}),
  };
}
export function trackWorkflowEvent(
  event: WorkflowEvent,
  input: Parameters<typeof workflowEventParams>[0]
) {
  trackFunnelEvent(event, workflowEventParams(input));
}
