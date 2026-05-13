'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { cn, getInitials } from '@/lib/utils';
import {
  MessageSquare,
  TicketCheck,
  LayoutDashboard,
  LogOut,
  Users,
  Building2,
  Megaphone,
  ClipboardList,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

const userLinks = [
  { href: '/dashboard', label: 'Главная', icon: LayoutDashboard },
  { href: '/dashboard/chat', label: 'AI Поддержка', icon: MessageSquare },
  { href: '/dashboard/tickets', label: 'Мои заявки', icon: TicketCheck },
];

const adminLinks = [
  { href: '/admin', label: 'Обзор', icon: LayoutDashboard },
  { href: '/admin/tickets', label: 'Все заявки', icon: ClipboardList },
  { href: '/admin/users', label: 'Пользователи', icon: Users },
  { href: '/admin/organizations', label: 'Организации', icon: Building2 },
  { href: '/admin/announcements', label: 'Объявления', icon: Megaphone },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'OWNER';
  const [collapsed, setCollapsed] = useState(false);

  const links = isAdmin && pathname.startsWith('/admin') ? adminLinks : userLinks;
  const initials = session?.user?.name
    ? getInitials(
        session.user.name.split(' ')[1] || '',
        session.user.name.split(' ')[0] || ''
      )
    : '??';

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-white border-r border-gray-200 transition-all duration-300',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-gray-100">
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center">
          <Shield className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate">AI Portal</p>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider">Support</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto flex-shrink-0 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'bg-brand-50 text-brand-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
              title={collapsed ? link.label : undefined}
            >
              <link.icon className={cn('w-5 h-5 flex-shrink-0', active ? 'text-brand-600' : 'text-gray-400')} />
              {!collapsed && link.label}
            </Link>
          );
        })}

        {/* Admin/User toggle */}
        {isAdmin && (
          <div className="pt-4 mt-4 border-t border-gray-100">
            {!collapsed && (
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                {pathname.startsWith('/admin') ? 'Пользователь' : 'Администратор'}
              </p>
            )}
            <Link
              href={pathname.startsWith('/admin') ? '/dashboard' : '/admin'}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all"
              title={collapsed ? (pathname.startsWith('/admin') ? 'Дашборд' : 'Админ-панель') : undefined}
            >
              {pathname.startsWith('/admin') ? (
                <LayoutDashboard className="w-5 h-5 flex-shrink-0 text-gray-400" />
              ) : (
                <Shield className="w-5 h-5 flex-shrink-0 text-gray-400" />
              )}
              {!collapsed && (pathname.startsWith('/admin') ? 'Мой дашборд' : 'Админ-панель')}
            </Link>
          </div>
        )}
      </nav>

      {/* User */}
      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex-shrink-0 w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
            {initials}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{session?.user?.name}</p>
              <p className="text-xs text-gray-400 truncate">{session?.user?.email}</p>
            </div>
          )}
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex-shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Выйти"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
