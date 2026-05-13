'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Plus, Search, X, Loader2, Trash2, UserCheck, UserX, KeyRound, FileSpreadsheet } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  patronymic: string;
  phone: string;
  role: string;
  isActive: boolean;
  organization?: { name: string } | null;
  createdAt: string;
}

export default function UsersPage() {
  const { data: session } = useSession();
  const isOwner = session?.user?.role === 'OWNER';
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', firstName: '', lastName: '', patronymic: '', phone: '', role: 'USER',
  });
  const [passwordModal, setPasswordModal] = useState<{ id: string; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');

  const loadUsers = () => {
    fetch('/api/users')
      .then((r) => r.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const createUser = async () => {
    if (!form.email || !form.password || !form.firstName || !form.lastName) return;
    setFormLoading(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowForm(false);
        setForm({ email: '', password: '', firstName: '', lastName: '', patronymic: '', phone: '', role: 'USER' });
        loadUsers();
      }
    } catch {}
    finally { setFormLoading(false); }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    });
    loadUsers();
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Удалить пользователя?')) return;
    const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || 'Ошибка удаления');
      return;
    }
    loadUsers();
  };

  const changePassword = async () => {
    if (!passwordModal || !newPassword || newPassword.length < 6) {
      setPasswordMsg('Пароль должен быть не менее 6 символов');
      return;
    }
    setPasswordSaving(true);
    setPasswordMsg('');
    try {
      const res = await fetch(`/api/users/${passwordModal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      });
      if (res.ok) {
        setPasswordMsg('Пароль изменён');
        setTimeout(() => { setPasswordModal(null); setNewPassword(''); setPasswordMsg(''); }, 1500);
      } else {
        const data = await res.json();
        setPasswordMsg(data.error || 'Ошибка');
      }
    } catch {
      setPasswordMsg('Ошибка подключения');
    } finally {
      setPasswordSaving(false);
    }
  };

  const getRoleBadge = (role: string) => {
    if (role === 'OWNER') return <span className="badge-purple">Владелец</span>;
    if (role === 'ADMIN') return <span className="badge-red">Админ</span>;
    return <span className="badge-blue">Пользователь</span>;
  };

  const filtered = users.filter((u) =>
    !search || `${u.lastName} ${u.firstName} ${u.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Пользователи</h1>
          <p className="text-sm text-gray-500 mt-1">Управление учётными записями ({users.length})</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/users/import" className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 flex items-center gap-2 transition-colors">
            <FileSpreadsheet className="w-4 h-4" /> Импорт
          </Link>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Добавить
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по ФИО или email..." className="input-field pl-10"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Загрузка...</div>
      ) : (
        <div className="card overflow-hidden !p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">ФИО</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Организация</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Роль</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Статус</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {u.lastName} {u.firstName} {u.patronymic}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3 text-gray-600">{u.organization?.name || '—'}</td>
                    <td className="px-4 py-3">{getRoleBadge(u.role)}</td>
                    <td className="px-4 py-3">
                      <span className={u.isActive ? 'badge-green' : 'badge-gray'}>
                        {u.isActive ? 'Активен' : 'Отключён'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isOwner && (
                          <button
                            onClick={() => setPasswordModal({ id: u.id, name: `${u.lastName} ${u.firstName}` })}
                            className="p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                            title="Сменить пароль"
                          >
                            <KeyRound className="w-4 h-4 text-blue-400" />
                          </button>
                        )}
                        <button
                          onClick={() => toggleActive(u.id, u.isActive)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                          title={u.isActive ? 'Отключить' : 'Включить'}
                        >
                          {u.isActive ? <UserX className="w-4 h-4 text-gray-400" /> : <UserCheck className="w-4 h-4 text-emerald-500" />}
                        </button>
                        {u.role !== 'OWNER' && (
                          <button
                            onClick={() => deleteUser(u.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                            title="Удалить"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add user modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Новый пользователь</h3>
              <button onClick={() => setShowForm(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="space-y-3">
              <input type="email" placeholder="Email *" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
              <input type="password" placeholder="Пароль *" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Фамилия *" value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field" />
                <input placeholder="Имя *" value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Отчество" value={form.patronymic}
                  onChange={(e) => setForm({ ...form, patronymic: e.target.value })} className="input-field" />
                <input placeholder="Телефон" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
              </div>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-field">
                <option value="USER">Пользователь</option>
                <option value="ADMIN">Администратор</option>
              </select>
              <button onClick={createUser} disabled={formLoading} className="btn-primary w-full mt-2">
                {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Создать'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change password modal (OWNER only) */}
      {passwordModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Сменить пароль</h3>
              <button onClick={() => { setPasswordModal(null); setNewPassword(''); setPasswordMsg(''); }} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">{passwordModal.name}</p>
            <input
              type="password" placeholder="Новый пароль (мин. 6 символов)"
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
              className="input-field mb-3"
            />
            {passwordMsg && (
              <p className={`text-sm mb-3 ${passwordMsg.includes('изменён') ? 'text-emerald-600' : 'text-red-600'}`}>{passwordMsg}</p>
            )}
            <button onClick={changePassword} disabled={passwordSaving} className="btn-primary w-full">
              {passwordSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><KeyRound className="w-4 h-4" /> Сменить пароль</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
