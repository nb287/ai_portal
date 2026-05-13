import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sanitizeInput, extractDomain } from '@/lib/utils';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, email: true, firstName: true, lastName: true,
      patronymic: true, phone: true, role: true, isActive: true,
      createdAt: true, organization: { select: { name: true } },
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const email = (body.email || '').toLowerCase().trim();
  const password = body.password || '';
  const firstName = sanitizeInput(body.firstName || '');
  const lastName = sanitizeInput(body.lastName || '');
  const patronymic = sanitizeInput(body.patronymic || '');
  const phone = sanitizeInput(body.phone || '');
  const role = body.role === 'ADMIN' ? 'ADMIN' : 'USER';

  if (!email || !password || !firstName || !lastName) {
    return NextResponse.json({ error: 'Заполните обязательные поля' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'Пользователь с таким email уже существует' }, { status: 409 });
  }

  const domain = extractDomain(email);
  let organizationId: string | null = null;
  if (domain) {
    const org = await prisma.organization.findFirst({ where: { domain, isActive: true } });
    if (org) organizationId = org.id;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email, passwordHash: hashedPassword,
      firstName, lastName, patronymic, phone,
      role, organizationId,
    },
  });

  return NextResponse.json({ user: { id: user.id, email: user.email } }, { status: 201 });
}
