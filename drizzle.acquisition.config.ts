import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/acquisition-migration.ts',
  out: './drizzle/acquisition',
  dialect: 'sqlite',
});
