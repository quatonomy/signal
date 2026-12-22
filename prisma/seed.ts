import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set to seed the database');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

try {
  await prisma.setupStatus.upsert({
    where: { id: 1 },
    update: { status: 'ready' },
    create: { id: 1, status: 'ready' },
  });
} finally {
  await prisma.$disconnect();
}
