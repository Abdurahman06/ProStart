import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useNotify } from '../../context/NotificationContext';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminTasks() {
  const notify = useNotify();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminTasks();
      setTasks(data);
    } catch (err) {
      notify.error('Ошибка загрузки задач');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Вы уверены, что хотите удалить эту задачу?')) return;
    try {
      await api.deleteAdminTask(id);
      notify.success('Задача удалена');
      setTasks(tasks.filter(t => t.id !== id));
    } catch (err) {
      notify.error('Ошибка удаления');
    }
  };

  const filteredTasks = tasks.filter(t => 
    t.title.toLowerCase().includes(search.toLowerCase()) || 
    t.company_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Модерация проектов" subtitle="Контроль качества и управление контентом">
      {/* Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 mb-8">
        <div className="relative max-w-xl">
          <input 
            type="text" 
            placeholder="Поиск по названию задачи или компании..." 
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:bg-white outline-none transition-all"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5">Проект</th>
                <th className="px-8 py-5">Заказчик</th>
                <th className="px-8 py-5">Бюджет</th>
                <th className="px-8 py-5">Статус</th>
                <th className="px-8 py-5 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-medium">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan="5" className="px-8 py-8 opacity-50"><div className="h-4 bg-slate-100 rounded-full w-full"></div></td>
                  </tr>
                ))
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center opacity-40">
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Активные задачи не найдены</p>
                  </td>
                </tr>
              ) : (
                filteredTasks.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors group cursor-default">
                    <td className="px-8 py-5">
                      <div className="flex flex-col">
                        <Link to={`/task/${t.id}`} className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">{t.title}</Link>
                        <div className="flex items-center gap-2 mt-1.5">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{t.category_name}</span>
                           <span className="w-1 h-1 bg-slate-200 rounded-full" />
                           <span className="text-[9px] font-black text-indigo-500 uppercase tracking-wider">{t.difficulty_name}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span className="text-xs font-bold text-slate-600">{t.company_name}</span>
                    </td>
                    <td className="px-8 py-5">
                      <span className="text-sm font-black text-emerald-600">{t.budget?.toLocaleString() || 0} ₽</span>
                    </td>
                    <td className="px-8 py-5">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                        t.status === 'Open' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' :
                        t.status === 'In Progress' ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' :
                        'bg-slate-50 text-slate-500 ring-1 ring-slate-200'
                      }`}>
                        {t.status === 'Open' ? 'Активна' : t.status === 'In Progress' ? 'В работе' : 'Архив'}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                       <button 
                        onClick={() => handleDelete(t.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition-all shadow-sm opacity-0 group-hover:opacity-100"
                        title="Удалить задачу"
                      >
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
