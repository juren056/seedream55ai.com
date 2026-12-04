import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/system-notification-schema.ts',
  out: './drizzle/system-notifications',
  dialect: 'sqlite',
});
