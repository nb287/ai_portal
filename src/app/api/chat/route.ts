import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sendChatMessage } from '@/lib/chadgpt';
import { checkRateLimit } from '@/lib/rate-limit';
import { sanitizeInput } from '@/lib/utils';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const { allowed } = checkRateLimit(`chat:${session.user.id}:${ip}`, 20, 60000);
  if (!allowed) {
    return NextResponse.json({ error: 'Слишком много запросов' }, { status: 429 });
  }

  const body = await req.json();
  const message = sanitizeInput(body.message || '');
  if (!message || message.length > 4000) {
    return NextResponse.json({ error: 'Неверное сообщение' }, { status: 400 });
  }

  let chatSession;
  if (body.sessionId) {
    chatSession = await prisma.chatSession.findFirst({
      where: { id: body.sessionId, userId: session.user.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  }

  if (!chatSession) {
    chatSession = await prisma.chatSession.create({
      data: { userId: session.user.id },
    });
    (chatSession as any).messages = [];
  }

  await prisma.chatMessage.create({
    data: { sessionId: chatSession.id, role: 'user', content: message },
  });

  const history = (chatSession.messages || []).map((m: { role: string; content: string }) => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const aiResult = await sendChatMessage(message, history);

  const responseText = aiResult.response || 'Ошибка AI';

  const aiMsg = await prisma.chatMessage.create({
    data: { sessionId: chatSession.id, role: 'assistant', content: responseText },
  });

  return NextResponse.json({
    response: responseText,
    sessionId: chatSession.id,
    messageId: aiMsg.id,
    success: aiResult.success,
  });
}
