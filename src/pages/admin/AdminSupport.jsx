import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { useNotify } from '../../context/NotificationContext';
import AdminLayout from '../../components/layout/AdminLayout';

const STATUS_META = {
  open:           { label: 'Открыт',           pill: 'bg-sky-50 text-sky-700 ring-sky-200',           dot: 'bg-sky-500' },
  in_progress:    { label: 'В работе',         pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200',  dot: 'bg-indigo-500' },
  awaiting_user:  { label: 'Ждёт пользователя', pill: 'bg-amber-50 text-amber-700 ring-amber-200',     dot: 'bg-amber-500' },
  closed:         { label: 'Закрыт',           pill: 'bg-slate-100 text-slate-500 ring-slate-200',    dot: 'bg-slate-400' },
};

const PRIORITY_META = {
  low:    { label: 'Низкий',  color: 'text-slate-500',  bar: 'bg-slate-300' },
  normal: { label: 'Обычный', color: 'text-sky-600',    bar: 'bg-sky-400' },
  high:   { label: 'Высокий', color: 'text-amber-600',  bar: 'bg-amber-400' },
  urgent: { label: 'Срочный', color: 'text-rose-600',   bar: 'bg-rose-500' },
};

const CATEGORY_LABEL = {
  account: 'Аккаунт',
  payment: 'Платежи',
  task: 'Задачи',
  technical: 'Техническое',
  other: 'Другое',
};

export default function AdminSupport() {
  const navigate = useNavigate();
  const { currentUser } = useApp();
  const notify = useNotify();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open'); // 'open' | 'in_progress' | 'awaiting_user' | 'closed' | 'all' | 'mine'
  const [search, setSearch] = useState('');

  const load = async (currentFilter = filter) => {
    setLoading(true);
    try {
      const opts = {};
      if (currentFilter === 'mine') opts.mine = true;
      else if (currentFilter !== 'all') opts.status = currentFilter;
      const data = await api.getAdminSupportTickets(opts);
      setTickets(data);
    } catch (err) {
      notify.error(err.message || 'Не удалось загрузить тикеты.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filter); /* eslint-disable-next-line */ }, [filter]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return tickets;
    return tickets.filter(t =>
      t.subject.toLowerCase().includes(s) ||
      (t.userName || '').toLowerCase().includes(s) ||
      (t.userEmail || '').toLowerCase().includes(s)
    );
  }, [tickets, search]);

  const handleAssign = async (t) => {
    try {
      const upd = await api.assignSupportTicket(t.id);
      setTickets(prev => prev.map(x => x.id === t.id ? { ...x, ...upd } : x));
      notify.success('Тикет назначен на вас');
    } catch (err) {
      notify.error(err.message || 'Ошибка');
    }
  };

  const handleStatus = async (t, status) => {
    try {
      const upd = await api.updateSupportTicketStatus(t.id, status);
      setTickets(prev => prev.map(x => x.id === t.id ? { ...x, ...upd } : x));
    } catch (err) {
      notify.error(err.message || 'Ошибка');
    }
  };

  const openChat = (t) => {
    navigate('/messenger', { state: { chatId: t.chatId } });
  };

  const investigate = (t) => {
    navigate(`/messenger?investigate=${t.id}`, { state: { chatId: t.chatId } });
  };

  const [attaching, setAttaching] = useState(null); // ticket object currently being attached
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);

  const openAttach = async (t) => {
    setAttaching(t);
    setCandidatesLoading(true);
    try {
      const tasks = await api.getSupportCandidateTasks(t.id);
      setCandidates(tasks);
    } catch (err) {
      notify.error(err.message || 'Не удалось загрузить задачи.');
      setCandidates([]);
    } finally {
      setCandidatesLoading(false);
    }
  };

  const handleAttachTask = async (taskId) => {
    if (!attaching) return;
    try {
      const upd = await api.attachSupportRelatedTask(attaching.id, taskId);
      setTickets(prev => prev.map(x => x.id === attaching.id ? { ...x, ...upd } : x));
      setAttaching(null);
      notify.success(taskId ? 'Задача привязана к тикету' : 'Привязка снята');
    } catch (err) {
      notify.error(err.message || 'Ошибка');
    }
  };

  const FILTERS = [
    { key: 'open',          label: 'Открытые' },
    { key: 'in_progress',   label: 'В работе' },
    { key: 'awaiting_user', label: 'Ждут пользователя' },
    { key: 'mine',          label: 'Мои' },
    { key: 'closed',        label: 'Закрытые' },
    { key: 'all',           label: 'Все' },
  ];

  return (
    <AdminLayout title="Поддержка" subtitle="Очередь обращений пользователей">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 mb-6 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                filter === f.key
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <input
            type="text"
            placeholder="Поиск по теме или пользователю..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-11 pr-4 py-3 text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:bg-white outline-none transition-all"
          />
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400 font-bold uppercase tracking-widest">Загрузка…</div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
              <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Тикетов не найдено</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map(t => {
              const sm = STATUS_META[t.status] || STATUS_META.open;
              const pm = PRIORITY_META[t.priority] || PRIORITY_META.normal;
              const isMine = t.assignedAdminId === currentUser?.id;
              return (
                <li key={t.id} className="px-6 py-5 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className={`w-1 self-stretch rounded-full ${pm.bar}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap mb-1">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">#{t.id}</span>
                        <h3 className="text-base font-bold text-slate-900 truncate">{t.subject}</h3>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${sm.pill}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sm.dot}`} />
                          {sm.label}
                        </span>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${pm.color}`}>
                          {pm.label}
                        </span>
                        {!!t.unreadFromUser && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
                            +{t.unreadFromUser} новых
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                        <span className="font-semibold text-slate-700">{t.userName}</span>
                        <span className="text-slate-400">{t.userEmail}</span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                          {CATEGORY_LABEL[t.category] || t.category}
                        </span>
                        {t.relatedTaskId && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider border border-indigo-200">
                            Задача #{t.relatedTaskId}{t.relatedTaskTitle ? `: ${t.relatedTaskTitle.slice(0, 40)}` : ''}
                          </span>
                        )}
                        <span>· {new Date(t.createdAt).toLocaleString('ru')}</span>
                        {t.adminName && (
                          <span className="text-slate-400">
                            · ответственный: <span className="font-semibold text-slate-600">{t.adminName}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {!isMine && t.status !== 'closed' && (
                        <button
                          onClick={() => handleAssign(t)}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          Взять себе
                        </button>
                      )}
                      <button
                        onClick={() => openChat(t)}
                        className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider transition-colors"
                      >
                        Открыть чат
                      </button>
                      {t.assignedAdminId === currentUser?.id && t.status !== 'closed' && (
                        <button
                          onClick={() => openAttach(t)}
                          title={t.relatedTaskId ? 'Сменить или отвязать задачу' : 'Привязать задачу для расследования'}
                          className="px-4 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider border border-slate-200 transition-colors"
                        >
                          {t.relatedTaskId ? 'Сменить задачу' : 'Привязать задачу'}
                        </button>
                      )}
                      {t.relatedTaskId && t.assignedAdminId === currentUser?.id && t.status !== 'closed' && (
                        <button
                          onClick={() => investigate(t)}
                          title="Открыть тикет и связанные task-чаты для расследования"
                          className="px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-wider border border-amber-200 transition-colors"
                        >
                          Изучить
                        </button>
                      )}
                      {t.status !== 'closed' ? (
                        <>
                          {t.status !== 'awaiting_user' && (
                            <button
                              onClick={() => handleStatus(t, 'awaiting_user')}
                              title="Отметить «ждёт пользователя»"
                              className="p-2 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            </button>
                          )}
                          <button
                            onClick={() => handleStatus(t, 'closed')}
                            title="Закрыть тикет"
                            className="p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleStatus(t, 'in_progress')}
                          title="Переоткрыть"
                          className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {attaching && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setAttaching(null)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Привязать задачу к тикету #{attaching.id}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Автор: {attaching.userName}</p>
              </div>
              <button onClick={() => setAttaching(null)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="overflow-y-auto p-4 flex-1">
              {candidatesLoading ? (
                <p className="text-center text-sm text-slate-400 py-8">Загрузка задач…</p>
              ) : candidates.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-8">У автора тикета нет задач, в которых он участвует.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {candidates.map(t => (
                    <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">#{t.id} · {t.title}</p>
                        <p className="text-[11px] text-slate-400">{t.companyName} · {t.status}</p>
                      </div>
                      <button
                        onClick={() => handleAttachTask(t.id)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider transition-colors shrink-0"
                      >
                        Привязать
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {attaching.relatedTaskId && (
              <div className="px-6 py-3 border-t border-slate-100">
                <button
                  onClick={() => handleAttachTask(null)}
                  className="w-full py-2 rounded-lg text-rose-600 hover:bg-rose-50 text-[10px] font-black uppercase tracking-wider transition-colors"
                >
                  Отвязать задачу
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
