import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to top up.' }, { status: 401 });
    }

    const body = await req.json();
    const method = String(body.method ?? '').toLowerCase(); // card | wallet | giftcard

    if (method === 'giftcard') {
      const code = String(body.code ?? '').trim().toUpperCase();
      if (!code) {
        return NextResponse.json({ error: 'Please enter a gift card code.' }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const gift = await tx.giftCode.findUnique({ where: { code } });
        if (!gift || !gift.isActive || gift.usedCount >= gift.maxUses) {
          throw new Error('INVALID_GIFT_CODE');
        }

        await tx.giftCode.update({
          where: { id: gift.id },
          data: { usedCount: { increment: 1 } },
        });

        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: {
            balance: { increment: gift.amount },
            spinTokens: { increment: gift.spinTokens },
          },
          select: { balance: true, spinTokens: true },
        });

        await tx.transaction.create({
          data: {
            userId: user.id,
            type: 'GIFT_CARD',
            amount: gift.amount,
            description: `Redeemed gift code ${gift.code} (+${gift.spinTokens} spin tokens)`,
            method: 'GIFT_CARD',
          },
        });

        return {
          amount: gift.amount,
          bonusTokens: gift.spinTokens,
          balance: updatedUser.balance,
          spinTokens: updatedUser.spinTokens,
        };
      });

      return NextResponse.json(result);
    }

    if (method === 'card' || method === 'wallet') {
      const amount = Number(body.amount);
      if (Number.isNaN(amount) || amount < 5 || amount > 5000) {
        return NextResponse.json(
          { error: 'Top-up amount must be between $5 and $5,000.' },
          { status: 400 }
        );
      }

      const bonusTokens = Math.floor(amount / 25);

      const updatedUser = await prisma.$transaction(async (tx) => {
        const u = await tx.user.update({
          where: { id: user.id },
          data: {
            balance: { increment: amount },
            spinTokens: { increment: bonusTokens },
          },
          select: { balance: true, spinTokens: true },
        });

        await tx.transaction.create({
          data: {
            userId: user.id,
            type: 'TOPUP',
            amount,
            description: `Top up via ${method === 'card' ? 'Credit/Debit Card' : 'E-Wallet / Bank QR'}${bonusTokens > 0 ? ` (+${bonusTokens} spin token)` : ''}`,
            method: method.toUpperCase(),
          },
        });

        return u;
      });

      return NextResponse.json({
        amount,
        bonusTokens,
        balance: updatedUser.balance,
        spinTokens: updatedUser.spinTokens,
      });
    }

    return NextResponse.json({ error: 'Invalid top-up method.' }, { status: 400 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '';
    if (msg === 'INVALID_GIFT_CODE') {
      return NextResponse.json(
        { error: 'Gift card code is invalid, expired, or fully redeemed.' },
        { status: 400 }
      );
    }
    console.error('Top-up error:', error);
    return NextResponse.json({ error: 'Top-up failed.' }, { status: 500 });
  }
}
