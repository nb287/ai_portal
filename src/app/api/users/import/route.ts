import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sanitizeInput, extractDomain } from '@/lib/utils';

interface ImportRow {
  email?: string;
  firstName?: string;
  lastName?: string;
  patronymic?: string;
  phone?: string;
  password?: string;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const rows: ImportRow[] = body.users || [];
  const defaultPassword = body.defaultPassword || 'changeme123';

  if (!rows.length) {
    return NextResponse.json({ error: 'Нет данных для импорта' }, { status: 400 });
  }

  const results: { email: string; status: string; error?: string }[] = [];
  let created = 0;
  let skipped = 0;
  let errors = 0;

  for (const row of rows) {
    const email = (row.email || '').toLowerCase().trim();

    // Validate required: email is critical
    if (!email || !email.includes('@')) {
      results.push({ email: email || '(пусто)', status: 'error', error: 'Email обязателен и должен быть валидным' });
      errors++;
      continue;
    }

    const firstName = sanitizeInput(row.firstName || '');
    const lastName = sanitizeInput(row.lastName || '');

    // firstName + lastName are critical
    if (!firstName || !lastName) {
      results.push({ email, status: 'error', error: 'Имя и Фамилия обязательны' });
      errors++;
      continue;
    }

    // Check if exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      results.push({ email, status: 'skipped', error: 'Уже существует' });
      skipped++;
      continue;
    }

    // Find organization by email domain
    const domain = extractDomain(email);
    let organizationId: string | null = null;
    if (domain) {
      const org = await prisma.organization.findFirst({ where: { domain, isActive: true } });
      if (org) organizationId = org.id;
    }

    const passwordHash = await bcrypt.hash(row.password || defaultPassword, 12);

    try {
      await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          patronymic: sanitizeInput(row.patronymic || ''),
          phone: sanitizeInput(row.phone || ''),
          role: 'USER',
          organizationId,
        },
      });
      results.push({ email, status: 'created' });
      created++;
    } catch (e: any) {
      results.push({ email, status: 'error', error: e.message || 'Ошибка создания' });
      errors++;
    }
  }

  return NextResponse.json({
    summary: { total: rows.length, created, skipped, errors },
    results,
  });
}
