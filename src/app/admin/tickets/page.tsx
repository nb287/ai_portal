'use client';

import { useState, useEffect } from 'react';
import { Search, Clock, TicketCheck } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  createdAt: string;
  user: { firstName: string; lastName: string; email: string };
  organization?: { name: string } | null;
}

const statusOpts = [
  { value: '', label: 'Все статусы' },
  { value: 'OPEN', label: 'Открытые' },
  { value: 'IN_PROGRESS', label: 'В работе' },
  { value: 'RESOLVED', label: 'Решённые' },
  { value: 'CLOSED', label: 'Закрытые' },
];

const statusConfig: Record<string, { label: string; class: string }> = {
  OPEN: { label: 'Открыта', class: 'badge-blue' },
  IN_PROGRESS: { label: 'В работе', class: 'badge-yellow' },
  RESOLVED: { label: 'Решена', class: 'badge-green' },
  CLOSED: { label: 'Закрыта', class: 'badge-gray' },
};

const priorityConfig: Record<string, { label: string; class: string }> = {
  LOW: { label: 'Низкий', class: 'badge-gray' },
  MEDIUM: { label: 'Средний', class: 'badge-blue' },
  HIGH: { label: 'Высокий', class: 'badge-yellow' },
  URGENT: { label: 'Срочный', class: 'badge-red' },
};

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetch('/api/tickets?all=true')
      .then((r) => r.json())
      .then((data) => setTickets(data.tickets || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/tickets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const filtered = tickets.filter((t) => {
    const matchSearch = !search || t.subject.toLowerCase().includes(search.toLowerCase()) ||
      `${t.user.lastName} ${t.user.firstName}`.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Все заявки</h1>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск..." className="input-field pl-10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-auto">
          {statusOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <TicketCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Нет заявок</p>
        </div>
      ) : (
        <div className="card overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Тема</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Автор</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Организация</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Приоритет</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Статус</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Дата</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[250px] truncate">{t.subject}</td>
                    <td className="px-4 py-3 text-gray-600">{t.user.lastName} {t.user.firstName}</td>
                    <td className="px-4 py-3 text-gray-600">{t.organization?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={priorityConfig[t.priority]?.class || 'badge-gray'}>
                        {priorityConfig[t.priority]?.label || t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={t.status}
                        onChange={(e) => updateStatus(t.id, e.target.value)}
                        className="text-xs rounded-lg border border-gray-200 px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      >
                        <option value="OPEN">Открыта</option>
                        <option value="IN_PROGRESS">В работе</option>
                        <option value="RESOLVED">Решена</option>
                        <option value="CLOSED">Закрыта</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
