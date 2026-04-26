import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useNotify } from '../../context/NotificationContext';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminCategories() {
  const notify = useNotify();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminCategories();
      setCategories(data);
    } catch (err) {
      notify.error(err.message || 'Ошибка загрузки категорий');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (name.length < 2 || name.length > 100) {
      notify.error('Название должно быть от 2 до 100 символов.');
      return;
    }
    setAdding(true);
    try {
      const created = await api.createAdminCategory(name);
      setCategories(prev => [...prev, created]);
      setNewName('');
      notify.success('Категория добавлена');
    } catch (err) {
      notify.error(err.message || 'Ошибка создания');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Удалить категорию «${cat.name}»? Задачи в этой категории потеряют привязку, но сохранятся.`)) return;
    try {
      await api.deleteAdminCategory(cat.id);
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      notify.success('Категория удалена');
    } catch (err) {
      notify.error(err.message || 'Ошибка удаления');
    }
  };

  const filtered = categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout title="Категории задач" subtitle="Справочник категорий для публикации задач">
      {/* Add + search */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 mb-8 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <form onSubmit={handleAdd} className="flex-1 flex gap-3">
          <input
            type="text"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="Новая категория (например, «Мобильная разработка»)"
            className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:bg-white outline-none transition-all"
            maxLength={100}
            disabled={adding}
          />
          <button
            type="submit"
            disabled={adding || !newName.trim()}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-colors"
          >
            {adding ? 'Добавление…' : 'Добавить'}
          </button>
        </form>

        <div className="relative md:w-72">
          <input
            type="text"
            placeholder="Поиск..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-11 pr-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:bg-white outline-none transition-all"
          />
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5 w-20">ID</th>
                <th className="px-8 py-5">Название</th>
                <th className="px-8 py-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-medium">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan="3" className="px-8 py-6">
                      <div className="h-4 bg-slate-100 rounded-full w-full opacity-50" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="3" className="px-8 py-20 text-center">
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                      {search ? 'Ничего не найдено' : 'Категорий пока нет'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map(cat => (
                  <tr key={cat.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">#{cat.id}</p>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-sm font-black text-slate-900">{cat.name}</p>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        onClick={() => handleDelete(cat)}
                        title="Удалить"
                        className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition-all shadow-sm"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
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
