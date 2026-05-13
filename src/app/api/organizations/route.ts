import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sanitizeInput } from '@/lib/utils';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { users: true } } },
  });

  return NextResponse.json({ organizations });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const name = sanitizeInput(body.name || '');
  const domain = (body.domain || '').toLowerCase().trim();

  if (!name || !domain) {
    return NextResponse.json({ error: 'Заполните название и домен' }, { status: 400 });
  }

  const existing = await prisma.organization.findFirst({ where: { domain } });
  if (existing) {
    return NextResponse.json({ error: 'Организация с таким доменом уже существует' }, { status: 409 });
  }

  const org = await prisma.organization.create({ data: { name, domain } });
  return NextResponse.json({ organization: org }, { status: 201 });
}
