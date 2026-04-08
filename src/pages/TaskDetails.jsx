import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import { isUserApplicant } from '../lib/db';
import ApplyModal from '../components/ui/ApplyModal';
import { useState } from 'react';

const difficultyColors = {
  'Легчайший': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Легкий': 'bg-sky-50 text-sky-700 border-sky-200',
  'Средний': 'bg-amber-50 text-amber-700 border-amber-200',
  'Сложный': 'bg-red-50 text-red-700 border-red-200',
};

export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, currentUser, applyToTask, findOrCreateChatByTask } = useApp();
  const notify = useNotify();
  const [applyOpen, setApplyOpen] = useState(false);

  const task = tasks.find(t => t.id === parseInt(id));

  if (!task) {
    return (
      <div className="page-container py-16 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
          <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-700 mb-2">Задача не найдена</h2>
        <p className="text-slate-400 mb-6">Возможно, она была удалена или вы перешли по неверной ссылке.</p>
        <button onClick={() => navigate('/catalog')} className="btn-primary">
          Вернуться в каталог
        </button>
      </div>
    );
  }

  const isApplicant = currentUser && isUserApplicant(task, currentUser.id);
  const isAssigned = currentUser && task.assignedTo === currentUser.id;
  const statusLabel = task.status === 'Completed' ? 'Завершена' : task.status === 'In Progress' ? 'В работе' : 'Открыта';
  const statusBadge = task.status === 'Completed' ? 'badge-status-open opacity-60' : task.status === 'In Progress' ? 'badge-status-progress' : 'badge-status-open';

  const handleApply = () => {
    if (!currentUser) { navigate('/login'); return; }
    setApplyOpen(true);
  };

  const handleApplySubmit = async (proposal) => {
    const result = await applyToTask(task.id, proposal);
    setApplyOpen(false);
    if (result.success) notify.success('Вы успешно откликнулись!');
    else notify.error(result.error || 'Ошибка.');
  };

  const handleChat = async () => {
    const chat = await findOrCreateChatByTask(task.id);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  return (
    <div className="page-container py-8 max-w-4xl">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="btn-ghost mb-6 text-sm">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Назад
      </button>

      <div className="card p-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2 mb-4">
            {task.categoryName && (
              <span className="badge bg-indigo-50 text-indigo-700 border border-indigo-200">{task.categoryName}</span>
            )}
            {task.difficultyName && (
              <span className={`badge border ${difficultyColors[task.difficultyName] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                {task.difficultyName}
              </span>
            )}
            <span className={`badge ${statusBadge}`}>{statusLabel}</span>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800 mb-3">{task.title}</h1>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">{task.companyName?.charAt(0)}</span>
            </div>
            <p className="font-semibold text-slate-600">{task.companyName}</p>
          </div>
        </div>

        <hr className="border-slate-100 mb-6" />

        {/* Description */}
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 mb-3">Описание задачи</h2>
          <p className="text-slate-600 leading-relaxed text-base whitespace-pre-line">{task.description}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Откликов', value: task.applicants?.length || 0 },
            { label: 'Категория', value: task.categoryName || '—' },
            { label: 'Сложность', value: task.difficultyName || '—' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-slate-50 rounded-xl p-4 text-center">
              <p className="text-lg font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          {currentUser?.role === 'student' && task.status === 'Open' && (
            <>
              {isApplicant ? (
                <button disabled className="btn-secondary opacity-60">
                  ✓ Вы уже откликнулись
                </button>
              ) : (
                <button onClick={handleApply} className="btn-primary">
                  Откликнуться на задачу
                </button>
              )}
            </>
          )}
          {isAssigned && task.status === 'In Progress' && (
            <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-50 text-blue-700 font-bold text-sm border border-blue-200">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Вы назначены исполнителем
            </span>
          )}
          {(isApplicant || isAssigned) && (
            <button onClick={handleChat} className="btn-secondary">
              Открыть чат
            </button>
          )}
          {!currentUser && (
            <button onClick={() => navigate('/login')} className="btn-primary">
              Войти для отклика
            </button>
          )}
        </div>
      </div>

      <ApplyModal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        task={task}
        onSubmit={handleApplySubmit}
      />
    </div>
  );
}
