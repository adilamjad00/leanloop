ALTER TABLE "workspace" RENAME COLUMN "stripe_customer_id" TO "polar_customer_id";
--> statement-breakpoint
ALTER TABLE "billing_plan" RENAME COLUMN "stripe_price_id" TO "polar_product_id";
--> statement-breakpoint
ALTER TABLE "billing_plan" RENAME COLUMN "stripe_metering_id" TO "polar_meter_id";
--> statement-breakpoint
ALTER TABLE "billing_plan" RENAME CONSTRAINT "billing_plan_stripe_price_id_unique" TO "billing_plan_polar_product_id_unique";
--> statement-breakpoint
ALTER TABLE "billing_subscription" RENAME COLUMN "stripe_customer_id" TO "polar_customer_id";
--> statement-breakpoint
ALTER TABLE "billing_subscription" RENAME COLUMN "stripe_subscription_id" TO "polar_subscription_id";
--> statement-breakpoint
ALTER TABLE "billing_subscription" RENAME CONSTRAINT "billing_subscription_stripe_customer_id_unique" TO "billing_subscription_polar_customer_id_unique";
--> statement-breakpoint
ALTER TABLE "billing_subscription" RENAME CONSTRAINT "billing_subscription_stripe_subscription_id_unique" TO "billing_subscription_polar_subscription_id_unique";
--> statement-breakpoint
ALTER TABLE "billing_invoice" RENAME COLUMN "stripe_invoice_id" TO "polar_order_id";
--> statement-breakpoint
ALTER TABLE "billing_invoice" RENAME CONSTRAINT "billing_invoice_stripe_invoice_id_unique" TO "billing_invoice_polar_order_id_unique";
