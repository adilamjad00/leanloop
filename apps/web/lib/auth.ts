import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organizationPlugin } from "better-auth/plugins/organization";
import { getDb } from "@leanloop/db";
import * as schema from "@leanloop/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: false,
  },
  magicLink: {
    enabled: true,
    sendMagicLinkEmail: async ({ email, url }) => {
      // In dev, log to console; in prod, send via Resend
      if (process.env.NODE_ENV === "development") {
        console.log(`Magic link for ${email}: ${url}`);
      } else {
        // TODO: Send via Resend
        console.log(`[Resend] Magic link for ${email}`);
      }
    },
  },
  socialProviders: {
    github: {
      enabled: process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET ? true : false,
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
    },
    google: {
      enabled: process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? true : false,
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
  },
  plugins: [
    organizationPlugin({
      async sendInvitationEmail({ email, organizationName, invitationUrl }) {
        if (process.env.NODE_ENV === "development") {
          console.log(`Invitation for ${email} to ${organizationName}: ${invitationUrl}`);
        }
      },
    }),
  ],
  trustedOrigins: (process.env.TRUSTED_ORIGINS || "http://localhost:3000").split(","),
  appName: "LeanLoop",
  basePath: "/api/auth",
});

export type Session = typeof auth.$Inferred.Session;
