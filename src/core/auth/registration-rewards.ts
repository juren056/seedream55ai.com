import { inArray } from 'drizzle-orm';

import { db } from '@/core/db';
import { config } from '@/config/db/schema';
import {
  REGISTRATION_REWARD_SETTINGS,
  registrationRewards,
} from '@/lib/registration-rewards';

/** Bypass worker caches so the next award uses saved admin settings. */
export async function getRegistrationRewards() {
  const rows = await db()
    .select({ name: config.name, value: config.value })
    .from(config)
    .where(inArray(config.name, Object.values(REGISTRATION_REWARD_SETTINGS)));
  return registrationRewards(
    Object.fromEntries(
      rows
        .filter((row: { value: string | null }) => row.value !== null)
        .map((row: { name: string; value: string | null }) => [
          row.name,
          row.value!,
        ])
    )
  );
}
