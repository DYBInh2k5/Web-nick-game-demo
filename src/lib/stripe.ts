import Stripe from 'stripe';

export function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.startsWith('sk_test_your_')) return null;
  return new Stripe(key);
}
