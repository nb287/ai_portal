'use client';

import { useState, useEffect } from 'react';
import { TicketCheck, Clock, Search, Filter } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
}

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

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetch('/api/tickets')
      .then((r) => r.json())
      .then((data) => setTickets(data.tickets || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = tickets.filter((t) => {
    const matchSearch = !search || t.subject.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Мои заявки</h1>
          <p className="text-sm text-gray-500 mt-1">История обращений в службу поддержки</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по теме..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">Все статусы</option>
          <option value="OPEN">Открытые</option>
          <option value="IN_PROGRESS">В работе</option>
          <option value="RESOLVED">Решённые</option>
          <option value="CLOSED">Закрытые</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <TicketCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Заявок пока нет</p>
          <p className="text-sm text-gray-400 mt-1">Обратитесь к AI-помощнику для создания заявки</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => (
            <div key={ticket.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-gray-900 truncate">{ticket.subject}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{ticket.description}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <span className={statusConfig[ticket.status]?.class || 'badge-gray'}>
                      {statusConfig[ticket.status]?.label || ticket.status}
                    </span>
                    <span className={priorityConfig[ticket.priority]?.class || 'badge-gray'}>
                      {priorityConfig[ticket.priority]?.label || ticket.priority}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      {formatDate(ticket.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
