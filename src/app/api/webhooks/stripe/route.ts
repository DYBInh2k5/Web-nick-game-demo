import { NextResponse } from 'next/server';
import { getStripeClient } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: 'Stripe webhook not configured' }, { status: 501 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  const rawBody = await req.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.metadata?.userId;
    const amount = Number(session.metadata?.amount || 0);

    if (userId && amount > 0) {
      const marker = `Stripe Session ${session.id}`;
      const existing = await prisma.transaction.findFirst({
        where: { userId, description: { contains: marker } },
      });

      if (!existing) {
        const bonusTokens = Math.floor(amount / 25);
        await prisma.$transaction([
          prisma.user.update({
            where: { id: userId },
            data: {
              balance: { increment: amount },
              spinTokens: { increment: bonusTokens },
            },
          }),
          prisma.transaction.create({
            data: {
              userId,
              type: 'TOPUP',
              amount,
              description: `Card Top-Up via ${marker}${bonusTokens > 0 ? ` (+${bonusTokens} spin token)` : ''}`,
              method: 'STRIPE',
            },
          }),
        ]);
      }
    }
  }

  return NextResponse.json({ received: true });
}
