import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { isUserApplicant, getAllowedDifficulties, getDifficultyLabel } from '../lib/db';
import { useNotify } from '../context/NotificationContext';
import { TaskCardSkeleton } from '../components/ui/Skeleton';
import ApplyModal from '../components/ui/ApplyModal';

const difficultyColors = {
  'Легчайший': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Легкий': 'bg-sky-50 text-sky-700 border-sky-200',
  'Средний': 'bg-amber-50 text-amber-700 border-amber-200',
  'Сложный': 'bg-red-50 text-red-700 border-red-200',
};

const CATEGORY_ICONS = {
  'Веб-разработка': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
  ),
  'Мобильная разработка': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
  ),
  'Дизайн': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
  ),
  'Маркетинг и реклама': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
  ),
  'Копирайтинг и тексты': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
  ),
  'Анализ данных': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
  ),
  'Тестирование (QA)': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  ),
  'Видео и анимация': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
  ),
  'SMM и соцсети': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" /></svg>
  ),
  'Переводы': (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
  ),
};

function TaskCard({ task, currentUser, onApply, onChat }) {
  const navigate = useNavigate();
  const isApplicant = currentUser && isUserApplicant(task, currentUser.id);
  const isAssigned = currentUser && task.assignedTo === currentUser.id;

  const statusLabel = task.status === 'Completed' ? 'Завершена' : task.status === 'In Progress' ? 'В работе' : 'Открыта';
  const statusColor = task.status === 'Completed' ? 'text-slate-400' : task.status === 'In Progress' ? 'text-blue-500' : 'text-emerald-500';

  return (
    <div
      className="card p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
      onClick={() => navigate(`/task/${task.id}`)}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">
            {task.title}
          </h3>
          <p className="text-sm text-slate-500 font-medium mt-0.5">{task.companyName}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          {task.difficultyName && (
            <span className={`badge border ${difficultyColors[task.difficultyName] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
              {task.difficultyName}
            </span>
          )}
          {task.categoryName && (
            <span className="badge bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5">
              {CATEGORY_ICONS[task.categoryName] || null}
              {task.categoryName}
            </span>
          )}
        </div>
      </div>

      <p className="text-slate-500 text-sm line-clamp-2 mb-4">{task.description}</p>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {task.applicants?.length || 0} откликов
          <span className="mx-1">·</span>
          <span className={statusColor}>{statusLabel}</span>
        </div>

        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          {(isApplicant || isAssigned) && (
            <button onClick={() => onChat(task.id)} className="btn-secondary text-xs px-3 py-1.5">
              Чат
            </button>
          )}
          {currentUser?.role === 'student' && task.status === 'Open' && (
            <button
              onClick={() => onApply(task.id)}
              disabled={isApplicant}
              className={isApplicant ? 'btn-ghost text-xs px-3 py-1.5 text-slate-400' : 'btn-primary text-xs px-3 py-1.5'}
            >
              {isApplicant ? '✓ Откликнулся' : 'Откликнуться'}
            </button>
          )}
          {!currentUser && (
            <button onClick={() => navigate('/login')} className="btn-primary text-xs px-3 py-1.5">
              Войти для отклика
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Catalog() {
  const { tasks, currentUser, applyToTask, findOrCreateChatByTask, loading } = useApp();
  const notify = useNotify();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [applyTaskId, setApplyTaskId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  // Rank-based difficulty filtering for students
  const studentLevel = currentUser?.role === 'student' ? currentUser.level : null;
  const allowedDifficulties = getAllowedDifficulties(studentLevel);
  const difficultyLabel = getDifficultyLabel(studentLevel);

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      const matchSearch = !search ||
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase());
      const matchCat = !categoryId || t.categoryId === parseInt(categoryId);
      // Auto-filter by rank for students
      const matchDiff = !studentLevel || !t.difficultyId || allowedDifficulties.includes(t.difficultyId);
      return matchSearch && matchCat && matchDiff;
    });
  }, [tasks, search, categoryId, studentLevel, allowedDifficulties]);

  const activeFilters = [search, categoryId].filter(Boolean).length;

  const handleApply = (taskId) => {
    if (!currentUser) { navigate('/login'); return; }
    setApplyTaskId(taskId);
  };

  const handleApplySubmit = async (proposal) => {
    const result = await applyToTask(applyTaskId, proposal);
    setApplyTaskId(null);
    if (result.success) notify.success('Вы успешно откликнулись на задачу!');
    else notify.error(result.error || 'Ошибка при отклике.');
  };

  const handleChat = async (taskId) => {
    const chat = await findOrCreateChatByTask(taskId);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  const clearFilters = () => {
    setSearch('');
    setCategoryId('');
  };

  const FilterContent = () => (
    <>
      <h2 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
        <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        Фильтры
        {activeFilters > 0 && (
          <span className="ml-auto text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full font-semibold">
            {activeFilters}
          </span>
        )}
      </h2>

      {/* Search */}
      <div className="form-group">
        <label className="form-label text-xs uppercase tracking-wide text-slate-400">Поиск</label>
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            className="input-field pl-10 text-sm"
            placeholder="Ключевое слово..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category */}
      <div className="form-group">
        <label className="form-label text-xs uppercase tracking-wide text-slate-400">Категория</label>
        <div className="space-y-1">
          <button
            onClick={() => setCategoryId('')}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${
              !categoryId
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Все категории
          </button>
          {categories.map(c => {
            const count = tasks.filter(t => t.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setCategoryId(categoryId === String(c.id) ? '' : String(c.id))}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all flex items-center gap-2 ${
                  categoryId === String(c.id)
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-slate-400 shrink-0">{CATEGORY_ICONS[c.name] || null}</span>
                <span className="truncate">{c.name}</span>
                {count > 0 && (
                  <span className="ml-auto text-xs text-slate-400 shrink-0">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rank-based difficulty info for students */}
      {studentLevel && difficultyLabel && (
        <div className="p-3 rounded-xl bg-violet-50 border border-violet-100">
          <div className="flex items-center gap-2 mb-1.5">
            <svg className="w-4 h-4 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="text-xs font-bold text-violet-700 uppercase tracking-wide">Ваш ранг</span>
          </div>
          <p className="text-sm font-semibold text-violet-800">{studentLevel}</p>
          <p className="text-xs text-violet-600 mt-1">Доступные задачи: {difficultyLabel}</p>
        </div>
      )}

      {activeFilters > 0 && (
        <button
          onClick={clearFilters}
          className="btn-ghost w-full text-sm text-slate-500 mt-2 flex items-center justify-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Сбросить фильтры
        </button>
      )}

      {currentUser?.role !== 'mentor' && (
        <div className="mt-5 pt-5 border-t border-slate-100">
          <button
            onClick={() => navigate('/mentors')}
            className="btn-secondary w-full text-sm"
          >
            Найти ментора
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className="page-container py-8">
      <div className="flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="w-72 shrink-0 hidden lg:block">
          <div className="card p-5 sticky top-24">
            <FilterContent />
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Биржа задач</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {studentLevel
                  ? `Задачи для вашего ранга: ${difficultyLabel}`
                  : 'Найдите задачу для своего портфолио'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                {filtered.length} {filtered.length === 1 ? 'задача' : 'задач'}
              </span>
              {/* Mobile filter button */}
              <button
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                className="lg:hidden btn-secondary px-3 py-2 relative"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                {activeFilters > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-500 text-white text-[10px] rounded-full flex items-center justify-center">
                    {activeFilters}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Filters (dropdown) */}
          {showMobileFilters && (
            <div className="lg:hidden card p-5 mb-6 animate-fade-in">
              <FilterContent />
            </div>
          )}

          {/* Task list */}
          {loading ? (
            <div className="flex flex-col gap-4">
              <TaskCardSkeleton />
              <TaskCardSkeleton />
              <TaskCardSkeleton />
            </div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Задач не найдено</h3>
              <p className="text-slate-400 text-sm mb-4">
                {studentLevel
                  ? 'Для вашего ранга пока нет подходящих задач'
                  : 'Попробуйте изменить параметры поиска'}
              </p>
              {activeFilters > 0 && (
                <button onClick={clearFilters} className="btn-secondary text-sm px-5 py-2">
                  Сбросить фильтры
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filtered.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  currentUser={currentUser}
                  onApply={handleApply}
                  onChat={handleChat}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ApplyModal
        isOpen={!!applyTaskId}
        onClose={() => setApplyTaskId(null)}
        task={tasks.find(t => t.id === applyTaskId) || null}
        onSubmit={handleApplySubmit}
      />
    </div>
  );
}
