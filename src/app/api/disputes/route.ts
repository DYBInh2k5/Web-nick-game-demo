import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId, reason } = await req.json();
    if (!orderId || !reason || String(reason).trim().length < 5) {
      return NextResponse.json(
        { error: 'Please describe the issue (at least 5 characters).' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.buyerId !== user.id) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const existing = await prisma.dispute.findUnique({ where: { orderId } });
    if (existing) {
      return NextResponse.json({ error: 'A dispute is already open for this order.' }, { status: 409 });
    }

    const dispute = await prisma.dispute.create({
      data: {
        orderId,
        buyerId: user.id,
        reason: String(reason).trim(),
      },
    });

    return NextResponse.json({ dispute }, { status: 201 });
  } catch (error) {
    console.error('Dispute error:', error);
    return NextResponse.json({ error: 'Failed to submit dispute.' }, { status: 500 });
  }
}
