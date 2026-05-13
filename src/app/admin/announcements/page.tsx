'use client';

import { useState, useEffect } from 'react';
import { Plus, X, Loader2, Trash2, Megaphone } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Org { id: string; name: string; }
interface Announcement {
  id: string;
  title: string;
  content: string;
  isActive: boolean;
  organization?: { name: string } | null;
  createdAt: string;
}

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [orgId, setOrgId] = useState('');

  const load = () => {
    Promise.all([
      fetch('/api/announcements').then((r) => r.json()),
      fetch('/api/organizations').then((r) => r.json()),
    ])
      .then(([aData, oData]) => {
        setItems(aData.announcements || []);
        setOrgs(oData.organizations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!title || !content) return;
    setFormLoading(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, organizationId: orgId || null }),
      });
      if (res.ok) {
        setShowForm(false);
        setTitle('');
        setContent('');
        setOrgId('');
        load();
      }
    } catch {}
    finally { setFormLoading(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Удалить объявление?')) return;
    await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Объявления</h1>
          <p className="text-sm text-gray-500 mt-1">Общие объявления для организаций</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Создать
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12">
          <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Объявлений пока нет</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <div key={a.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{a.title}</h3>
                    {a.organization ? (
                      <span className="badge-blue">{a.organization.name}</span>
                    ) : (
                      <span className="badge-gray">Все организации</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{a.content}</p>
                  <p className="text-xs text-gray-400 mt-2">{formatDate(a.createdAt)}</p>
                </div>
                <button onClick={() => remove(a.id)} className="p-1.5 rounded-lg hover:bg-red-50 ml-4">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Новое объявление</h3>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-3">
              <input placeholder="Заголовок" value={title}
                onChange={(e) => setTitle(e.target.value)} className="input-field" />
              <textarea placeholder="Текст объявления" value={content}
                onChange={(e) => setContent(e.target.value)} className="input-field min-h-[100px] resize-y" />
              <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="input-field">
                <option value="">Все организации</option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
              <button onClick={create} disabled={formLoading} className="btn-primary w-full">
                {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Опубликовать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
