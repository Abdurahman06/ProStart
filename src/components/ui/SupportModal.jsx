import { useState, useMemo } from 'react';
import Modal from './Modal';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { useNotify } from '../../context/NotificationContext';

const CATEGORIES = [
  { value: 'account',   label: 'Аккаунт и вход' },
  { value: 'payment',   label: 'Платежи и баланс' },
  { value: 'task',      label: 'Задачи и отклики' },
  { value: 'technical', label: 'Технические проблемы' },
  { value: 'other',     label: 'Другое' },
];

const PRIORITIES = [
  { value: 'low',    label: 'Низкий' },
  { value: 'normal', label: 'Обычный' },
  { value: 'high',   label: 'Высокий' },
  { value: 'urgent', label: 'Срочный' },
];

export default function SupportModal({ isOpen, onClose, onCreated }) {
  const notify = useNotify();
  const { tasks, currentUser } = useApp();
  const [subject, setSubject]     = useState('');
  const [category, setCategory]   = useState('other');
  const [priority, setPriority]   = useState('normal');
  const [message, setMessage]     = useState('');
  const [relatedTaskId, setRelatedTaskId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Build list of tasks the user participates in.
  const myTasks = useMemo(() => {
    if (!currentUser) return [];
    const uid = currentUser.id;
    return (tasks || []).filter(t => {
      if (t.companyId === uid) return true;
      if (t.assignedTo === uid) return true;
      if (t.mentorId === uid) return true;
      const apps = t.applicants || [];
      return apps.some(a => a.userId === uid);
    });
  }, [tasks, currentUser]);

  const reset = () => {
    setSubject(''); setCategory('other'); setPriority('normal'); setMessage(''); setRelatedTaskId('');
  };

  const handleClose = () => {
    if (submitting) return;
    onClose?.();
    reset();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const s = subject.trim();
    const m = message.trim();
    if (s.length < 3)  return notify.error('Тема: минимум 3 символа.');
    if (s.length > 200) return notify.error('Тема: максимум 200 символов.');
    if (m.length < 1)  return notify.error('Опишите проблему.');
    if (m.length > 4000) return notify.error('Сообщение: максимум 4000 символов.');

    setSubmitting(true);
    try {
      const ticket = await api.createSupportTicket({
        subject: s,
        category,
        priority,
        message: m,
        relatedTaskId: relatedTaskId ? parseInt(relatedTaskId) : null,
      });
      notify.success('Обращение отправлено. Мы ответим как можно скорее.');
      onCreated?.(ticket);
      reset();
      onClose?.();
    } catch (err) {
      notify.error(err.message || 'Не удалось создать обращение.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Обращение в поддержку" maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Тема</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Кратко опишите суть проблемы"
            maxLength={200}
            disabled={submitting}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Категория</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={submitting}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
            >
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Приоритет</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              disabled={submitting}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
            >
              {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
        </div>

        {myTasks.length > 0 && (
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">
              Связанная задача (необязательно)
            </label>
            <select
              value={relatedTaskId}
              onChange={(e) => setRelatedTaskId(e.target.value)}
              disabled={submitting}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
            >
              <option value="">— Не связано с задачей —</option>
              {myTasks.map(t => (
                <option key={t.id} value={t.id}>
                  #{t.id} — {t.title}{t.companyName ? ` · ${t.companyName}` : ''}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
              Если жалоба касается конкретной задачи — выберите её. Это поможет администратору быстро понять контекст.
            </p>
          </div>
        )}

        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Описание</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            placeholder="Опишите подробно: что произошло, какие шаги предпринимали, что ожидали увидеть."
            maxLength={4000}
            disabled={submitting}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors resize-y"
          />
          <p className="text-[10px] text-slate-400 mt-1.5">{message.length} / 4000</p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/15 transition-colors"
          >
            {submitting ? 'Отправка…' : 'Отправить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export { CATEGORIES as SUPPORT_CATEGORIES, PRIORITIES as SUPPORT_PRIORITIES };
