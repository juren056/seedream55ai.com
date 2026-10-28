import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/welcome-offer-migration.ts',
  out: './drizzle/welcome-offer',
  dialect: 'sqlite',
});
