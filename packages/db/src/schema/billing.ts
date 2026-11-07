import { pgTable, text, timestamp, numeric, jsonb, uuid, integer } from "drizzle-orm/pg-core";
import { workspaces } from "./auth";

export const billingPlans = pgTable("billing_plan", {
  id: text("id").primaryKey(), // stripe_price_id
  name: text("name").notNull(), // "Starter", "Professional", "Enterprise"
  description: text("description"),
  priceUsd: numeric("price_usd", { precision: 10, scale: 2 }).notNull(),
  billingPeriod: text("billing_period").notNull(), // "monthly", "annual"
  spansIncluded: integer("spans_included").notNull(), // monthly included spans
  costPerExtraSpan: numeric("cost_per_extra_span", { precision: 10, scale: 6 }),
  maxTeamMembers: integer("max_team_members"),
  features: jsonb("features").notNull(), // array of feature flags
  stripePriceId: text("stripe_price_id").notNull().unique(),
  stripeMeteringId: text("stripe_metering_id"), // for usage-based billing
  active: text("active").notNull().default("true"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const billingSubscriptions = pgTable("billing_subscription", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  planId: text("plan_id")
    .notNull()
    .references(() => billingPlans.id),
  status: text("status").notNull(), // "active", "past_due", "canceled", "trialing"
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: text("cancel_at_period_end").default("false"),
  trialEndsAt: timestamp("trial_ends_at"),
  spansUsedThisMonth: integer("spans_used_this_month").default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const billingUsage = pgTable("billing_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  month: text("month").notNull(), // "2026-11"
  spansIngested: integer("spans_ingested").notNull().default(0),
  costUsd: numeric("cost_usd", { precision: 14, scale: 6 }).notNull().default("0"),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const billingInvoices = pgTable("billing_invoice", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  stripeInvoiceId: text("stripe_invoice_id").notNull().unique(),
  amountUsd: numeric("amount_usd", { precision: 14, scale: 2 }).notNull(),
  status: text("status").notNull(), // "draft", "open", "paid", "void", "uncollectible"
  paidAt: timestamp("paid_at"),
  dueDateAt: timestamp("due_date_at"),
  pdfUrl: text("pdf_url"),
  metadata: jsonb("metadata"), // itemization, spans used, etc.
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
