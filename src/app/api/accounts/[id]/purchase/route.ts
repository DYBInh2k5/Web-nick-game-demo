import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { decryptCredentials } from '@/lib/crypto';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to purchase.' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const voucherCode = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : null;

    const result = await prisma.$transaction(async (tx) => {
      const account = await tx.gameAccount.findUnique({
        where: { id },
      });

      if (!account || account.status !== 'AVAILABLE') {
        throw new Error('ACCOUNT_UNAVAILABLE');
      }

      if (account.sellerId === user.id) {
        throw new Error('CANNOT_BUY_OWN');
      }

      let discountPercent = 0;
      let usedVoucherId: string | null = null;

      if (voucherCode) {
        const voucher = await tx.voucher.findFirst({
          where: {
            code: voucherCode,
            userId: user.id,
            isUsed: false,
          },
        });
        if (!voucher) {
          throw new Error('INVALID_VOUCHER');
        }
        discountPercent = voucher.discountPercent;
        usedVoucherId = voucher.id;
      }

      const discountAmount = Number(((account.price * discountPercent) / 100).toFixed(2));
      const finalPrice = Number(Math.max(0, account.price - discountAmount).toFixed(2));

      const freshBuyer = await tx.user.findUnique({ where: { id: user.id } });
      if (!freshBuyer || freshBuyer.balance < finalPrice) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      // Deduct buyer balance
      const updatedBuyer = await tx.user.update({
        where: { id: user.id },
        data: { balance: { decrement: finalPrice } },
        select: { balance: true, spinTokens: true },
      });

      // Credit seller (95% payout)
      const sellerPayout = Number((finalPrice * 0.95).toFixed(2));
      await tx.user.update({
        where: { id: account.sellerId },
        data: { balance: { increment: sellerPayout } },
      });

      // Mark account SOLD
      await tx.gameAccount.update({
        where: { id: account.id },
        data: { status: 'SOLD' },
      });

      // Mark voucher used
      if (usedVoucherId) {
        await tx.voucher.update({
          where: { id: usedVoucherId },
          data: { isUsed: true },
        });
      }

      // Create Order
      const order = await tx.order.create({
        data: {
          buyerId: user.id,
          accountId: account.id,
          originalPrice: account.price,
          discountAmount,
          finalPrice,
          voucherCode,
        },
      });

      // Record transactions
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: 'PURCHASE',
          amount: -finalPrice,
          description: `Purchased ${account.title} (${account.rankLevel})`,
          method: 'WALLET',
        },
      });

      await tx.transaction.create({
        data: {
          userId: account.sellerId,
          type: 'SALE_PAYOUT',
          amount: sellerPayout,
          description: `Sold ${account.title} (after 5% platform fee)`,
          method: 'WALLET',
        },
      });

      return {
        order,
        credentials: decryptCredentials(account.credentials),
        newBalance: updatedBuyer.balance,
      };
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'ACCOUNT_UNAVAILABLE') {
      return NextResponse.json({ error: 'This account is no longer available.' }, { status: 409 });
    }
    if (message === 'CANNOT_BUY_OWN') {
      return NextResponse.json({ error: 'You cannot purchase your own listing.' }, { status: 400 });
    }
    if (message === 'INVALID_VOUCHER') {
      return NextResponse.json({ error: 'Voucher is invalid or already used.' }, { status: 400 });
    }
    if (message === 'INSUFFICIENT_BALANCE') {
      return NextResponse.json(
        { error: 'Insufficient wallet balance. Please top up first!' },
        { status: 402 }
      );
    }
    console.error('Purchase error:', error);
    return NextResponse.json({ error: 'Purchase failed.' }, { status: 500 });
  }
}
