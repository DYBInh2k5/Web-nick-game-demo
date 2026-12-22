import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [accounts, orders, usersCount, giftCodes, tickets, withdrawals, disputes] = await Promise.all([
    prisma.gameAccount.findMany({
      orderBy: { createdAt: 'desc' },
      include: { seller: { select: { name: true, email: true } } },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        buyer: { select: { name: true, email: true } },
        account: { select: { title: true, gameLabel: true } },
      },
    }),
    prisma.user.count(),
    prisma.giftCode.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.withdrawal.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.dispute.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        buyer: { select: { name: true, email: true } },
        order: {
          include: { account: { select: { title: true, sellerId: true } } },
        },
      },
    }),
  ]);

  const totalRevenue = orders.reduce((sum, o) => sum + o.finalPrice, 0);

  return NextResponse.json({
    stats: {
      usersCount,
      totalOrders: orders.length,
      totalRevenue,
      pendingAccounts: accounts.filter((a) => a.status === 'PENDING').length,
      pendingWithdrawals: withdrawals.filter((w) => w.status === 'PENDING').length,
      openDisputes: disputes.filter((d) => d.status === 'OPEN').length,
    },
    accounts: accounts.map((a) => ({
      ...a,
      images: JSON.parse(a.images || '[]'),
    })),
    orders,
    giftCodes,
    tickets,
    withdrawals,
    disputes,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'review_account') {
    const { accountId, status } = body;
    if (!['AVAILABLE', 'REJECTED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    const updated = await prisma.gameAccount.update({
      where: { id: accountId },
      data: { status },
    });
    return NextResponse.json({ account: updated });
  }

  if (body.action === 'create_giftcode') {
    const code = String(body.code ?? '').trim().toUpperCase();
    const amount = Number(body.amount);
    const spinTokens = Number(body.spinTokens || 0);
    const maxUses = Number(body.maxUses || 50);

    if (!code || Number.isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'Invalid gift code parameters.' }, { status: 400 });
    }

    const created = await prisma.giftCode.create({
      data: { code, amount, spinTokens, maxUses },
    });
    return NextResponse.json({ giftCode: created }, { status: 201 });
  }

  if (body.action === 'resolve_ticket') {
    const updated = await prisma.supportTicket.update({
      where: { id: body.ticketId },
      data: { status: 'RESOLVED' },
    });
    return NextResponse.json({ ticket: updated });
  }

  if (body.action === 'review_withdrawal') {
    const { withdrawalId, status } = body;
    if (!['PAID', 'REJECTED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid withdrawal status' }, { status: 400 });
    }

    const withdrawal = await prisma.withdrawal.findUnique({ where: { id: withdrawalId } });
    if (!withdrawal || withdrawal.status !== 'PENDING') {
      return NextResponse.json({ error: 'Withdrawal not found or already processed' }, { status: 400 });
    }

    if (status === 'REJECTED') {
      await prisma.$transaction([
        prisma.withdrawal.update({ where: { id: withdrawalId }, data: { status: 'REJECTED' } }),
        prisma.user.update({
          where: { id: withdrawal.userId },
          data: { balance: { increment: withdrawal.amount } },
        }),
        prisma.transaction.create({
          data: {
            userId: withdrawal.userId,
            type: 'REFUND',
            amount: withdrawal.amount,
            description: `Withdrawal rejected & refunded (${withdrawal.method})`,
            method: withdrawal.method,
          },
        }),
      ]);
    } else {
      await prisma.withdrawal.update({ where: { id: withdrawalId }, data: { status: 'PAID' } });
    }

    return NextResponse.json({ ok: true });
  }

  if (body.action === 'resolve_dispute') {
    const { disputeId, decision, resolution } = body;
    if (!['REFUNDED', 'DISMISSED'].includes(decision)) {
      return NextResponse.json({ error: 'Invalid dispute decision' }, { status: 400 });
    }

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { order: { include: { account: true } } },
    });

    if (!dispute || dispute.status !== 'OPEN') {
      return NextResponse.json({ error: 'Dispute not found or already resolved' }, { status: 400 });
    }

    if (decision === 'REFUNDED') {
      await prisma.$transaction([
        prisma.dispute.update({
          where: { id: disputeId },
          data: { status: 'REFUNDED', resolution: resolution || 'Refunded to buyer wallet.' },
        }),
        prisma.user.update({
          where: { id: dispute.buyerId },
          data: { balance: { increment: dispute.order.finalPrice } },
        }),
        prisma.transaction.create({
          data: {
            userId: dispute.buyerId,
            type: 'REFUND',
            amount: dispute.order.finalPrice,
            description: `Dispute refund for ${dispute.order.account.title}`,
            method: 'ESCROW',
          },
        }),
      ]);
    } else {
      await prisma.dispute.update({
        where: { id: disputeId },
        data: { status: 'DISMISSED', resolution: resolution || 'Dispute dismissed after review.' },
      });
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
