'use client';

import { useState, useEffect } from 'react';
import { Plus, Search, X, Loader2, Trash2, Building2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Org {
  id: string;
  name: string;
  domain: string;
  isActive: boolean;
  _count: { users: number };
  createdAt: string;
}

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');

  const loadOrgs = () => {
    fetch('/api/organizations')
      .then((r) => r.json())
      .then((data) => setOrgs(data.organizations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadOrgs(); }, []);

  const createOrg = async () => {
    if (!name || !domain) return;
    setFormLoading(true);
    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, domain: domain.toLowerCase() }),
      });
      if (res.ok) {
        setShowForm(false);
        setName('');
        setDomain('');
        loadOrgs();
      }
    } catch {}
    finally { setFormLoading(false); }
  };

  const deleteOrg = async (id: string) => {
    if (!confirm('Удалить организацию?')) return;
    await fetch(`/api/organizations/${id}`, { method: 'DELETE' });
    loadOrgs();
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Организации</h1>
          <p className="text-sm text-gray-500 mt-1">Управление организациями по доменам почты</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Добавить
        </button>
      </div>

      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 mb-6">
        <p className="text-sm text-blue-700">
          <strong>Как это работает:</strong> При создании пользователя система определяет домен его email и автоматически привязывает к соответствующей организации.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      ) : orgs.length === 0 ? (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Организаций пока нет</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org) => (
            <div key={org.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{org.name}</h3>
                  <p className="text-sm text-brand-600 mt-1">@{org.domain}</p>
                </div>
                <button onClick={() => deleteOrg(org.id)} className="p-1.5 rounded-lg hover:bg-red-50">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
                <span className="text-xs text-gray-500">{org._count.users} пользователей</span>
                <span className={org.isActive ? 'badge-green' : 'badge-gray'}>
                  {org.isActive ? 'Активна' : 'Отключена'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Новая организация</h3>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-3">
              <input placeholder='Название (напр. "ООО Компания")' value={name}
                onChange={(e) => setName(e.target.value)} className="input-field" />
              <input placeholder="Домен почты (напр. company.ru)" value={domain}
                onChange={(e) => setDomain(e.target.value)} className="input-field" />
              <p className="text-xs text-gray-400">Пользователи с email @{domain || 'domain.ru'} будут автоматически привязаны к этой организации.</p>
              <button onClick={createOrg} disabled={formLoading} className="btn-primary w-full">
                {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Создать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
