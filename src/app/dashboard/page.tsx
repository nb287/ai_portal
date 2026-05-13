'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  MessageSquare,
  TicketCheck,
  Clock,
  ArrowRight,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';

interface DashboardData {
  stats: { openTickets: number; resolvedTickets: number; chatSessions: number };
  announcements: { id: string; title: string; content: string; createdAt: string }[];
  recentTickets: { id: string; subject: string; status: string; createdAt: string }[];
}

const statusLabels: Record<string, { label: string; class: string }> = {
  OPEN: { label: 'Открыта', class: 'badge-blue' },
  IN_PROGRESS: { label: 'В работе', class: 'badge-yellow' },
  RESOLVED: { label: 'Решена', class: 'badge-green' },
  CLOSED: { label: 'Закрыта', class: 'badge-gray' },
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {session?.user?.name ? `${session.user.name.split(' ')[1] || ''}, добро пожаловать!` : 'Добро пожаловать!'}
        </h1>
        <p className="text-gray-500 mt-1">
          {session?.user?.organizationName || 'Портал IT-поддержки'}
        </p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <button
          onClick={() => router.push('/dashboard/chat')}
          className="card group flex items-center gap-4 hover:border-brand-300 hover:shadow-md transition-all cursor-pointer text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-brand-100 flex items-center justify-center group-hover:bg-brand-200 transition-colors">
            <Sparkles className="w-6 h-6 text-brand-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">AI Поддержка</h3>
            <p className="text-sm text-gray-500">Опишите проблему — AI поможет решить</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-brand-500 transition-colors" />
        </button>

        <button
          onClick={() => router.push('/dashboard/tickets')}
          className="card group flex items-center gap-4 hover:border-brand-300 hover:shadow-md transition-all cursor-pointer text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
            <TicketCheck className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">Мои заявки</h3>
            <p className="text-sm text-gray-500">История обращений и статусы</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-500 transition-colors" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <TicketCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{data?.stats.openTickets ?? '—'}</p>
              <p className="text-xs text-gray-500">Открытых заявок</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Clock className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{data?.stats.resolvedTickets ?? '—'}</p>
              <p className="text-xs text-gray-500">Решённых</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{data?.stats.chatSessions ?? '—'}</p>
              <p className="text-xs text-gray-500">Сессий с AI</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Announcements */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-5 h-5 text-amber-500" />
            <h2 className="font-semibold text-gray-900">Объявления</h2>
          </div>
          {data?.announcements && data.announcements.length > 0 ? (
            <div className="space-y-3">
              {data.announcements.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-100">
                  <p className="font-medium text-sm text-gray-900">{a.title}</p>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{a.content}</p>
                  <p className="text-[10px] text-gray-400 mt-2">{formatDate(a.createdAt)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Нет объявлений</p>
          )}
        </div>

        {/* Recent tickets */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Последние заявки</h2>
            <Link href="/dashboard/tickets" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
              Все заявки
            </Link>
          </div>
          {data?.recentTickets && data.recentTickets.length > 0 ? (
            <div className="space-y-2">
              {data.recentTickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">{t.subject}</p>
                    <p className="text-[10px] text-gray-400">{formatDate(t.createdAt)}</p>
                  </div>
                  <span className={statusLabels[t.status]?.class || 'badge-gray'}>
                    {statusLabels[t.status]?.label || t.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Заявок пока нет</p>
          )}
        </div>
      </div>
    </div>
  );
}
