import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { decryptCredentials } from '@/lib/crypto';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [orders, transactions, vouchers, listings, withdrawals] = await Promise.all([
      prisma.order.findMany({
        where: { buyerId: user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          dispute: true,
          review: true,
          account: {
            select: {
              id: true,
              title: true,
              game: true,
              gameLabel: true,
              rankLevel: true,
              images: true,
              credentials: true,
            },
          },
        },
      }),
      prisma.transaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.voucher.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.gameAccount.findMany({
        where: { sellerId: user.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          gameLabel: true,
          rankLevel: true,
          price: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.withdrawal.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const formattedOrders = orders.map((o) => ({
      ...o,
      account: {
        ...o.account,
        images: JSON.parse(o.account.images || '[]') as string[],
        credentials: decryptCredentials(o.account.credentials),
      },
    }));

    return NextResponse.json({
      orders: formattedOrders,
      transactions,
      vouchers,
      listings,
      withdrawals,
    });
  } catch (error) {
    console.error('GET /api/history error:', error);
    return NextResponse.json({ error: 'Failed to load history.' }, { status: 500 });
  }
}
