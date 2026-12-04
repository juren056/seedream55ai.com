import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/download-quota-migration.ts',
  out: './drizzle/download-quota',
  dialect: 'sqlite',
});
