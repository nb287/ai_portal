'use client';

import { useEffect, useState } from 'react';
import { Users, Building2, TicketCheck, MessageSquare } from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  totalOrgs: number;
  openTickets: number;
  totalSessions: number;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    fetch('/api/admin/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  const cards = [
    { label: 'Пользователей', value: stats?.totalUsers ?? '—', icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Организаций', value: stats?.totalOrgs ?? '—', icon: Building2, color: 'bg-purple-50 text-purple-600' },
    { label: 'Открытых заявок', value: stats?.openTickets ?? '—', icon: TicketCheck, color: 'bg-amber-50 text-amber-600' },
    { label: 'AI-сессий', value: stats?.totalSessions ?? '—', icon: MessageSquare, color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Панель администратора</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color}`}>
                <c.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{c.value}</p>
                <p className="text-xs text-gray-500">{c.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
