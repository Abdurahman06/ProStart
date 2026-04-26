import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { isUserApplicant, getAllowedDifficulties, getDifficultyLabel, calculateStudentLevel } from '../lib/db';
import { useNotify } from '../context/NotificationContext';
import { TaskCardSkeleton } from '../components/ui/Skeleton';
import ApplyModal from '../components/ui/ApplyModal';

const difficultyColors = {
  'Начальный': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Элементарный': 'bg-sky-50 text-sky-700 border-sky-200',
  'Базовый': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Средний': 'bg-amber-50 text-amber-700 border-amber-200',
  'Повышенный': 'bg-orange-50 text-orange-700 border-orange-200',
  'Высокий': 'bg-rose-50 text-rose-700 border-rose-200',
  'Сложный': 'bg-red-50 text-red-700 border-red-200',
  'Экспертный': 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
};

const PARENT_ICONS = {
  code: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>,
  palette: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>,
  megaphone: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>,
  edit: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
  video: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>,
  chart: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
  briefcase: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.193 23.193 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
  globe: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>,
  cpu: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>,
  book: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'oldest', label: 'Сначала старые' },
  { value: 'budget_high', label: 'Бюджет ↓' },
  { value: 'budget_low', label: 'Бюджет ↑' },
  { value: 'deadline', label: 'По дедлайну' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Все статусы' },
  { value: 'Open', label: 'Открытые' },
  { value: 'In Progress', label: 'В работе' },
  { value: 'Completed', label: 'Завершённые' },
];

const BUDGET_RANGES = [
  { value: '', label: 'Любой бюджет' },
  { value: '0-5000', label: 'До 5 000 ₽' },
  { value: '5000-15000', label: '5 000 — 15 000 ₽' },
  { value: '15000-50000', label: '15 000 — 50 000 ₽' },
  { value: '50000-999999', label: 'От 50 000 ₽' },
];

// ─── Task Card ────────────────────────────────────────────────
function TaskCard({ task, currentUser, chats, onApply, onChat }) {
  const navigate = useNavigate();
  const isApplicant = currentUser && isUserApplicant(task, currentUser.id);
  const isAssigned = currentUser && task.assignedTo === currentUser.id;

  // Student can chat with the company only after the company has replied.
  const taskChatWithCompany = currentUser && chats?.find(c =>
    c.taskId === task.id &&
    c.participants?.includes(currentUser.id) &&
    c.participants?.includes(task.companyId)
  );
  const companyHasReplied = !!taskChatWithCompany?.messages?.some(m => m.senderId === task.companyId);
  const canChat = isAssigned || (currentUser?.role !== 'student') || companyHasReplied;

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
            <span className="badge bg-indigo-50 text-indigo-700 border border-indigo-200">
              {task.categoryName}
            </span>
          )}
        </div>
      </div>

      <p className="text-slate-500 text-sm line-clamp-2 mb-4">{task.description}</p>

      {/* Budget & Deadline row */}
      {(task.budget || task.deadline) && (
        <div className="flex items-center gap-3 mb-3 text-xs">
          {task.budget && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
              ₽ {task.budget.toLocaleString('ru')}
            </span>
          )}
          {task.deadline && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-medium border border-amber-200">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              до {new Date(task.deadline).toLocaleDateString('ru')}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {task.applicants?.length || 0} откликов
          <span className="mx-1">·</span>
          <span className={statusColor}>{statusLabel}</span>
        </div>

        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          {(isApplicant || isAssigned) && canChat && (
            <button onClick={() => onChat(task.id)} className="btn-secondary text-xs px-3 py-1.5">Чат</button>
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
            <button onClick={() => navigate('/login')} className="btn-primary text-xs px-3 py-1.5">Войти</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Collapsible Category Section ─────────────────────────────
function CategoryGroup({ parent, selectedIds, onToggle, taskCounts }) {
  const [open, setOpen] = useState(false);
  const isParentSelected = selectedIds.includes(parent.id);
  const hasActiveChild = parent.children?.some(c => selectedIds.includes(c.id));
  const parentCount = taskCounts[parent.id] || 0;
  const totalCount = parentCount + (parent.children?.reduce((sum, c) => sum + (taskCounts[c.id] || 0), 0) || 0);

  return (
    <div className="mb-1">
      <div
        className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all flex items-center gap-2.5 group cursor-pointer ${
          isParentSelected ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
        }`}
        onClick={() => onToggle(parent.id)}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onToggle(parent.id)}
      >
        <span className={`shrink-0 transition-colors ${isParentSelected ? 'text-indigo-500' : 'text-slate-400'}`}>
          {PARENT_ICONS[parent.icon] || PARENT_ICONS.code}
        </span>
        <span className="truncate flex-1">{parent.name}</span>
        {totalCount > 0 && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded-md shrink-0 font-bold ${isParentSelected ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-400'}`}>
            {totalCount}
          </span>
        )}
        {parent.children?.length > 0 && (
          <span
            onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
            className="p-0.5 shrink-0 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); setOpen(!open); } }}
          >
            <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${open || hasActiveChild ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </span>
        )}
      </div>

      {/* Subcategories */}
      {(open || hasActiveChild) && parent.children?.length > 0 && (
        <div className="ml-6 mt-0.5 pl-3 border-l-2 border-slate-100 space-y-0.5">
          {parent.children.map(child => {
            const childCount = taskCounts[child.id] || 0;
            const isSelected = selectedIds.includes(child.id);
            return (
              <button
                key={child.id}
                onClick={() => onToggle(child.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all flex items-center justify-between ${
                  isSelected ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <span className="truncate">{child.name}</span>
                {childCount > 0 && (
                  <span className={`text-[10px] ml-2 shrink-0 ${isSelected ? 'text-indigo-500' : 'text-slate-300'}`}>{childCount}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Active Filter Tags ───────────────────────────────────────
function FilterTags({ filters, categoryTree, onRemoveCategory, onClearSearch, onClearDifficulty, onClearStatus, onClearBudget, onClearAll }) {
  const tags = [];

  if (filters.search) tags.push({ key: 'search', label: `«${filters.search}»`, onRemove: onClearSearch });
  
  filters.categoryIds.forEach(id => {
    const flat = categoryTree.flatMap(p => [p, ...(p.children || [])]);
    const cat = flat.find(c => c.id === id);
    if (cat) tags.push({ key: `cat-${id}`, label: cat.name, onRemove: () => onRemoveCategory(id) });
  });

  if (filters.difficultyId) {
    const names = { 
      '1': 'Начальный', '2': 'Элементарный', '3': 'Базовый', '4': 'Средний', 
      '5': 'Повышенный', '6': 'Высокий', '7': 'Сложный', '8': 'Экспертный' 
    };
    tags.push({ key: 'diff', label: names[filters.difficultyId] || 'Сложность', onRemove: onClearDifficulty });
  }
  if (filters.status) {
    const names = { 'Open': 'Открытые', 'In Progress': 'В работе', 'Completed': 'Завершённые' };
    tags.push({ key: 'status', label: names[filters.status], onRemove: onClearStatus });
  }
  if (filters.budgetRange) {
    const r = BUDGET_RANGES.find(b => b.value === filters.budgetRange);
    if (r) tags.push({ key: 'budget', label: r.label, onRemove: onClearBudget });
  }

  if (tags.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap mb-5">
      <span className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Фильтры:</span>
      {tags.map(t => (
        <button
          key={t.key}
          onClick={t.onRemove}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200 hover:bg-indigo-100 transition-colors group"
        >
          {t.label}
          <svg className="w-3 h-3 text-indigo-400 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      ))}
      {tags.length > 1 && (
        <button onClick={onClearAll} className="text-xs text-slate-400 hover:text-rose-500 transition-colors font-medium ml-1">
          Сбросить все
        </button>
      )}
    </div>
  );
}

// ─── Main Catalog ─────────────────────────────────────────────
export default function Catalog() {
  const { tasks, currentUser, chats, applyToTask, findOrCreateChatByTask, loading } = useApp();
  const notify = useNotify();
  const navigate = useNavigate();

  // Filters state
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState([]);
  const [difficultyId, setDifficultyId] = useState('');
  const [status, setStatus] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Data
  const [applyTaskId, setApplyTaskId] = useState(null);
  const [categoryTree, setCategoryTree] = useState([]);
  const [difficulties, setDifficulties] = useState([]);

  useEffect(() => {
    api.getCategories().then(data => {
      setCategoryTree(data.tree || data);
    }).catch(() => {});
    api.getDifficulties().then(setDifficulties).catch(() => {});
  }, []);

  // Rank filtering
  const studentLevel = currentUser?.role === 'student' ? calculateStudentLevel(currentUser.experience) : null;
  const allowedDiffs = getAllowedDifficulties(studentLevel);
  const diffLabel = getDifficultyLabel(studentLevel);

  // Task counts per category
  const taskCounts = useMemo(() => {
    const counts = {};
    tasks.forEach(t => {
      if (t.categoryId) counts[t.categoryId] = (counts[t.categoryId] || 0) + 1;
    });
    return counts;
  }, [tasks]);

  // Build set of selected category IDs (including children of selected parent)
  const expandedCategoryIds = useMemo(() => {
    const ids = new Set(categoryIds);
    // If a parent is selected, include all its children
    categoryIds.forEach(id => {
      const parent = categoryTree.find(p => p.id === id);
      if (parent?.children) parent.children.forEach(c => ids.add(c.id));
    });
    return ids;
  }, [categoryIds, categoryTree]);

  // Main filter + sort
  const filtered = useMemo(() => {
    let result = tasks.filter(t => {
      // Search: title + description + company
      const q = search.toLowerCase();
      const matchSearch = !search ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.companyName && t.companyName.toLowerCase().includes(q));

      // Category
      const matchCat = expandedCategoryIds.size === 0 || (t.categoryId && expandedCategoryIds.has(t.categoryId));

      // Difficulty - manual filter
      const matchDiffManual = !difficultyId || t.difficultyId === parseInt(difficultyId);

      // Difficulty - rank-based auto-filter
      const matchDiffRank = !studentLevel || !t.difficultyId || allowedDiffs.includes(t.difficultyId);

      // Status
      const matchStatus = !status || t.status === status;

      // Budget range
      let matchBudget = true;
      if (budgetRange) {
        const [min, max] = budgetRange.split('-').map(Number);
        if (!t.budget) matchBudget = false;
        else matchBudget = t.budget >= min && t.budget <= max;
      }

      return matchSearch && matchCat && matchDiffManual && matchDiffRank && matchStatus && matchBudget;
    });

    // Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case 'oldest': return (a.id || 0) - (b.id || 0);
        case 'budget_high': return (b.budget || 0) - (a.budget || 0);
        case 'budget_low': return (a.budget || 0) - (b.budget || 0);
        case 'deadline':
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return new Date(a.deadline) - new Date(b.deadline);
        default: return (b.id || 0) - (a.id || 0); // newest
      }
    });

    return result;
  }, [tasks, search, expandedCategoryIds, difficultyId, studentLevel, allowedDiffs, status, budgetRange, sortBy]);

  const activeFilters = [search, categoryIds.length, difficultyId, status, budgetRange].filter(Boolean).length;

  // Handlers
  const toggleCategory = useCallback((id) => {
    setCategoryIds(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  }, []);

  const clearAll = () => {
    setSearch('');
    setCategoryIds([]);
    setDifficultyId('');
    setStatus('');
    setBudgetRange('');
    setSortBy('newest');
  };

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

  // ─── Filter Sidebar Content ─────────────────────────────────
  const FilterContent = () => (
    <>
      <h2 className="text-lg font-bold text-slate-800 mb-5 flex items-center gap-2">
        <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        Фильтры
        {activeFilters > 0 && (
          <span className="ml-auto text-xs bg-indigo-500 text-white px-2 py-0.5 rounded-full font-bold">
            {activeFilters}
          </span>
        )}
      </h2>

      {/* Search */}
      <div className="form-group">
        <label className="form-label text-[10px] uppercase tracking-widest text-slate-400 font-bold">Поиск</label>
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            className="input-field pl-10 text-sm"
            placeholder="Задача, навык, компания..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>
      </div>

      {/* Categories Tree */}
      <div className="form-group">
        <label className="form-label text-[10px] uppercase tracking-widest text-slate-400 font-bold">Направление</label>
        <div className="space-y-0.5 max-h-[320px] overflow-y-auto pr-1 scrollbar-thin">
          <button
            onClick={() => setCategoryIds([])}
            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all font-medium ${
              categoryIds.length === 0
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Все направления
          </button>
          {categoryTree.map(parent => (
            <CategoryGroup
              key={parent.id}
              parent={parent}
              selectedIds={categoryIds}
              onToggle={toggleCategory}
              taskCounts={taskCounts}
            />
          ))}
        </div>
      </div>

      {/* Difficulty - only for companies/mentors or if user wants to see all, but for students we default to rank-based */}
      {!studentLevel && (
        <div className="form-group">
          <label className="form-label text-[10px] uppercase tracking-widest text-slate-400 font-bold">Сложность</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => setDifficultyId('')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                !difficultyId ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              Все
            </button>
            {difficulties.map(d => {
              const isActive = difficultyId === String(d.id);
              const colors = {
                1: 'bg-emerald-500 text-white',
                2: 'bg-sky-500 text-white',
                3: 'bg-indigo-500 text-white',
                4: 'bg-amber-500 text-white',
                5: 'bg-orange-500 text-white',
                6: 'bg-rose-500 text-white',
                7: 'bg-red-500 text-white',
                8: 'bg-fuchsia-500 text-white',
              };
              return (
                <button
                  key={d.id}
                  onClick={() => setDifficultyId(isActive ? '' : String(d.id))}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive ? (colors[d.id] || 'bg-indigo-500 text-white') : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Status */}
      <div className="form-group">
        <label className="form-label text-[10px] uppercase tracking-widest text-slate-400 font-bold">Статус</label>
        <select
          className="input-field text-sm"
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Budget Range */}
      <div className="form-group">
        <label className="form-label text-[10px] uppercase tracking-widest text-slate-400 font-bold">Бюджет</label>
        <select
          className="input-field text-sm"
          value={budgetRange}
          onChange={e => setBudgetRange(e.target.value)}
        >
          {BUDGET_RANGES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Rank info */}
      {studentLevel && diffLabel && (
        <div className="p-3 rounded-xl bg-violet-50 border border-violet-100">
          <div className="flex items-center gap-2 mb-1.5">
            <svg className="w-4 h-4 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="text-xs font-bold text-violet-700 uppercase tracking-wide">Ваш ранг</span>
          </div>
          <p className="text-sm font-semibold text-violet-800">{studentLevel}</p>
          <p className="text-xs text-violet-600 mt-1">Доступные задачи: {diffLabel}</p>
        </div>
      )}

      {/* Reset */}
      {activeFilters > 0 && (
        <button
          onClick={clearAll}
          className="btn-ghost w-full text-sm text-slate-500 mt-2 flex items-center justify-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          Сбросить всё
        </button>
      )}

      {currentUser?.role !== 'mentor' && (
        <div className="mt-5 pt-5 border-t border-slate-100">
          <button onClick={() => navigate('/mentors')} className="btn-secondary w-full text-sm">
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
        <aside className="w-80 shrink-0 hidden lg:block">
          <div className="card p-5 sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto">
            <FilterContent />
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Биржа задач</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {studentLevel
                  ? `Задачи для вашего ранга: ${diffLabel}`
                  : 'Найдите задачу для своего портфолио'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Sort */}
              <select
                className="hidden md:block text-xs font-bold text-slate-500 bg-slate-100 border-0 rounded-full px-4 py-2 focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
              >
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>

              <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full font-bold">
                {filtered.length} задач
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
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {activeFilters}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Active Filter Tags */}
          <FilterTags
            filters={{ search, categoryIds, difficultyId, status, budgetRange }}
            categoryTree={categoryTree}
            onRemoveCategory={(id) => setCategoryIds(prev => prev.filter(c => c !== id))}
            onClearSearch={() => setSearch('')}
            onClearDifficulty={() => setDifficultyId('')}
            onClearStatus={() => setStatus('')}
            onClearBudget={() => setBudgetRange('')}
            onClearAll={clearAll}
          />

          {/* Mobile sort */}
          <div className="flex items-center justify-between mb-4 md:hidden">
            <select
              className="text-xs font-bold text-slate-500 bg-slate-100 border-0 rounded-full px-3 py-1.5 focus:ring-2 focus:ring-indigo-500/30"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Mobile Filters */}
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
                {activeFilters > 0
                  ? 'Попробуйте изменить или сбросить фильтры'
                  : studentLevel
                    ? 'Для вашего ранга пока нет подходящих задач'
                    : 'Пока нет доступных задач'}
              </p>
              {activeFilters > 0 && (
                <button onClick={clearAll} className="btn-secondary text-sm px-5 py-2">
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
                  chats={chats}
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
