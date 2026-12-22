import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStripeClient } from '@/lib/stripe';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to top up.' }, { status: 401 });
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json(
        {
          configured: false,
          error: 'STRIPE_SECRET_KEY is not configured in .env yet.',
        },
        { status: 501 }
      );
    }

    const body = await req.json();
    const amount = Number(body.amount);
    if (Number.isNaN(amount) || amount < 5 || amount > 5000) {
      return NextResponse.json(
        { error: 'Top-up amount must be between $5 and $5,000.' },
        { status: 400 }
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email || undefined,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `GameHub Wallet Top-Up ($${amount.toFixed(2)})`,
              description: `Includes ${Math.floor(amount / 25)} bonus Lucky Spin token(s)`,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: user.id,
        amount: String(amount),
      },
      success_url: `${origin}/?topup=success&session_id={CHECKOUT_SESSION_ID}#topup`,
      cancel_url: `${origin}/?topup=cancelled#topup`,
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json({ error: 'Failed to create Stripe checkout session.' }, { status: 500 });
  }
}
