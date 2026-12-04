import { sql } from 'drizzle-orm';

import { db } from '@/core/db';
import { registrationLocation } from '@/core/registration-location';
import { envConfigs } from '@/config';
import { userRegistrationLocation } from '@/config/db/schema';

/** Only called by the account creation hook. Duplicate callbacks never overwrite signup facts. */
export async function recordRegistrationLocation(userId: string) {
  const insert = db()
    .insert(userRegistrationLocation)
    .values({ userId, ...registrationLocation() });
  if (envConfigs.database_provider === 'mysql') {
    await insert.onDuplicateKeyUpdate({
      set: { userId: sql`${userRegistrationLocation.userId}` },
    });
  } else await insert.onConflictDoNothing();
}
