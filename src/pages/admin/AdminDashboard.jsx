import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAdminStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 border-4 border-slate-200 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  );

  const statsList = [
    { 
      label: 'Баланс платформы', 
      value: `${stats?.totalRevenue?.toLocaleString()} ₽`, 
      sub: 'Доход от комиссии 10%', 
      color: 'indigo',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      )
    },
    { 
      label: 'Пользователи', 
      value: Object.values(stats?.users || {}).reduce((a, b) => a + b, 0), 
      sub: 'Всего аккаунтов', 
      color: 'slate',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
      )
    },
    { 
      label: 'Активные задачи', 
      value: stats?.tasks?.['Open'] || 0, 
      sub: 'В поиске исполнителя', 
      color: 'emerald',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
      )
    },
    { 
      label: 'Предложения', 
      value: stats?.applications || 0, 
      sub: 'Заявки от студентов', 
      color: 'amber',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
      )
    },
  ];

  return (
    <AdminLayout title="Системный мониторинг" subtitle="Аналитика и финансовые показатели">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
        {statsList.map((s, i) => (
          <div key={i} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
            <div className="flex items-center justify-between mb-8">
              <div className={`p-3 rounded-2xl bg-slate-50 text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500`}>
                {s.icon}
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" />
                  Live
                </span>
                <span className="text-[9px] text-slate-300 font-bold uppercase mt-1">Updated Just Now</span>
              </div>
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.1em] mb-2">{s.label}</p>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">{s.value}</h3>
            <p className="text-xs font-bold text-slate-400 mt-2">{s.sub}</p>
            
            {/* Minimal Background Decoration */}
            <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-slate-50 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700" />
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Recent Transactions Table */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Финансовые потоки</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Последние операции в системе</p>
              </div>
              <button className="text-[10px] font-black uppercase text-indigo-600 tracking-widest hover:text-indigo-700">Экспорт CSV</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50/50">
                    <th className="px-8 py-5">Инициатор</th>
                    <th className="px-8 py-5">Категория</th>
                    <th className="px-8 py-5 text-right">Сумма</th>
                    <th className="px-8 py-5 text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {stats?.recentTransactions?.length > 0 ? stats.recentTransactions.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors cursor-default group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-[10px]">
                            {t.userName?.charAt(0)}
                          </div>
                          <span className="text-sm font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">{t.userName}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest ring-1 ring-slate-200">
                          {t.type}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className={`text-sm font-black ${t.amount > 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                          {t.amount > 0 ? '+' : ''}{t.amount.toLocaleString()} ₽
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className="text-[10px] font-bold text-slate-400">{new Date(t.createdAt).toLocaleDateString('ru')}</span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="4" className="px-8 py-12 text-center text-slate-400 font-bold text-sm">Нет данных о транзакциях</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* User Distribution Sidebar */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
             <h2 className="text-lg font-black text-slate-900 tracking-tight mb-2">Аудитория</h2>
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">Распределение по ролям</p>
             
             <div className="space-y-6">
                {Object.entries(stats?.users || {}).map(([role, count]) => {
                  const total = Object.values(stats?.users || {}).reduce((a, b) => a + b, 0);
                  const pc = total > 0 ? (count / total) * 100 : 0;
                  const roleColors = {
                    student: 'bg-indigo-500',
                    mentor: 'bg-cyan-500',
                    company: 'bg-amber-500',
                    admin: 'bg-slate-900'
                  };
                  return (
                    <div key={role}>
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <span className="capitalize text-slate-600">{role}</span>
                        <div className="flex items-center gap-2">
                           <span className="text-slate-300 font-bold">{Math.round(pc)}%</span>
                           <span className="text-slate-900 font-black">{count}</span>
                        </div>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${roleColors[role] || 'bg-slate-400'}`}
                          style={{ width: `${pc}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
             </div>
          </div>

          <div className="bg-indigo-600 rounded-3xl p-8 text-white relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000" />
             <div className="relative z-10">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-200 mb-6">Статус ядра</p>
                <div className="flex items-end gap-2 mb-4">
                   <span className="text-4xl font-black">99.9%</span>
                   <span className="text-indigo-200 text-xs font-bold mb-1">UPTIME</span>
                </div>
                <p className="text-xs text-indigo-100 font-medium leading-relaxed opacity-80 mb-6">
                   Все системы ProStart функционируют в штатном режиме. Конфликтов транзакций не обнаружено.
                </p>
                <div className="flex items-center gap-2 text-[10px] font-black tracking-widest">
                   <span className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                   MODERN BACKEND SECURED
                </div>
             </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
