import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

function isPrivileged(role: string) {
  return role === 'ADMIN' || role === 'OWNER';
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isPrivileged(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
  if (body.role && ['USER', 'ADMIN'].includes(body.role) && session.user.role === 'OWNER') {
    data.role = body.role;
  }

  // Only OWNER can change passwords of admins
  if (body.newPassword) {
    const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!targetUser) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 });
    }
    if (targetUser.role === 'ADMIN' && session.user.role !== 'OWNER') {
      return NextResponse.json({ error: 'Только владелец может менять пароль администраторам' }, { status: 403 });
    }
    if (targetUser.role === 'OWNER' && session.user.id !== targetUser.id) {
      return NextResponse.json({ error: 'Нельзя менять пароль другому владельцу' }, { status: 403 });
    }
    data.passwordHash = await bcrypt.hash(body.newPassword, 12);
  }

  const user = await prisma.user.update({
    where: { id: params.id },
    data,
  });

  return NextResponse.json({ user: { id: user.id, isActive: user.isActive, role: user.role } });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !isPrivileged(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (params.id === session.user.id) {
    return NextResponse.json({ error: 'Нельзя удалить себя' }, { status: 400 });
  }

  const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
  if (!targetUser) {
    return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 });
  }

  // Only OWNER can delete admins
  if (targetUser.role === 'ADMIN' && session.user.role !== 'OWNER') {
    return NextResponse.json({ error: 'Только владелец может удалять администраторов' }, { status: 403 });
  }

  // Nobody can delete an OWNER
  if (targetUser.role === 'OWNER') {
    return NextResponse.json({ error: 'Нельзя удалить владельца' }, { status: 403 });
  }

  await prisma.user.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
