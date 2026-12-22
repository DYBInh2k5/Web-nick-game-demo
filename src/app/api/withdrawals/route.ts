import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const method = String(body.method ?? 'BANK').toUpperCase();
    const destination = String(body.destination ?? '').trim();

    if (Number.isNaN(amount) || amount < 10) {
      return NextResponse.json({ error: 'Minimum withdrawal is $10.00.' }, { status: 400 });
    }
    if (!['BANK', 'MOMO', 'PAYPAL'].includes(method) || !destination) {
      return NextResponse.json(
        { error: 'Please provide a valid payout method and destination.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const fresh = await tx.user.findUnique({ where: { id: user.id } });
      if (!fresh || fresh.balance < amount) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { balance: { decrement: amount } },
        select: { balance: true },
      });

      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: user.id,
          amount,
          method,
          destination,
        },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: 'WITHDRAWAL',
          amount: -amount,
          description: `Withdrawal request via ${method} (${destination})`,
          method,
          status: 'PENDING',
        },
      });

      return { withdrawal, balance: updatedUser.balance };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json({ error: 'Insufficient balance for withdrawal.' }, { status: 400 });
    }
    console.error('Withdrawal error:', error);
    return NextResponse.json({ error: 'Withdrawal request failed.' }, { status: 500 });
  }
}
