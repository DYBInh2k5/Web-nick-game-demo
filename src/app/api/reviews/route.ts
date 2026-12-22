import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId, rating, comment } = await req.json();
    const numericRating = Number(rating);

    if (!orderId || Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5.' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { account: { select: { sellerId: true } } },
    });

    if (!order || order.buyerId !== user.id) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const existing = await prisma.review.findUnique({ where: { orderId } });
    if (existing) {
      return NextResponse.json({ error: 'You already reviewed this order.' }, { status: 409 });
    }

    const review = await prisma.review.create({
      data: {
        orderId,
        buyerId: user.id,
        sellerId: order.account.sellerId,
        rating: numericRating,
        comment: String(comment ?? '').trim() || 'Great seller, instant delivery!',
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error('Review error:', error);
    return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
  }
}
