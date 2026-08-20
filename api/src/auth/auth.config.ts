import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';

// Better Auth's config is evaluated at module-load time, before Nest's DI
// container exists — so this uses its own PrismaClient instance rather than
// the app's PrismaService. Both point at the same database.
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  basePath: '/api/auth',
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  // The browser's Origin header reflects wherever it actually loaded the page
  // from (the Vite dev server or the dockerized Nginx), never the api's own
  // port directly — both are same-origin-proxied to this api, but Better
  // Auth's CSRF origin check still needs them listed explicitly.
  trustedOrigins: process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(',') ?? [
    'http://localhost:5173',
    'http://localhost:8080',
  ],
  emailAndPassword: {
    enabled: true,
    // No real Email module until Phase 7 (docs/phases/phase-7-remaining-modules.md) —
    // log the reset link server-side instead of emailing it. Replace this once
    // EmailModule exists.
    sendResetPassword: async ({ user, url }) => {
      console.log(`[auth] password reset requested for ${user.email}: ${url}`);
    },
  },
  user: {
    additionalFields: {
      localePreference: {
        type: 'string',
        required: false,
        defaultValue: 'ar',
        input: true,
      },
      newsletterOptIn: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: true,
      },
      // 'light' | 'dark' | 'system' — logged-out users keep this in
      // localStorage only (see web/src/lib/theme.tsx); once authenticated it
      // syncs here via Better Auth's own updateUser so the preference follows
      // the account across devices.
      themePreference: {
        type: 'string',
        required: false,
        defaultValue: 'system',
        input: true,
      },
    },
  },
});
