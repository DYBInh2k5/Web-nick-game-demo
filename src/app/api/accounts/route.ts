import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { GAME_LABEL_MAP } from '@/lib/constants';
import { encryptCredentials } from '@/lib/crypto';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const game = searchParams.get('game');
    const search = searchParams.get('search')?.trim();
    const sort = searchParams.get('sort') || 'newest';
    const scope = searchParams.get('scope');

    const user = await getCurrentUser();

    const where: Record<string, unknown> = {};

    if (scope === 'all' && user?.role === 'ADMIN') {
      // Admin sees all statuses
    } else if (scope === 'mine' && user) {
      where.sellerId = user.id;
    } else {
      where.status = 'AVAILABLE';
    }

    if (game && game !== 'all') {
      where.game = game;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { rankLevel: { contains: search } },
        { gameLabel: { contains: search } },
      ];
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    if (sort === 'price_desc') orderBy = { price: 'desc' };

    const accounts = await prisma.gameAccount.findMany({
      where,
      orderBy,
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
        sellerId: true,
        createdAt: true,
        seller: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const formatted = accounts.map((acc) => ({
      ...acc,
      images: JSON.parse(acc.images || '[]') as string[],
    }));

    return NextResponse.json({ accounts: formatted });
  } catch (error) {
    console.error('GET /api/accounts error:', error);
    return NextResponse.json({ error: 'Failed to load accounts.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Please login to sell an account.' }, { status: 401 });
    }

    const body = await req.json();
    const game = String(body.game ?? '').trim();
    const title = String(body.title ?? '').trim() || GAME_LABEL_MAP[game] || 'Gaming Account';
    const rankLevel = String(body.rankLevel ?? 'Verified Account').trim();
    const statsLeft = String(body.statsLeft ?? 'Verified').trim();
    const statsRight = String(body.statsRight ?? 'Full Access').trim();
    const description = String(body.description ?? '').trim();
    const price = Number(body.price);
    const images = Array.isArray(body.images) && body.images.length > 0
      ? body.images
      : ['https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/c90e9f32-2212-48b6-893d-24b8bbfba2e5.png'];

    const credUsername = String(body.credUsername ?? '').trim();
    const credPassword = String(body.credPassword ?? '').trim();
    const credEmail = String(body.credEmail ?? '').trim();
    const credNote = String(body.credNote ?? '').trim();

    if (!game || !description || Number.isNaN(price) || price <= 0) {
      return NextResponse.json(
        { error: 'Please select a game, provide account details, and enter a valid price.' },
        { status: 400 }
      );
    }

    if (!credUsername || !credPassword) {
      return NextResponse.json(
        { error: 'Account login username and password are required for instant buyer delivery.' },
        { status: 400 }
      );
    }

    const status = user.role === 'ADMIN' ? 'AVAILABLE' : 'PENDING';

    const account = await prisma.gameAccount.create({
      data: {
        title,
        game,
        gameLabel: GAME_LABEL_MAP[game] || 'Other',
        rankLevel,
        statsLeft,
        statsRight,
        description,
        price,
        images: JSON.stringify(images),
        credentials: encryptCredentials({
          username: credUsername,
          password: credPassword,
          email: credEmail,
          note: credNote,
        }),
        status,
        sellerId: user.id,
      },
    });

    return NextResponse.json(
      {
        account: {
          ...account,
          images: JSON.parse(account.images),
        },
        message:
          status === 'AVAILABLE'
            ? 'Account published to marketplace!'
            : 'Account submitted for admin approval!',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/accounts error:', error);
    return NextResponse.json({ error: 'Failed to submit account.' }, { status: 500 });
  }
}
