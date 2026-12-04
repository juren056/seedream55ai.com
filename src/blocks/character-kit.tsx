import type { ComponentProps } from 'react';

import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { m } from '@/paraglide/messages.js';
import { CharacterKitWorkspace } from '@/components/character-kit-workspace';

export function CharacterKit(
  props: Omit<ComponentProps<typeof CharacterKitWorkspace>, 'copy'> = {}
) {
  if (!seedreamWorkflowsV2Enabled) return null;
  return (
    <CharacterKitWorkspace
      {...props}
      copy={{
        title: m['workflow.sticker_kit.title'](),
        notice: m['workflow.sticker_kit.notice'](),
        quote: m['workflow.sticker_kit.quote'](),
        run: m['workflow.sticker_kit.run'](),
        resume: m['workflow.sticker_kit.resume'](),
        download: m['workflow.sticker_kit.download'](),
        use: m['workflow.sticker_kit.use'](),
        busy: m['workflow.sticker_kit.busy'](),
        error: m['workflow.sticker_kit.error'](),
        total: m['workflow.sticker_kit.total'](),
        saved: m['workflow.sticker_kit.saved'](),
        wave: m['workflow.sticker_kit.wave'](),
        celebrate: m['workflow.sticker_kit.celebrate'](),
        think: m['workflow.sticker_kit.think'](),
        sleep: m['workflow.sticker_kit.sleep'](),
      }}
    />
  );
}
