import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import { calculateStudentLevel, getRoleName, getApplicantIds, getApplicantEntry } from '../lib/db';
import { api } from '../lib/api';
import Modal from '../components/ui/Modal';

const avatarGradient = { student: 'from-indigo-400 to-violet-500', mentor: 'from-teal-400 to-cyan-500', company: 'from-amber-400 to-orange-500' };

const statusConfig = {
  'Open': { label: 'Открыта', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  'In Progress': { label: 'В работе', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  'Completed': { label: 'Завершена', badge: 'bg-slate-50 text-slate-500 border-slate-200', dot: 'bg-slate-400' },
};

// ─── Edit Profile Form ────────────────────────────────────────
function EditProfileForm({ currentUser, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: currentUser.name,
    email: currentUser.email,
    expertise: currentUser.expertise || '',
    description: currentUser.description || '',
    website: currentUser.website || '',
    location: currentUser.location || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(currentUser.avatarUrl || '');
  const fileInputRef = useRef(null);
  const [error, setError] = useState('');
  const { updateProfile } = useApp();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Выберите изображение.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Максимальный размер — 2 МБ.'); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) { setError('Заполните обязательные поля.'); return; }
    const updates = { name: form.name.trim(), email: form.email.trim() };
    if (currentUser.role === 'mentor') updates.expertise = form.expertise;
    if (currentUser.role === 'company') {
      updates.description = form.description;
      updates.website = form.website;
      updates.location = form.location;
    }
    const result = await updateProfile(updates, avatarFile || undefined);
    if (result.success) onSave();
    else setError(result.error || 'Ошибка обновления.');
  };

  const gradient = avatarGradient[currentUser.role] || 'from-indigo-400 to-violet-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{error}</div>}
      <div className="flex flex-col items-center gap-2">
        <button type="button" onClick={() => fileInputRef.current?.click()} className="group relative">
          {avatarPreview ? (
            <img src={avatarPreview} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover shadow-lg" />
          ) : (
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
              <span className="text-white font-black text-3xl">{currentUser.name.charAt(0)}</span>
            </div>
          )}
          <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
        <span className="text-xs text-slate-400">Нажмите, чтобы изменить</span>
      </div>
      <div className="form-group">
        <label className="form-label">Имя / Название</label>
        <input className="input-field" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
      </div>
      <div className="form-group">
        <label className="form-label">Email</label>
        <input type="email" className="input-field" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
      </div>
      {currentUser.role === 'mentor' && (
        <div className="form-group">
          <label className="form-label">Экспертиза</label>
          <input className="input-field" value={form.expertise} onChange={e => setForm(f => ({ ...f, expertise: e.target.value }))} placeholder="Web Development" />
        </div>
      )}
      {currentUser.role === 'company' && (
        <>
          <div className="form-group">
            <label className="form-label">О компании</label>
            <textarea className="input-field h-24 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Расскажите о вашей компании..." />
          </div>
          <div className="form-group">
            <label className="form-label">Сайт</label>
            <input className="input-field" value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://example.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Город</label>
            <input className="input-field" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Москва" />
          </div>
        </>
      )}
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1">Сохранить</button>
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Отмена</button>
      </div>
    </form>
  );
}

// ─── Task Form (Fullscreen Modal) ─────────────────────────────
function TaskFormModal({ isOpen, onClose, initial, onSubmit, submitLabel }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    categoryId: initial?.categoryId || '',
    difficultyId: initial?.difficultyId || '',
  });
  const [categories, setCategories] = useState([]);
  const [difficulties, setDifficulties] = useState([]);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      api.getCategories().then(setCategories).catch(() => {});
      api.getDifficulties().then(setDifficulties).catch(() => {});
      setForm({
        title: initial?.title || '',
        description: initial?.description || '',
        categoryId: initial?.categoryId || '',
        difficultyId: initial?.difficultyId || '',
      });
      setAiSuggestion(null);
      setError('');
    }
  }, [isOpen, initial]);

  const triggerAiSuggest = (title, description) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (title.trim().length < 5 || description.trim().length < 20) return;
    debounceRef.current = setTimeout(async () => {
      setAiLoading(true);
      setAiSuggestion(null);
      try {
        const result = await api.suggestDifficulty(title, description);
        setAiSuggestion(result);
        setForm(prev => ({ ...prev, difficultyId: String(result.difficultyId) }));
      } catch { /* silent */ } finally {
        setAiLoading(false);
      }
    }, 1500);
  };

  const handleChange = (field, value) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (field === 'title' || field === 'description') {
      triggerAiSuggest(
        field === 'title' ? value : form.title,
        field === 'description' ? value : form.description
      );
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) { setError('Заполните название и описание.'); return; }
    onSubmit({
      title: form.title,
      description: form.description,
      categoryId: form.categoryId ? parseInt(form.categoryId) : null,
      difficultyId: form.difficultyId ? parseInt(form.difficultyId) : null,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/90 backdrop-blur-md px-8 py-5 border-b border-slate-100 rounded-t-3xl flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">{initial ? 'Редактировать задачу' : 'Новая задача'}</h2>
            <p className="text-sm text-slate-400 mt-0.5">Заполните информацию о задаче</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{error}</div>}

          <div className="form-group">
            <label className="form-label">Название задачи</label>
            <input
              className="input-field"
              placeholder="Например: Разработка лендинга для стартапа"
              value={form.title}
              onChange={e => handleChange('title', e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Описание</label>
            <textarea
              className="input-field h-36 resize-none"
              placeholder="Опишите задачу подробно: что нужно сделать, какие навыки нужны, сроки..."
              value={form.description}
              onChange={e => handleChange('description', e.target.value)}
              required
            />
            <p className="text-xs text-slate-400 mt-1.5">Чем подробнее описание, тем лучше отклики</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Категория</label>
              <select className="input-field" value={form.categoryId} onChange={e => handleChange('categoryId', e.target.value)}>
                <option value="">— выберите —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label flex items-center gap-2">
                Сложность
                {aiLoading && (
                  <span className="text-[10px] text-indigo-400 font-normal animate-pulse">анализ...</span>
                )}
              </label>
              <select
                className="input-field"
                value={form.difficultyId}
                onChange={e => { setAiSuggestion(null); handleChange('difficultyId', e.target.value); }}
              >
                <option value="">— выберите —</option>
                {difficulties.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          {aiSuggestion && !aiLoading && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-sm">
              <span className="text-base leading-none">✨</span>
              <div>
                <span className="font-semibold text-indigo-700">ИИ предлагает: {aiSuggestion.difficultyName}</span>
                <span className="text-indigo-500"> — {aiSuggestion.reason}</span>
              </div>
            </div>
          )}

          {/* Footer buttons */}
          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button type="submit" className="btn-primary flex-1">{submitLabel}</button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Отмена</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Applicants Modal with Assign ────────────────────────────
function ApplicantsModal({ task, users, isOpen, onClose, onViewStudent, onAssign }) {
  const [expanded, setExpanded] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const applicantIds = getApplicantIds(task);
  const applicants = applicantIds.map(id => {
    const user = users.find(u => u.id === id);
    const entry = getApplicantEntry(task, id);
    return user ? { user, entry } : null;
  }).filter(Boolean);

  const isOpen_ = task?.status === 'Open';
  const assignedTo = task?.assignedTo;

  const handleAssign = async (studentId) => {
    setAssigning(studentId);
    await onAssign(task.id, studentId);
    setAssigning(null);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Отклики: "${task?.title}"`} maxWidth="max-w-xl">
      {applicants.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-slate-500 font-medium">Откликов пока нет</p>
          <p className="text-slate-400 text-sm mt-1">Когда студенты откликнутся, они появятся здесь</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applicants.map(({ user, entry }) => {
            const isAssigned = assignedTo === user.id;
            return (
              <div key={user.id} className={`border rounded-2xl overflow-hidden transition-colors ${isAssigned ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-100'}`}>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-bold">{user.name.charAt(0)}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800 truncate">{user.name}</p>
                        {isAssigned && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase">Исполнитель</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(entry?.aboutMe || entry?.approach) && (
                      <button
                        onClick={() => setExpanded(expanded === user.id ? null : user.id)}
                        className="btn-ghost text-xs px-3 py-1.5 text-indigo-600"
                      >
                        {expanded === user.id ? 'Скрыть' : 'Заявка'}
                      </button>
                    )}
                    <button onClick={() => { onViewStudent(user.id); onClose(); }} className="btn-ghost text-xs px-3 py-1.5">
                      Профиль
                    </button>
                    {isOpen_ && !isAssigned && (
                      <button
                        onClick={() => handleAssign(user.id)}
                        disabled={assigning === user.id}
                        className="btn-primary text-xs px-4 py-1.5"
                      >
                        {assigning === user.id ? 'Назначаю...' : 'Назначить'}
                      </button>
                    )}
                  </div>
                </div>
                {expanded === user.id && (entry?.aboutMe || entry?.approach) && (
                  <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3 bg-slate-50/50">
                    {entry.aboutMe && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">О себе</p>
                        <p className="text-sm text-slate-700 leading-relaxed">{entry.aboutMe}</p>
                      </div>
                    )}
                    {entry.approach && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Подход к задаче</p>
                        <p className="text-sm text-slate-700 leading-relaxed">{entry.approach}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

// ─── Main Profile Page ────────────────────────────────────────
export default function Profile() {
  const { currentUser, tasks, users, publishTask, updateTask, deleteTask, assignTask, completeTask } = useApp();
  const notify = useNotify();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [applicantsTask, setApplicantsTask] = useState(null);
  const [completingTaskId, setCompletingTaskId] = useState(null);

  if (!currentUser) return null;

  // Role-specific tasks
  let myTasks = [];
  let tasksTitle = '';
  if (currentUser.role === 'company') {
    myTasks = tasks.filter(t => t.companyId === currentUser.id);
    tasksTitle = 'Опубликованные задачи';
  } else if (currentUser.role === 'student') {
    myTasks = tasks.filter(t => getApplicantIds(t).includes(currentUser.id) || t.assignedTo === currentUser.id);
    tasksTitle = 'Мои задачи';
  } else if (currentUser.role === 'mentor') {
    myTasks = tasks.filter(t => t.applicants?.length > 0);
    tasksTitle = 'Задачи с откликами';
  }

  const handlePublish = async (data) => {
    const result = await publishTask(data);
    if (result.success) {
      setShowPublishModal(false);
      notify.success('Задача успешно опубликована!');
    } else {
      notify.error(result.error || 'Ошибка публикации.');
    }
  };

  const handleEditTask = async (data) => {
    const result = await updateTask(editingTask.id, data);
    if (result.success) {
      setEditingTask(null);
      notify.success('Задача обновлена!');
    } else {
      notify.error(result.error || 'Ошибка обновления.');
    }
  };

  const handleDeleteTask = async () => {
    const result = await deleteTask(deletingTaskId);
    setDeletingTaskId(null);
    if (result.success) notify.success('Задача удалена.');
    else notify.error(result.error || 'Ошибка удаления.');
  };

  const handleAssign = async (taskId, studentId) => {
    const result = await assignTask(taskId, studentId);
    if (result.success) {
      setApplicantsTask(null);
      notify.success('Исполнитель назначен! Задача переведена в работу.');
    } else {
      notify.error(result.error || 'Ошибка назначения.');
    }
  };

  const handleComplete = async (taskId) => {
    setCompletingTaskId(taskId);
    const result = await completeTask(taskId);
    setCompletingTaskId(null);
    if (result.success) {
      notify.success(`Задача завершена! Студент получил +${result.xpAwarded} XP.`);
    } else {
      notify.error(result.error || 'Ошибка завершения.');
    }
  };

  const level = currentUser.role === 'student'
    ? (currentUser.level || calculateStudentLevel(currentUser.experience || 0))
    : null;

  const gradient = avatarGradient[currentUser.role] || 'from-indigo-400 to-violet-500';

  return (
    <div className="page-container py-8">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Profile card */}
        <div className="lg:col-span-1">
          <div className="card p-6 mb-5">
            {editing ? (
              <EditProfileForm
                currentUser={currentUser}
                onSave={() => { setEditing(false); notify.success('Профиль обновлён!'); }}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <div>
                <div className="text-center mb-5">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-20 h-20 mx-auto rounded-2xl object-cover shadow-lg mb-3" />
                  ) : (
                    <div className={`w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg mb-3`}>
                      <span className="text-white font-black text-3xl">{currentUser.name.charAt(0)}</span>
                    </div>
                  )}
                  <h2 className="text-xl font-bold text-slate-800">{currentUser.name}</h2>
                  <span className="badge badge-role mt-2">{getRoleName(currentUser.role)}</span>
                  {level && (
                    <div className="mt-2">
                      <span className="badge bg-violet-50 text-violet-700 border border-violet-100">{level}</span>
                    </div>
                  )}
                </div>

                {currentUser.role === 'company' && currentUser.description && (
                  <div className="mb-4 p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">О компании</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{currentUser.description}</p>
                  </div>
                )}

                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <span className="text-slate-600 truncate">{currentUser.email}</span>
                  </div>
                  {currentUser.expertise && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.expertise}</span>
                    </div>
                  )}
                  {currentUser.role === 'company' && currentUser.website && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                      </svg>
                      <a href={currentUser.website.startsWith('http') ? currentUser.website : `https://${currentUser.website}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline truncate">
                        {currentUser.website}
                      </a>
                    </div>
                  )}
                  {currentUser.role === 'company' && currentUser.location && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.location}</span>
                    </div>
                  )}
                  {currentUser.role === 'student' && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                      <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span className="text-slate-600">{currentUser.experience || 0} XP</span>
                    </div>
                  )}
                </div>

                <button onClick={() => setEditing(true)} className="btn-secondary w-full mt-4 text-sm">
                  Редактировать профиль
                </button>
              </div>
            )}
          </div>

          {currentUser.role === 'student' && (
            <div className="card p-5 bg-gradient-to-br from-indigo-600 to-violet-600 border-0 text-white">
              <div className="text-2xl mb-2">⭐</div>
              <h3 className="font-bold mb-1">ProStart Premium</h3>
              <p className="text-indigo-100 text-sm mb-3">Приоритетные отклики и доступ к эксклюзивным задачам.</p>
              <button className="w-full py-2 rounded-xl bg-white text-indigo-600 font-bold text-sm hover:bg-indigo-50 transition-colors">
                Подключить
              </button>
            </div>
          )}
        </div>

        {/* Right: Tasks */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{tasksTitle}</h2>
              <p className="text-sm text-slate-400 mt-0.5">{myTasks.length} {myTasks.length === 1 ? 'задача' : 'задач'}</p>
            </div>
            {currentUser.role === 'company' && (
              <button onClick={() => setShowPublishModal(true)} className="btn-primary text-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Новая задача
              </button>
            )}
          </div>

          {myTasks.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="font-semibold text-slate-600 mb-1">Нет задач для отображения</h3>
              {currentUser.role === 'student' && (
                <p className="text-sm text-slate-400">Откликнитесь на задачи в <button onClick={() => navigate('/catalog')} className="text-indigo-600 hover:underline font-medium">бирже задач</button></p>
              )}
              {currentUser.role === 'company' && (
                <p className="text-sm text-slate-400">
                  <button onClick={() => setShowPublishModal(true)} className="text-indigo-600 hover:underline font-medium">Опубликуйте первую задачу</button>
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {myTasks.map(task => {
                const sc = statusConfig[task.status] || statusConfig['Open'];
                const isCompanyOwner = currentUser.role === 'company' && task.companyId === currentUser.id;
                return (
                  <div key={task.id} className="card p-5 hover:shadow-md transition-all duration-200">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <h3
                            className="font-semibold text-slate-800 hover:text-indigo-600 cursor-pointer transition-colors truncate"
                            onClick={() => navigate(`/task/${task.id}`)}
                          >
                            {task.title}
                          </h3>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${sc.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                            {sc.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          {task.categoryName && <span className="bg-slate-100 px-2 py-0.5 rounded-lg">{task.categoryName}</span>}
                          {task.difficultyName && <span className="bg-slate-100 px-2 py-0.5 rounded-lg">{task.difficultyName}</span>}
                          {task.companyName && currentUser.role !== 'company' && (
                            <span>{task.companyName}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isCompanyOwner && (
                          <>
                            <button
                              onClick={() => setApplicantsTask(task)}
                              className="btn-secondary text-xs px-3 py-1.5 relative"
                            >
                              Отклики
                              {(task.applicants?.length > 0) && (
                                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-indigo-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                                  {task.applicants.length}
                                </span>
                              )}
                            </button>

                            {task.status === 'In Progress' && (
                              <button
                                onClick={() => handleComplete(task.id)}
                                disabled={completingTaskId === task.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all disabled:opacity-50"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                {completingTaskId === task.id ? 'Завершаю...' : 'Завершить'}
                              </button>
                            )}

                            <button
                              onClick={() => setEditingTask(task)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Редактировать"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setDeletingTaskId(task.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Удалить"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </>
                        )}
                        {currentUser.role === 'mentor' && (
                          <span className="text-sm font-medium text-indigo-600">
                            {task.applicants?.length || 0} откликов
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Publish / Edit Task Modal */}
      <TaskFormModal
        isOpen={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        onSubmit={handlePublish}
        submitLabel="Опубликовать"
      />
      <TaskFormModal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        initial={editingTask}
        onSubmit={handleEditTask}
        submitLabel="Сохранить"
      />

      {/* Applicants modal */}
      <ApplicantsModal
        task={applicantsTask}
        users={users}
        isOpen={!!applicantsTask}
        onClose={() => setApplicantsTask(null)}
        onViewStudent={(id) => navigate(`/student/${id}`)}
        onAssign={handleAssign}
      />

      {/* Delete confirmation modal */}
      <Modal isOpen={!!deletingTaskId} onClose={() => setDeletingTaskId(null)} title="Удалить задачу?" maxWidth="max-w-sm">
        <p className="text-sm text-slate-600 mb-5">Эта задача и все отклики будут удалены. Отменить действие нельзя.</p>
        <div className="flex gap-3">
          <button onClick={handleDeleteTask} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 transition-colors">
            Удалить
          </button>
          <button onClick={() => setDeletingTaskId(null)} className="btn-secondary flex-1">
            Отмена
          </button>
        </div>
      </Modal>
    </div>
  );
}
