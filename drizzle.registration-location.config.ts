import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/registration-location-migration.ts',
  out: './drizzle/registration-location',
  dialect: 'sqlite',
});
