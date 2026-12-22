import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('gamer123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@gamehub.com' },
    update: {},
    create: {
      name: 'GameHub Admin',
      email: 'admin@gamehub.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      balance: 1000,
      spinTokens: 10,
    },
  });

  const gamer = await prisma.user.upsert({
    where: { email: 'gamer@gamehub.com' },
    update: {},
    create: {
      name: 'ProGamer2026',
      email: 'gamer@gamehub.com',
      phone: '+84901234567',
      passwordHash: userHash,
      role: 'USER',
      balance: 350,
      spinTokens: 3,
    },
  });

  const existingAccounts = await prisma.gameAccount.count();
  if (existingAccounts === 0) {
    await prisma.gameAccount.createMany({
      data: [
        {
          title: 'League of Legends',
          game: 'lol',
          gameLabel: 'League of Legends',
          rankLevel: 'Level 50 | Diamond Rank',
          statsLeft: '30+ Skins',
          statsRight: 'Champs: 80',
          description:
            'Verified NA/VN League of Legends account with Diamond border, 30+ legacy & mythic skins, 80+ champions unlocked, clean honor level, and full email recovery.',
          price: 149.99,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/c90e9f32-2212-48b6-893d-24b8bbfba2e5.png',
          ]),
          credentials: JSON.stringify({
            username: 'diamond_lol_pro99',
            password: 'Lol#Secure2026!',
            email: 'lol.recovery99@gamehub-mail.test',
            note: 'Change password and bind 2FA immediately after login.',
          }),
          status: 'AVAILABLE',
          sellerId: admin.id,
        },
        {
          title: 'Valorant',
          game: 'valorant',
          gameLabel: 'Valorant',
          rankLevel: 'Level 45 | Radiant Rank',
          statsLeft: 'Premium Skins',
          statsRight: 'Agents: All',
          description:
            'Radiant peak Valorant account with Reaver Vandal, Oni Phantom, Champions Butterfly Knife, all agents unlocked, and full Riot email access.',
          price: 199.99,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/6ac2732e-4421-4085-b8d9-d6888ffadc50.png',
          ]),
          credentials: JSON.stringify({
            username: 'radiant_val_ace',
            password: 'Val#Radiant2026!',
            email: 'val.ace@gamehub-mail.test',
            note: 'Riot ID change available immediately.',
          }),
          status: 'AVAILABLE',
          sellerId: admin.id,
        },
        {
          title: 'Genshin Impact',
          game: 'genshin',
          gameLabel: 'Genshin Impact',
          rankLevel: 'AR 55 | 10x 5★',
          statsLeft: 'Characters: 30',
          statsRight: 'Weapons: 5★',
          description:
            'AR 55 Asia/Global Genshin Impact account featuring Raiden Shogun C2, Furina, Nahida, Hu Tao + Staff of Homa, well-built Spiral Abyss teams.',
          price: 249.99,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/bfb058b4-9f16-4147-8558-4cc5363cc2a6.png',
          ]),
          credentials: JSON.stringify({
            username: 'traveler_ar55_vip',
            password: 'Genshin#5Star2026!',
            email: 'genshin.ar55@gamehub-mail.test',
            note: 'Hoyoverse account with unbound phone.',
          }),
          status: 'AVAILABLE',
          sellerId: admin.id,
        },
        {
          title: 'Fortnite',
          game: 'fortnite',
          gameLabel: 'Fortnite',
          rankLevel: 'Season 1 Veteran',
          statsLeft: 'Skins: 150+',
          statsRight: 'BP: All',
          description:
            'OG Season 1 Fortnite account with Black Knight, Travis Scott, 150+ skins, 1,800 V-Bucks remaining, full Epic Games email access.',
          price: 179.99,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/8349e2ec-6c34-4f80-acb0-e83509ad3f16.png',
          ]),
          credentials: JSON.stringify({
            username: 'og_fortnite_s1',
            password: 'Fn#Victory2026!',
            email: 'fn.veteran@gamehub-mail.test',
            note: 'Linkable to PC, PlayStation, and Xbox.',
          }),
          status: 'AVAILABLE',
          sellerId: admin.id,
        },
        {
          title: 'League of Legends - Challenger Smurf',
          game: 'lol',
          gameLabel: 'League of Legends',
          rankLevel: 'Level 32 | Master MMR',
          statsLeft: '12 Skins',
          statsRight: 'Champs: 45',
          description:
            'High MMR ranked-ready smurf account with 72% winrate, 35,000 Blue Essence, and zero chat restrictions.',
          price: 89.99,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/c90e9f32-2212-48b6-893d-24b8bbfba2e5.png',
          ]),
          credentials: JSON.stringify({
            username: 'master_smurf_01',
            password: 'Smurf#Master2026!',
            email: 'smurf01@gamehub-mail.test',
            note: 'Fresh recovery email included.',
          }),
          status: 'AVAILABLE',
          sellerId: gamer.id,
        },
        {
          title: 'Valorant - Immortal Collector',
          game: 'valorant',
          gameLabel: 'Valorant',
          rankLevel: 'Level 78 | Immortal 2',
          statsLeft: '45 Skins',
          statsRight: 'VP: 1,200',
          description:
            'Immortal 2 account submitted by community seller, awaiting admin verification.',
          price: 165.0,
          images: JSON.stringify([
            'https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/6ac2732e-4421-4085-b8d9-d6888ffadc50.png',
          ]),
          credentials: JSON.stringify({
            username: 'immortal_seller_99',
            password: 'Immortal#Pass2026!',
            email: 'immortal99@gamehub-mail.test',
            note: 'Original owner email.',
          }),
          status: 'PENDING',
          sellerId: gamer.id,
        },
      ],
    });
  }

  await prisma.giftCode.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      amount: 10,
      spinTokens: 2,
      maxUses: 100,
    },
  });

  await prisma.giftCode.upsert({
    where: { code: 'GAMEHUB50' },
    update: {},
    create: {
      code: 'GAMEHUB50',
      amount: 50,
      spinTokens: 5,
      maxUses: 50,
    },
  });

  console.log('Seeded GameHub database successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
