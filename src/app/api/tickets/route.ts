import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { buildSummaryFromChat } from '@/lib/chadgpt';
import { createFreshdeskTicket } from '@/lib/freshdesk';
import { sanitizeInput } from '@/lib/utils';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const isPrivileged = session.user.role === 'ADMIN' || session.user.role === 'OWNER';
  const all = req.nextUrl.searchParams.get('all') === 'true' && isPrivileged;

  const tickets = await prisma.ticket.findMany({
    where: all ? {} : { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      organization: { select: { name: true } },
    },
  });

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const subject = sanitizeInput(body.subject || 'Обращение через AI-портал');
  const priority = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(body.priority) ? body.priority : 'MEDIUM';

  let description = '';
  if (body.sessionId) {
    const chatSession = await prisma.chatSession.findFirst({
      where: { id: body.sessionId, userId: session.user.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (chatSession) {
      const summary = buildSummaryFromChat(
        chatSession.messages.map((m: { role: string; content: string }) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }))
      );
      description = summary.description;
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, firstName: true, lastName: true, organizationId: true },
  });

  const ticket = await prisma.ticket.create({
    data: {
      subject,
      description,
      priority,
      status: 'OPEN',
      userId: session.user.id,
      organizationId: user?.organizationId || null,
      chatSessionId: body.sessionId || null,
    },
  });

  try {
    const fdResult = await createFreshdeskTicket({
      subject,
      description: description || subject,
      email: user?.email || session.user.email || '',
      priority,
    });
    if (fdResult?.success && fdResult.ticketId) {
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: { freshdeskId: fdResult.ticketId },
      });
    }
  } catch {
    // Freshdesk may not be configured - ticket still saved locally
  }

  return NextResponse.json({ ticket });
}
