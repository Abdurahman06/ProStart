import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useNotify } from '../../context/NotificationContext';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminUsers() {
  const notify = useNotify();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminUsers(roleFilter);
      setUsers(data);
    } catch (err) {
      notify.error('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Вы уверены, что хотите удалить этого пользователя? Это действие необратимо.')) return;
    try {
      await api.deleteAdminUser(id);
      notify.success('Пользователь удалён');
      setUsers(users.filter(u => u.id !== id));
    } catch (err) {
      notify.error(err.message || 'Ошибка удаления');
    }
  };

  const handleBlock = async (user) => {
    const next = !user.isBlocked;
    const msg = next
      ? `Заблокировать пользователя «${user.name}»? Он не сможет войти в систему.`
      : `Разблокировать пользователя «${user.name}»?`;
    if (!window.confirm(msg)) return;
    try {
      await api.blockUser(user.id, next);
      notify.success(next ? 'Пользователь заблокирован' : 'Пользователь разблокирован');
      setUsers(users.map(u => u.id === user.id ? { ...u, isBlocked: next } : u));
    } catch (err) {
      notify.error(err.message || 'Ошибка');
    }
  };

  const handleChangeRole = async (user) => {
    const roles = ['student', 'mentor', 'company', 'admin'];
    const input = window.prompt(
      `Текущая роль: ${user.role}\nВведите новую роль (${roles.join(' / ')}):`,
      user.role
    );
    if (!input) return;
    const role = input.trim().toLowerCase();
    if (!roles.includes(role)) {
      notify.error('Неверная роль. Допустимы: ' + roles.join(', '));
      return;
    }
    if (role === user.role) return;
    try {
      await api.changeUserRole(user.id, role);
      notify.success('Роль изменена');
      setUsers(users.map(u => u.id === user.id ? { ...u, role } : u));
    } catch (err) {
      notify.error(err.message || 'Ошибка');
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Управление доступом" subtitle="Реестр участников платформы">
      {/* Filters Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="relative w-full md:w-96">
          <input 
            type="text" 
            placeholder="Поиск по имени или email..." 
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:bg-white outline-none transition-all"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest hidden md:block">Фильтр ролей:</span>
          <select 
            className="flex-1 md:flex-none bg-slate-50 border border-slate-100 rounded-2xl px-6 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500/20"
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
          >
            <option value="">Все категории</option>
            <option value="student">Студенты</option>
            <option value="mentor">Менторы</option>
            <option value="company">Компании</option>
            <option value="admin">Администраторы</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5">Участник</th>
                <th className="px-8 py-5">Контактная информация</th>
                <th className="px-8 py-5">Статус / Роль</th>
                <th className="px-8 py-5">Регистрация</th>
                <th className="px-8 py-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-medium">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan="5" className="px-8 py-8">
                      <div className="h-4 bg-slate-100 rounded-full w-full opacity-50"></div>
                    </td>
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center opacity-40">
                      <svg className="w-12 h-12 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Участники не найдены</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white font-black text-xs shadow-lg shadow-slate-200 group-hover:scale-110 transition-transform">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                           <p className="text-sm font-black text-slate-900">{u.name}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ID: #{u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-sm font-bold text-slate-600">{u.email}</p>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ring-1 ring-inset ${
                          u.role === 'admin' ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' :
                          u.role === 'company' ? 'bg-amber-50 text-amber-700 ring-amber-200' :
                          u.role === 'mentor' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' :
                          'bg-slate-50 text-slate-600 ring-slate-200'
                        }`}>
                          {u.role}
                        </span>
                        {u.isBlocked && (
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ring-1 ring-inset bg-rose-50 text-rose-700 ring-rose-200">
                            Заблокирован
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {new Date(u.created_at).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                        <button
                          onClick={() => handleChangeRole(u)}
                          title="Изменить роль"
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                        <button
                          onClick={() => handleBlock(u)}
                          title={u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                          className={`p-2 hover:bg-white rounded-lg transition-all shadow-sm ${u.isBlocked ? 'text-emerald-500 hover:text-emerald-600' : 'text-slate-400 hover:text-amber-600'}`}
                        >
                          {u.isBlocked ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(u.id)}
                          title="Удалить"
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition-all shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
