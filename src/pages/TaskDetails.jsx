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
  const { tasks, currentUser, applyToTask, findOrCreateChatByTask, chats, users, assignTask } = useApp();
  const notify = useNotify();
  const [applyOpen, setApplyOpen] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [selectedMentor, setSelectedMentor] = useState('');
  const [mentorShare, setMentorShare] = useState(20);

  const mentors = users.filter(u => u.role === 'mentor');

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

  const handleChat = async (targetUserId) => {
    // If targetUserId is an event or undefined, pass null
    const actualTargetId = (typeof targetUserId === 'number' || typeof targetUserId === 'string' && !isNaN(targetUserId)) 
      ? targetUserId 
      : null;
    const chat = await findOrCreateChatByTask(task.id, actualTargetId);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  const handleAssign = async (studentId) => {
    setAssigning(studentId);
    const result = await assignTask(task.id, studentId, selectedMentor || null, selectedMentor ? mentorShare : 0);
    setAssigning(null);
    if (result.success) notify.success('Исполнитель успешно назначен!');
    else notify.error(result.error || 'Ошибка назначения.');
  };

  const isOwner = currentUser && task.companyId === currentUser.id;
  const hasChat = chats && chats.some(c => c.taskId === task.id);

  // Check if deadline is approaching
  const isDeadlineSoon = task.deadline && (() => {
    const diff = new Date(task.deadline) - new Date();
    return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000; // less than 7 days
  })();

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

        {/* Attachments */}
        {task.attachments && task.attachments.length > 0 && (
          <div className="mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              Вложения ({task.attachments.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {task.attachments.map((file) => (
                <a
                  key={file.id}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl hover:border-indigo-400 hover:shadow-md transition-all group"
                >
                  <div className="p-2.5 bg-indigo-50 rounded-lg text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-semibold text-slate-700 truncate group-hover:text-indigo-600">{file.name}</p>
                    <p className="text-[10px] text-slate-400">Скачать {(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Откликов', value: task.applicants?.length || 0, icon: '👥' },
            { label: 'Категория', value: task.categoryName || '—', icon: '📂' },
            { label: 'Сложность', value: task.difficultyName || '—', icon: '⚡' },
            { label: 'Дедлайн', value: task.deadline ? new Date(task.deadline).toLocaleDateString('ru') : '—', icon: '📅' },
          ].map(({ label, value, icon }) => (
            <div key={label} className={`bg-slate-50 rounded-xl p-4 text-center ${label === 'Дедлайн' && isDeadlineSoon ? 'ring-2 ring-amber-300 bg-amber-50' : ''}`}>
              <span className="text-lg mb-1 block">{icon}</span>
              <p className="text-sm font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Budget display */}
        {task.budget && (
          <div className="mb-8 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                <span className="text-white text-lg">₽</span>
              </div>
              <div>
                <p className="text-2xl font-black text-emerald-700">{task.budget.toLocaleString('ru')} ₽</p>
                <p className="text-xs text-emerald-600">Бюджет задачи</p>
              </div>
            </div>
          </div>
        )}

        {/* Deadline warning */}
        {isDeadlineSoon && task.status !== 'Completed' && (
          <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2">
            <svg className="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <p className="text-sm text-amber-700 font-medium">Дедлайн приближается! До {new Date(task.deadline).toLocaleDateString('ru')} осталось менее 7 дней.</p>
          </div>
        )}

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
          {(hasChat || isOwner) && (
            <button onClick={() => handleChat()} className="btn-secondary">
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

      {/* Applicants Section for Owner */}
      {isOwner && task.status === 'Open' && (
        <div className="mt-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-1.5 h-6 bg-indigo-600 rounded-full" />
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Кандидаты на выполнение</h2>
            <span className="badge bg-indigo-600 text-white border-0">{task.applicants?.length || 0}</span>
          </div>

          {!task.applicants || task.applicants.length === 0 ? (
            <div className="card p-12 text-center bg-slate-50 border-dashed border-2">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <p className="text-slate-500 font-bold">Откликов пока нет</p>
              <p className="text-slate-400 text-sm mt-1">Как только студенты откликнутся, они появятся здесь</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {task.applicants.map((app) => {
                const applicant = users.find(u => u.id === app.userId);
                if (!applicant) return null;
                return (
                  <div key={app.userId} className="card p-6 border-slate-100 hover:shadow-xl transition-all group overflow-hidden relative">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                       <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-indigo-200">
                             {applicant.name?.charAt(0)}
                          </div>
                          <div>
                             <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{applicant.name}</h3>
                             <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                                <span>{applicant.level || 'Начинающий 1'}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300" />
                                <span className="text-indigo-600">{applicant.experience || 0} XP</span>
                             </div>
                          </div>
                       </div>
                       
                       <div className="flex items-center gap-3">
                          <button 
                            onClick={() => navigate(`/student/${applicant.id}`)}
                            className="px-6 py-3 bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                          >
                             Профиль
                          </button>
                          <button 
                            onClick={() => handleChat(app.userId)}
                            className="px-6 py-3 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                          >
                             Написать
                          </button>
                          <button 
                            onClick={() => handleAssign(applicant.id)}
                            disabled={assigning === applicant.id}
                            className="px-8 py-3 bg-slate-900 text-white hover:bg-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-200 disabled:opacity-50"
                          >
                             {assigning === applicant.id ? 'Назначаю...' : 'Назначить'}
                          </button>
                       </div>
                    </div>

                    {/* Proposal Details */}
                    {(app.aboutMe || app.approach) && (
                      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">О кандидате</span>
                           <p className="text-xs text-slate-700 leading-relaxed line-clamp-3 italic">"{app.aboutMe}"</p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 block">Предложенный подход</span>
                           <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">"{app.approach}"</p>
                        </div>
                      </div>
                    )}

                    {/* Mentor Assignment (Expanded) */}
                    <div className="mt-6 pt-6 border-t border-slate-100">
                       <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div className="flex-1">
                             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Сопровождение ментора (опционально)</span>
                             <div className="flex items-center gap-4">
                                <select 
                                   className="input-field py-2 text-xs font-bold bg-white" 
                                   value={selectedMentor} 
                                   onChange={e => setSelectedMentor(e.target.value)}
                                >
                                   <option value="">Без ментора (самостоятельно)</option>
                                   {mentors.map(m => (
                                     <option key={m.id} value={m.id}>{m.name} // {m.expertise || 'General'}</option>
                                   ))}
                                </select>
                                {selectedMentor && (
                                   <div className="flex items-center gap-4 bg-indigo-50 px-4 py-2 rounded-xl border border-indigo-100">
                                      <input 
                                         type="range" 
                                         min="5" max="50" step="5"
                                         className="w-24 accent-indigo-600"
                                         value={mentorShare}
                                         onChange={e => setMentorShare(parseInt(e.target.value))}
                                      />
                                      <span className="text-xs font-black text-indigo-700 w-16">{mentorShare}% доля</span>
                                   </div>
                                )}
                             </div>
                          </div>
                          {selectedMentor && (
                             <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl max-w-sm">
                                <p className="text-[10px] text-amber-700 font-bold leading-relaxed">
                                   Ментор получит {(task.budget * mentorShare / 100).toLocaleString('ru')} ₽ за кураторство этой задачи.
                                </p>
                             </div>
                          )}
                       </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ApplyModal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        task={task}
        onSubmit={handleApplySubmit}
      />
    </div>
  );
}
