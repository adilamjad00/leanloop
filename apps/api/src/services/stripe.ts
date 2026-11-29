import Stripe from "stripe";
import { createRepos } from "@leanloop/db";
import pino from "pino";

const logger = pino();

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY not configured");
  }
  stripeClient ??= new Stripe(secretKey, { apiVersion: "2024-04-10" });
  return stripeClient;
}

export async function createStripeCustomer(email: string, workspaceId: string) {
  try {
    const customer = await getStripe().customers.create({
      email,
      metadata: {
        workspaceId,
      },
    });

    logger.info({ workspaceId, customerId: customer.id }, "Created Stripe customer");
    return customer;
  } catch (error) {
    logger.error({ error, email, workspaceId }, "Failed to create Stripe customer");
    throw error;
  }
}

export async function createSubscription(
  customerId: string,
  priceId: string,
  workspaceId: string,
) {
  try {
    const subscription = await getStripe().subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      trial_period_days: 14,
      metadata: {
        workspaceId,
      },
    });

    logger.info(
      { workspaceId, subscriptionId: subscription.id, priceId },
      "Created Stripe subscription",
    );
    return subscription;
  } catch (error) {
    logger.error({ error, customerId, priceId, workspaceId }, "Failed to create subscription");
    throw error;
  }
}

export async function updateSubscription(
  subscriptionId: string,
  priceId: string,
  workspaceId: string,
) {
  try {
    const subscription = await getStripe().subscriptions.retrieve(subscriptionId);

    if (!subscription.items.data[0]) {
      throw new Error("No items in subscription");
    }

    const updated = await getStripe().subscriptions.update(subscriptionId, {
      items: [
        {
          id: subscription.items.data[0].id,
          price: priceId,
        },
      ],
      proration_behavior: "create_prorations",
    });

    logger.info({ workspaceId, subscriptionId, priceId }, "Updated Stripe subscription");
    return updated;
  } catch (error) {
    logger.error({ error, subscriptionId, priceId, workspaceId }, "Failed to update subscription");
    throw error;
  }
}

export async function cancelSubscription(
  subscriptionId: string,
  workspaceId: string,
  immediate = false,
) {
  try {
    const updated = await getStripe().subscriptions.update(
      subscriptionId,
      immediate
        ? { cancel_at_period_end: false }
        : { cancel_at_period_end: true },
    );

    logger.info(
      { workspaceId, subscriptionId, immediate },
      "Canceled Stripe subscription",
    );
    return updated;
  } catch (error) {
    logger.error({ error, subscriptionId, workspaceId }, "Failed to cancel subscription");
    throw error;
  }
}

export async function createPortalSession(customerId: string, returnUrl: string) {
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return session.url;
  } catch (error) {
    logger.error({ error, customerId }, "Failed to create portal session");
    throw error;
  }
}

export async function recordUsage(
  subscriptionId: string,
  meterId: string,
  quantity: number,
) {
  try {
    // Record usage for metered billing
    const subscription = await getStripe().subscriptions.retrieve(subscriptionId);

    if (!subscription.items.data[0]) {
      throw new Error("No items in subscription");
    }

    await getStripe().billing.meterEvents.create({
      event_name: "spans_ingested",
      payload: {
        stripe_customer_id: subscription.customer as string,
        value: String(quantity),
      },
    });

    logger.debug({ subscriptionId, meterId, quantity }, "Recorded usage");
  } catch (error) {
    logger.error({ error, subscriptionId, meterId, quantity }, "Failed to record usage");
    // Don't throw - usage recording should not block ingest
  }
}

export async function handleWebhook(event: Stripe.Event) {
  const repos = createRepos({ workspaceId: "system" });

  try {
    switch (event.type) {
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        logger.info({ subscriptionId: subscription.id }, "Subscription updated");
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        logger.info({ subscriptionId: subscription.id }, "Subscription deleted");
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        logger.info({ invoiceId: invoice.id, amount: invoice.amount_paid }, "Invoice paid");
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        logger.warn({ invoiceId: invoice.id, amount: invoice.amount_due }, "Invoice payment failed");
        break;
      }

      default:
        logger.debug({ eventType: event.type }, "Unhandled webhook event");
    }
  } catch (error) {
    logger.error({ error, eventType: event.type }, "Failed to handle webhook");
    throw error;
  }
}

export function verifyWebhookSignature(body: string, signature: string): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET not configured");
  }

  return getStripe().webhooks.constructEvent(body, signature, webhookSecret);
}
