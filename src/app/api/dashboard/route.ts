import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  const orgId = session.user.organizationId;

  const [openTickets, resolvedTickets, chatSessions, announcements, recentTickets] =
    await Promise.all([
      prisma.ticket.count({ where: { userId, status: 'OPEN' } }),
      prisma.ticket.count({ where: { userId, status: { in: ['RESOLVED', 'CLOSED'] } } }),
      prisma.chatSession.count({ where: { userId } }),
      prisma.announcement.findMany({
        where: {
          isActive: true,
          OR: [{ organizationId: null }, ...(orgId ? [{ organizationId: orgId }] : [])],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, title: true, content: true, createdAt: true },
      }),
      prisma.ticket.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, subject: true, status: true, createdAt: true },
      }),
    ]);

  return NextResponse.json({
    stats: { openTickets, resolvedTickets, chatSessions },
    announcements,
    recentTickets,
  });
}
