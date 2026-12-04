import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/credit-geo-migration.ts',
  out: './drizzle/credit-geo',
  dialect: 'sqlite',
});
