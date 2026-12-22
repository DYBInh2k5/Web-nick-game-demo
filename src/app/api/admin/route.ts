import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [accounts, orders, usersCount, giftCodes, tickets] = await Promise.all([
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
  ]);

  const totalRevenue = orders.reduce((sum, o) => sum + o.finalPrice, 0);

  return NextResponse.json({
    stats: {
      usersCount,
      totalOrders: orders.length,
      totalRevenue,
      pendingAccounts: accounts.filter((a) => a.status === 'PENDING').length,
    },
    accounts: accounts.map((a) => ({
      ...a,
      images: JSON.parse(a.images || '[]'),
    })),
    orders,
    giftCodes,
    tickets,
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

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
