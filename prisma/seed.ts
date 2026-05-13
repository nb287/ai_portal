import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create default organization
  const org = await prisma.organization.upsert({
    where: { id: 'org-default' },
    update: {},
    create: {
      id: 'org-default',
      name: 'Моя организация',
      domain: 'company.ru',
      isActive: true,
    },
  });
  console.log(`Organization: ${org.name} (@${org.domain})`);

  // Create owner (super-admin)
  const ownerPassword = await hash('owner123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'owner@company.ru' },
    update: {},
    create: {
      email: 'owner@company.ru',
      passwordHash: ownerPassword,
      firstName: 'Владелец',
      lastName: 'Системы',
      role: 'OWNER',
      organizationId: org.id,
    },
  });
  console.log(`Owner user: ${admin.email}`);

  // Create test user
  const userPassword = await hash('user123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'user@company.ru' },
    update: {},
    create: {
      email: 'user@company.ru',
      passwordHash: userPassword,
      firstName: 'Иван',
      lastName: 'Петров',
      patronymic: 'Сергеевич',
      role: 'USER',
      organizationId: org.id,
    },
  });
  console.log(`Test user: ${user.email}`);

  // Create sample announcement
  await prisma.announcement.upsert({
    where: { id: 'ann-welcome' },
    update: {},
    create: {
      id: 'ann-welcome',
      title: 'Добро пожаловать в AI-портал поддержки!',
      content: 'Теперь вы можете задать вопрос AI-помощнику и создать заявку прямо из чата. Попробуйте!',
      isActive: true,
      authorId: admin.id,
      organizationId: null,
    },
  });

  console.log('Seed complete!');
  console.log('---');
  console.log('Логин владельца:     owner@company.ru / owner123');
  console.log('Логин пользователя:  user@company.ru / user123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
