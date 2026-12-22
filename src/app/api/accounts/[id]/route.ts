import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const account = await prisma.gameAccount.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        game: true,
        gameLabel: true,
        rankLevel: true,
        statsLeft: true,
        statsRight: true,
        description: true,
        price: true,
        images: true,
        status: true,
        createdAt: true,
        seller: {
          select: {
            id: true,
            name: true,
            createdAt: true,
            reviewsGot: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              select: {
                id: true,
                rating: true,
                comment: true,
                createdAt: true,
                buyer: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const reviews = account.seller.reviewsGot;
    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 5.0;

    return NextResponse.json({
      account: {
        ...account,
        images: JSON.parse(account.images || '[]') as string[],
        seller: {
          id: account.seller.id,
          name: account.seller.name,
          createdAt: account.seller.createdAt,
          avgRating,
          reviewCount: reviews.length,
          reviews,
        },
      },
    });
  } catch (error) {
    console.error('GET /api/accounts/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load account' }, { status: 500 });
  }
}
