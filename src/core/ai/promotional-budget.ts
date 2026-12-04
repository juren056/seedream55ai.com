import { inArray } from 'drizzle-orm';

import { db } from '@/core/db';
import { config } from '@/config/db/schema';
import {
  PROMOTIONAL_BUDGET_SETTINGS,
  promotionalBudgetLimits,
} from '@/lib/promotional-budget';

/** Fresh, non-secret settings: admin edits affect the next request. */
export async function getPromotionalBudgetLimits() {
  const rows = await db()
    .select({ name: config.name, value: config.value })
    .from(config)
    .where(inArray(config.name, Object.values(PROMOTIONAL_BUDGET_SETTINGS)));
  return promotionalBudgetLimits(
    Object.fromEntries(
      rows
        .filter((r: { value: string | null }) => r.value !== null)
        .map((r: { name: string; value: string | null }) => [r.name, r.value!])
    )
  );
}
