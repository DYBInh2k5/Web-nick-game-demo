import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStripeClient } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 501 });
    }

    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Payment not completed yet' }, { status: 400 });
    }

    if (session.metadata?.userId !== user.id) {
      return NextResponse.json({ error: 'Session does not belong to current user' }, { status: 403 });
    }

    const amount = Number(session.metadata?.amount || 0);
    if (amount <= 0) {
      return NextResponse.json({ error: 'Invalid top-up amount' }, { status: 400 });
    }

    const marker = `Stripe Session ${session.id}`;
    const existing = await prisma.transaction.findFirst({
      where: { userId: user.id, description: { contains: marker } },
    });

    if (existing) {
      return NextResponse.json({ alreadyProcessed: true, amount });
    }

    const bonusTokens = Math.floor(amount / 25);
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          balance: { increment: amount },
          spinTokens: { increment: bonusTokens },
        },
        select: { balance: true, spinTokens: true },
      }),
      prisma.transaction.create({
        data: {
          userId: user.id,
          type: 'TOPUP',
          amount,
          description: `Card Top-Up via ${marker}${bonusTokens > 0 ? ` (+${bonusTokens} spin token)` : ''}`,
          method: 'STRIPE',
        },
      }),
    ]);

    return NextResponse.json({
      amount,
      bonusTokens,
      balance: updatedUser.balance,
      spinTokens: updatedUser.spinTokens,
    });
  } catch (error) {
    console.error('Stripe verify error:', error);
    return NextResponse.json({ error: 'Failed to verify Stripe session' }, { status: 500 });
  }
}
