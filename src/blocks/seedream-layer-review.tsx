import { useEffect, useState } from 'react';

import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { m } from '@/paraglide/messages.js';
import { SeedreamLayerReview } from '@/components/seedream-layer-review';

export function OwnedLayerReview({ taskId }: { taskId: string }) {
  return (
    <SeedreamLayerReview
      taskId={taskId}
      canvasCopy={{
        x: m['workflow.layer_review.x'](),
        y: m['workflow.layer_review.y'](),
        scale: m['workflow.layer_review.scale'](),
        rotation: m['workflow.layer_review.rotation'](),
        opacity: m['workflow.layer_review.opacity'](),
        locked: m['workflow.layer_review.locked'](),
        group: m['workflow.layer_review.group'](),
        up: m['workflow.layer_review.up'](),
        down: m['workflow.layer_review.down'](),
      }}
      copy={{
        title: m['workflow.layer_review.title'](),
        save: m['workflow.layer_review.save'](),
        saved: m['workflow.layer_review.saved'](),
        color: m['workflow.layer_review.color'](),
        size: m['workflow.layer_review.size'](),
        align: m['workflow.layer_review.align'](),
        empty: m['workflow.layer_review.empty'](),
        font: m['workflow.layer_review.font'](),
        overflow: m['workflow.layer_review.overflow'](),
        export: m['workflow.layer_review.export'](),
        loading: m['workflow.layer_review.loading'](),
        error: m['workflow.layer_review.error'](),
      }}
    />
  );
}

export function LayerReviewEntry() {
  const [taskId, setTaskId] = useState('');
  useEffect(() => {
    const id =
      new URLSearchParams(window.location.search).get('layerTask') || '';
    if (/^[a-zA-Z0-9_-]{1,100}$/.test(id)) setTaskId(id);
  }, []);
  return taskId && seedreamWorkflowsV2Enabled ? (
    <div className="mx-auto w-full max-w-6xl px-4">
      <OwnedLayerReview taskId={taskId} />
    </div>
  ) : null;
}
