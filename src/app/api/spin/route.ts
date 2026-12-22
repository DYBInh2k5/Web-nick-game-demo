import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { SPIN_SEGMENTS } from '@/lib/constants';

function pickWeightedSegment() {
  const totalWeight = SPIN_SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  let random = Math.random() * totalWeight;
  for (const segment of SPIN_SEGMENTS) {
    if (random < segment.weight) return segment;
    random -= segment.weight;
  }
  return SPIN_SEGMENTS[0];
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to spin the wheel!' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const buyWithBalance = Boolean(body.buyWithBalance);
    const segment = pickWeightedSegment();

    const result = await prisma.$transaction(async (tx) => {
      const freshUser = await tx.user.findUnique({ where: { id: user.id } });
      if (!freshUser) throw new Error('USER_NOT_FOUND');

      if (freshUser.spinTokens > 0) {
        await tx.user.update({
          where: { id: user.id },
          data: { spinTokens: { decrement: 1 } },
        });
      } else if (buyWithBalance && freshUser.balance >= 5) {
        await tx.user.update({
          where: { id: user.id },
          data: { balance: { decrement: 5 } },
        });
        await tx.transaction.create({
          data: {
            userId: user.id,
            type: 'SPIN_COST',
            amount: -5,
            description: 'Purchased 1 Lucky Spin attempt',
            method: 'WALLET',
          },
        });
      } else {
        throw new Error('NO_TOKENS');
      }

      let voucherCode: string | null = null;

      if (segment.type === 'CASH') {
        await tx.user.update({
          where: { id: user.id },
          data: { balance: { increment: segment.value } },
        });
        await tx.transaction.create({
          data: {
            userId: user.id,
            type: 'SPIN_REWARD',
            amount: segment.value,
            description: `Lucky Spin prize: ${segment.label}`,
            method: 'LUCKY_SPIN',
          },
        });
      } else if (segment.type === 'VOUCHER') {
        voucherCode = `GH${segment.value}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        await tx.voucher.create({
          data: {
            userId: user.id,
            code: voucherCode,
            discountPercent: segment.value,
          },
        });
      }

      const updated = await tx.user.findUnique({
        where: { id: user.id },
        select: { balance: true, spinTokens: true },
      });

      return {
        segment,
        voucherCode,
        balance: updated?.balance ?? 0,
        spinTokens: updated?.spinTokens ?? 0,
      };
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '';
    if (msg === 'NO_TOKENS') {
      return NextResponse.json(
        { error: 'No spin tokens left. Top up $25+ for bonus tokens or spin for $5.' },
        { status: 400 }
      );
    }
    console.error('Spin error:', error);
    return NextResponse.json({ error: 'Spin failed.' }, { status: 500 });
  }
}
