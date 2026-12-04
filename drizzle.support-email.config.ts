import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/config/db/support-email-schema.ts',
  out: './drizzle/support-email',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL || 'file:data/support-email-dev.db',
  },
});
