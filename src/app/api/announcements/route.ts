import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sanitizeInput } from '@/lib/utils';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const isAdmin = session.user.role === 'ADMIN' || session.user.role === 'OWNER';

  const announcements = await prisma.announcement.findMany({
    where: isAdmin ? {} : { isActive: true },
    orderBy: { createdAt: 'desc' },
    include: { organization: { select: { name: true } } },
  });

  return NextResponse.json({ announcements });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !['ADMIN', 'OWNER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const title = sanitizeInput(body.title || '');
  const content = sanitizeInput(body.content || '');
  const organizationId = body.organizationId || null;

  if (!title || !content) {
    return NextResponse.json({ error: 'Заполните заголовок и текст' }, { status: 400 });
  }

  const announcement = await prisma.announcement.create({
    data: { title, content, organizationId, authorId: session.user.id },
  });

  return NextResponse.json({ announcement }, { status: 201 });
}
