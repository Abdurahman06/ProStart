import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import SupportModal from '../components/ui/SupportModal';

const STATUS_META = {
  open:           { label: 'Открыто',           pill: 'bg-sky-50 text-sky-700 border-sky-200',           dot: 'bg-sky-500' },
  in_progress:    { label: 'В работе',          pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',  dot: 'bg-indigo-500' },
  awaiting_user:  { label: 'Ждёт ответа от вас', pill: 'bg-amber-50 text-amber-800 border-amber-200',     dot: 'bg-amber-500' },
  closed:         { label: 'Закрыто',           pill: 'bg-slate-100 text-slate-500 border-slate-200',    dot: 'bg-slate-400' },
};

const PRIORITY_META = {
  low:    'Низкий',
  normal: 'Обычный',
  high:   'Высокий',
  urgent: 'Срочный',
};

const CATEGORY_LABEL = {
  account: 'Аккаунт и вход',
  payment: 'Платежи и баланс',
  task: 'Задачи и отклики',
  technical: 'Технические проблемы',
  other: 'Другое',
};

export default function Support() {
  const navigate = useNavigate();
  const { currentUser } = useApp();
  const notify = useNotify();
  const [tickets, setTickets] = useState(null);
  const [openModal, setOpenModal] = useState(false);

  const load = async () => {
    try {
      const data = await api.getMySupportTickets();
      setTickets(data);
    } catch (err) {
      notify.error(err.message || 'Не удалось загрузить обращения.');
      setTickets([]);
    }
  };

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    load();
    // eslint-disable-next-line
  }, [currentUser]);

  const handleCreated = (ticket) => {
    if (ticket) load();
    if (ticket?.chatId) navigate('/messenger', { state: { chatId: ticket.chatId } });
  };

  const handleResolve = async (ticket) => {
    if (!window.confirm(`Закрыть обращение «${ticket.subject}»? Если позже понадобится — создайте новое.`)) return;
    try {
      await api.resolveSupportTicket(ticket.id);
      notify.success('Обращение закрыто');
      load();
    } catch (err) {
      notify.error(err.message || 'Не удалось закрыть обращение');
    }
  };

  if (!currentUser) return null;

  const openCount = (tickets || []).filter(t => t.status !== 'closed').length;
  const limitReached = openCount >= 3;

  return (
    <div className="page-container py-10">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Мои обращения</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            История ваших запросов в службу поддержки.
            {tickets !== null && (
              <span className="ml-2 text-slate-400">{openCount} из 3 открыто</span>
            )}
          </p>
        </div>
        <button
          onClick={() => setOpenModal(true)}
          disabled={limitReached}
          title={limitReached ? 'Достигнут лимит. Закройте одно из открытых обращений.' : undefined}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/15 transition-colors"
        >
          Новое обращение
        </button>
      </div>

      {limitReached && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
          Достигнут лимит — у вас 3 открытых обращения. Закройте одно из них (кнопка «Решено»), чтобы создать новое.
        </div>
      )}

      {tickets === null ? (
        <p className="text-sm text-slate-400">Загрузка…</p>
      ) : tickets.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
            <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
            </svg>
          </div>
          <h3 className="text-base font-bold text-slate-700 mb-2">У вас пока нет обращений</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Если возникла проблема или вопрос — напишите нам, и мы постараемся ответить как можно быстрее.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {tickets.map(t => {
            const sm = STATUS_META[t.status] || STATUS_META.open;
            return (
              <div key={t.id} className="card p-5 flex items-start gap-4 hover:shadow-md transition-shadow">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">#{t.id}</span>
                    <h3 className="text-base font-bold text-slate-900 truncate">{t.subject}</h3>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${sm.pill}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sm.dot}`} />
                      {sm.label}
                    </span>
                    {!!t.unreadFromAdmin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-200">
                        Новый ответ
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                      {CATEGORY_LABEL[t.category] || t.category}
                    </span>
                    <span>Приоритет: <span className="text-slate-700 font-semibold">{PRIORITY_META[t.priority] || t.priority}</span></span>
                    <span>· создан {new Date(t.createdAt).toLocaleString('ru')}</span>
                    {t.firstResponseAt && <span>· первый ответ {new Date(t.firstResponseAt).toLocaleString('ru')}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {t.status !== 'closed' && (
                    <button
                      onClick={() => handleResolve(t)}
                      className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider text-emerald-600 hover:bg-emerald-50 transition-colors"
                      title="Закрыть обращение — проблема решена"
                    >
                      Решено
                    </button>
                  )}
                  <button
                    onClick={() => navigate('/messenger', { state: { chatId: t.chatId } })}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider transition-colors"
                  >
                    Открыть
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SupportModal
        isOpen={openModal}
        onClose={() => setOpenModal(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
