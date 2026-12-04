import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/notification-migration.ts',
  out: './drizzle/notifications',
  dialect: 'sqlite',
});
