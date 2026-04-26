import { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { calculateStudentLevel, getApplicantIds, getRankProgress, getDifficultyLabel, getAllowedDifficulties } from '../lib/db';
import { api } from '../lib/api';
import { ReviewsSection } from '../components/ui/Reviews';

// ─── Star Rating Display ──────────────────────────────────────
function Stars({ rating, size = 'w-4 h-4' }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} className={`${size} ${i <= Math.round(rating) ? 'text-amber-400' : 'text-slate-200'}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

// ─── Student Dashboard ────────────────────────────────────────
function StudentDashboard({ currentUser, tasks = [], navigate, openSupport, findOrCreateChatByTask }) {
  const openTaskChat = async (task, e) => {
    e?.stopPropagation();
    try {
      const chat = await findOrCreateChatByTask(task.id);
      if (chat) navigate('/messenger', { state: { chatId: chat.id } });
    } catch (err) {
      console.error('Open task chat error:', err.message);
    }
  };
  const navigateToSupport = async () => {
    const chat = await openSupport();
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };
  const [reviewStats, setReviewStats] = useState({ count: 0, average: 0 });

  useEffect(() => {
    api.getReviewStats(currentUser.id).then(setReviewStats).catch(() => {});
  }, [currentUser.id]);

  const studentTasks = useMemo(() => {
    return tasks.filter(t => t.assignedTo === currentUser.id || getApplicantIds(t).includes(currentUser.id));
  }, [tasks, currentUser.id]);

  const activeTasksCount = studentTasks.filter(t => t.status === 'In Progress').length;
  const completedTasksCount = studentTasks.filter(t => t.status === 'Completed').length;
  const pendingCount = studentTasks.filter(t => t.status === 'Open').length;

  // Calculate rank progress properly using the new helper
  const experience = currentUser.experience || 0;
  const rankInfo = getRankProgress(experience);
  const progressPercent = rankInfo.percent;
  const xpToNext = rankInfo.nextXp;
  const studentLevel = rankInfo.level;
  const diffLabel = getDifficultyLabel(studentLevel);
  const allowedDiffs = getAllowedDifficulties(studentLevel);

  const recommendedTasks = useMemo(() => {
    return tasks.filter(t => 
      t.status === 'Open' && 
      !getApplicantIds(t).includes(currentUser.id) &&
      allowedDiffs.includes(t.difficultyId)
    ).slice(0, 4);
  }, [tasks, currentUser.id, allowedDiffs]);

  return (
    <>
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="w-8 h-[2px] bg-indigo-600" />
            <span className="text-xs font-black uppercase tracking-[0.2em] text-indigo-600">Личное пространство</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
            Привет, <span className="text-slate-400">{currentUser.name.split(' ')[0]}</span>
          </h1>
        </div>
        <div className="flex items-center gap-6 text-slate-400 text-sm font-bold">
          <div className="flex flex-col items-end">
            <span className="text-slate-900">Текущий ранг</span>
            <span className="text-indigo-600 font-extrabold">{studentLevel}</span>
          </div>
          <div className="w-[1px] h-10 bg-slate-200" />
          <div className="flex flex-col items-end">
            <span className="text-slate-900">Рейтинг</span>
            <div className="flex items-center gap-1">
              <Stars rating={reviewStats.average} size="w-3.5 h-3.5" />
              <span className="text-slate-500">{reviewStats.average > 0 ? reviewStats.average.toFixed(1) : '—'}</span>
            </div>
          </div>
          <div className="w-[1px] h-10 bg-slate-200" />
          <div className="flex flex-col items-end">
            <span className="text-slate-900">Опыт</span>
            <span className="text-slate-500">{experience} XP</span>
          </div>
        </div>
      </div>
      {/* Premium Promo Banner */}
      {!currentUser.isPremium && currentUser.role === 'student' && (
        <div 
          className="bg-[#0B0F1A] rounded-[3rem] p-8 md:p-12 relative overflow-hidden shadow-2xl group hover:shadow-indigo-500/10 transition-all duration-700 cursor-pointer mb-8 border border-white/5"
          onClick={() => navigate('/profile')}
        >
          {/* Abstract Background Decor */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -mr-64 -mt-64" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/5 rounded-full blur-[80px] -ml-20 -mb-20" />
          
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
             <div className="flex flex-col md:flex-row items-center gap-10 text-center md:text-left flex-1">
                <div className="relative shrink-0">
                  <div className="w-24 h-24 bg-gradient-to-br from-amber-200 via-amber-500 to-orange-600 rounded-[2.5rem] flex items-center justify-center shadow-[0_20px_50px_rgba(245,158,11,0.3)] animate-float">
                     <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" />
                     </svg>
                  </div>
                </div>
                <div>
                   <div className="flex items-center gap-3 mb-3 justify-center md:justify-start">
                      <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-lg text-[9px] font-black uppercase tracking-widest border border-amber-500/20">Exclusive Upgrade</span>
                   </div>
                   <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter leading-none mb-4">
                      PROSTART <span className="bg-gradient-to-r from-amber-200 to-amber-500 bg-clip-text text-transparent">PREMIUM</span>
                   </h2>
                   <p className="text-slate-500 text-sm font-semibold max-w-md leading-relaxed">
                      Станьте заметнее для топовых работодателей и автоматизируйте рутину с помощью ИИ.
                   </p>
                </div>
             </div>

             <div className="flex flex-wrap items-center justify-center lg:justify-end gap-10 lg:gap-14">
                {[
                  { 
                    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
                    label: '100 откликов', sub: 'Вместо базовых 30' 
                  },
                  { 
                    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
                    label: 'Топ-приоритет', sub: 'Выше всех в списке' 
                  },
                  { 
                    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.341A8.001 8.001 0 0012 3a8.001 8.001 0 00-7.428 12.341l-.428 1.428a2 2 0 002.57 2.57l1.428-.428A8.001 8.001 0 0012 21a8.001 8.001 0 007.428-5.659l1.428.428a2 2 0 002.57-2.57l-.428-1.428z" /></svg>,
                    label: 'ИИ-Помощник', sub: 'Авто-оформление' 
                  }
                ].map((item, i) => (
                  <div key={i} className="flex flex-col items-center group/item">
                     <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-500 mb-3 group-hover/item:scale-110 transition-transform">
                        {item.icon}
                     </div>
                     <p className="text-white font-bold text-xs uppercase tracking-widest">{item.label}</p>
                     <p className="text-slate-500 text-[10px] font-bold mt-1 uppercase tracking-tighter">{item.sub}</p>
                  </div>
                ))}
             </div>

             <div className="lg:pl-6 border-l border-white/5 h-full flex items-center shrink-0">
                <button className="px-10 py-5 bg-gradient-to-r from-amber-400 to-amber-600 text-slate-900 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:shadow-amber-500/20 active:scale-95 transition-all">
                   АКТИВИРОВАТЬ
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Student warnings: application limit and premium expiry */}
      {currentUser.role === 'student' && (() => {
        const limit = currentUser.isPremium ? 100 : 30;
        const used = currentUser.appsThisMonth || 0;
        const left = Math.max(0, limit - used);
        const limitReached = used >= limit;
        const limitLow = !limitReached && left <= Math.max(3, Math.round(limit * 0.1));

        const premiumExpiresSoon = (() => {
          if (!currentUser.isPremium || !currentUser.premiumUntil) return false;
          const daysLeft = (new Date(currentUser.premiumUntil) - new Date()) / (1000 * 60 * 60 * 24);
          return daysLeft > 0 && daysLeft <= 7;
        })();

        const warnings = [];
        if (limitReached) warnings.push({
          tone: 'rose',
          title: 'Лимит откликов исчерпан',
          text: currentUser.isPremium
            ? `Вы использовали все ${limit} откликов этого месяца. Лимит обновится 1-го числа.`
            : `Вы использовали все ${limit} бесплатных откликов. Активируйте Premium, чтобы получить ещё 100 откликов.`,
          cta: currentUser.isPremium ? null : { label: 'Активировать Premium', onClick: () => navigate('/profile') },
        });
        else if (limitLow) warnings.push({
          tone: 'amber',
          title: `Осталось ${left} ${left === 1 ? 'отклик' : left < 5 ? 'отклика' : 'откликов'}`,
          text: currentUser.isPremium
            ? 'Лимит обновится 1-го числа следующего месяца.'
            : 'Когда лимит закончится, отклики станут недоступны до следующего месяца или покупки Premium.',
          cta: currentUser.isPremium ? null : { label: 'Получить Premium (+70 откликов)', onClick: () => navigate('/profile') },
        });

        if (premiumExpiresSoon) {
          const daysLeft = Math.ceil((new Date(currentUser.premiumUntil) - new Date()) / (1000 * 60 * 60 * 24));
          warnings.push({
            tone: 'amber',
            title: `Premium истекает через ${daysLeft} ${daysLeft === 1 ? 'день' : daysLeft < 5 ? 'дня' : 'дней'}`,
            text: `Действует до ${new Date(currentUser.premiumUntil).toLocaleDateString('ru')}. После истечения лимит откликов снизится до 30/мес.`,
            cta: { label: 'Продлить Premium', onClick: () => navigate('/profile') },
          });
        }

        if (!warnings.length) return null;
        const palette = {
          rose: 'bg-rose-50 border-rose-200 text-rose-800',
          amber: 'bg-amber-50 border-amber-200 text-amber-900',
        };
        const btnPalette = {
          rose: 'bg-rose-600 hover:bg-rose-500 text-white',
          amber: 'bg-amber-500 hover:bg-amber-400 text-slate-900',
        };
        return (
          <div className="space-y-3 mb-8">
            {warnings.map((w, i) => (
              <div key={i} className={`rounded-2xl border p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-5 ${palette[w.tone]}`}>
                <div className="flex-1">
                  <div className="text-sm font-black uppercase tracking-wider mb-1">{w.title}</div>
                  <div className="text-xs font-medium opacity-90">{w.text}</div>
                </div>
                {w.cta && (
                  <button
                    onClick={w.cta.onClick}
                    className={`shrink-0 px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-colors ${btnPalette[w.tone]}`}
                  >
                    {w.cta.label}
                  </button>
                )}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-6">

        {/* Level Progress Card */}
        <div className="md:col-span-4 lg:col-span-4 bg-slate-900 rounded-[2.5rem] p-10 relative overflow-hidden group shadow-2xl shadow-slate-900/20">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-br from-indigo-500/20 to-transparent rounded-full blur-[80px] -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-gradient-to-tr from-fuchsia-500/10 to-transparent rounded-full blur-[60px] -ml-20 -mb-20" />
          
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <h2 className="text-3xl font-black text-white mb-2 leading-none">{studentLevel}</h2>
              <p className="text-slate-400 text-lg font-medium">Ваш текущий профессиональный ранг</p>
            </div>

            <div className="mt-16">
              <div className="flex items-end justify-between mb-4">
                <div className="flex flex-col">
                  <span className="text-5xl font-black text-white">{Math.round(progressPercent)}%</span>
                  <span className="text-indigo-400 text-sm font-bold uppercase tracking-widest">Прогресс</span>
                </div>
                <span className="text-slate-500 text-sm font-bold">{xpToNext > 0 ? `${xpToNext} XP до повышения` : 'Максимальный ранг!'}</span>
              </div>
              <div className="h-4 w-full bg-white/5 rounded-full p-1 border border-white/10 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 rounded-full transition-all duration-[2000ms] ease-out shadow-[0_0_20px_rgba(99,102,241,0.5)]" 
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="md:col-span-2 lg:col-span-2 grid grid-cols-1 gap-6">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 flex flex-col justify-between hover:shadow-xl transition-shadow group">
            <span className="text-xs font-black uppercase text-slate-400 tracking-[0.15em] mb-4">Активные проекты</span>
            <div className="flex items-end gap-3">
              <span className="text-6xl font-black text-slate-900 leading-none">{activeTasksCount}</span>
              {activeTasksCount > 0 && <div className="h-2 w-2 rounded-full bg-indigo-600 mb-2 animate-ping" />}
            </div>
            <Link to="/catalog" className="text-indigo-600 font-black text-xs mt-6 flex items-center gap-2 group-hover:translate-x-2 transition-transform">
              НАЙТИ ЕЩЁ <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
            </Link>
          </div>
          <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 flex flex-col justify-between hover:shadow-xl transition-shadow group relative overflow-hidden">
            <div className={`absolute top-0 right-0 p-3 ${currentUser.isPremium ? 'text-amber-500' : 'text-slate-300'}`}>
               <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            </div>
            <span className="text-xs font-black uppercase text-slate-400 tracking-[0.15em] mb-4">Отклики в этом месяце</span>
            <div>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-6xl font-black text-slate-900 leading-none">{currentUser.appsThisMonth || 0}</span>
                <span className="text-2xl font-black text-slate-300 mb-1">/ {currentUser.isPremium ? 100 : 30}</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                 <div 
                   className={`h-full rounded-full transition-all duration-1000 ${currentUser.isPremium ? 'bg-amber-400' : 'bg-indigo-600'}`} 
                   style={{ width: `${((currentUser.appsThisMonth || 0) / (currentUser.isPremium ? 100 : 30)) * 100}%` }}
                 />
              </div>
            </div>
            <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">
              {currentUser.isPremium ? 'PREMIUM ЛИМИТ АКТИВЕН' : 'БАЗОВЫЙ ЛИМИТ (30 / мес)'}
            </p>
          </div>
        </div>

        {/* Current Queue */}
        <div className="md:col-span-3 lg:col-span-3 bg-white rounded-[2.5rem] border border-slate-100 p-10">
          <h3 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-3">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
            Текущая очередь
          </h3>
          
          {studentTasks.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
              </div>
              <p className="text-slate-400 font-bold text-sm">Откликнитесь на задачи в биржу</p>
              <Link to="/catalog" className="btn-primary text-xs mt-4 px-6 py-2">Открыть биржу</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {studentTasks.slice(0, 4).map(task => (
                <div 
                  key={task.id} 
                  className="flex items-center justify-between p-4 rounded-3xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group"
                  onClick={() => navigate(`/task/${task.id}`)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl border border-slate-100 flex items-center justify-center text-lg shadow-sm group-hover:scale-105 transition-transform ${
                      task.status === 'Completed' ? 'bg-emerald-50 text-emerald-500' : task.status === 'In Progress' ? 'bg-blue-50 text-blue-500' : 'bg-white text-slate-400'
                    }`}>
                      {task.status === 'Completed' ? '✓' : task.status === 'In Progress' ? '⚡' : '○'}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 line-clamp-1">{task.title}</p>
                      <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                        {task.status === 'Completed' ? 'Завершена' : task.status === 'In Progress' ? 'В работе' : 'Ожидание'}
                        {task.deadline && <> · до {new Date(task.deadline).toLocaleDateString('ru')}</>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {task.assignedTo === currentUser.id && (task.status === 'Assigned' || task.status === 'In Progress' || task.status === 'Revision') && (
                      <button
                        onClick={(e) => openTaskChat(task, e)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm"
                        title="Открыть чат с заказчиком"
                      >
                        Чат
                      </button>
                    )}
                    <svg className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7"/></svg>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recommended */}
        <div className="md:col-span-3 lg:col-span-3 bg-indigo-600 rounded-[2.5rem] p-10 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-10 -mt-10 blur-3xl" />
          <h3 className="text-xl font-black mb-8">Подобрано для вас</h3>
          
          <div className="grid grid-cols-1 gap-4">
            {recommendedTasks.length > 0 ? recommendedTasks.map(t => (
              <div 
                key={t.id} 
                className="bg-white/10 backdrop-blur-md border border-white/10 p-5 rounded-3xl hover:bg-white/20 transition-all cursor-pointer group"
                onClick={() => navigate(`/task/${t.id}`)}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200">{t.categoryName}</span>
                  <div className="flex items-center gap-2">
                    {t.budget && <span className="px-2 py-0.5 rounded-lg bg-emerald-500/80 text-[9px] font-black uppercase tracking-widest">{t.budget.toLocaleString('ru')} ₽</span>}
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-500 text-[9px] font-black uppercase tracking-widest">{t.difficultyName}</span>
                  </div>
                </div>
                <p className="text-sm font-bold mt-2 line-clamp-1 group-hover:text-white transition-colors">{t.title}</p>
              </div>
            )) : (
              <p className="text-indigo-200 text-sm font-bold text-center py-10 opacity-50">Новых задач пока нет.</p>
            )}
          </div>

          <button 
            onClick={() => navigate('/catalog')}
            className="w-full mt-8 py-4 bg-white text-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-colors shadow-xl shadow-indigo-900/20"
          >
            Перейти на биржу
          </button>


          <div className="mt-8 bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
             <h3 className="text-xl font-black mb-2 relative z-10">Помощь</h3>
             <p className="text-slate-400 text-xs font-bold mb-6 relative z-10">Возникли вопросы? Наша поддержка всегда на связи.</p>
             <button onClick={navigateToSupport} className="w-full py-3 bg-white text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest relative z-10 hover:shadow-xl transition-shadow">
                Написать в поддержку
             </button>
          </div>
        </div>

      </div>

      <ReviewsSection userId={currentUser.id} />
    </>
  );
}

// ─── Company Dashboard ────────────────────────────────────────
function CompanyDashboard({ currentUser, tasks = [], users = [], mentorshipOffers = [], navigate, openSupport, findOrCreateChatByTask }) {
  const openTaskChat = async (task, e) => {
    e?.stopPropagation();
    try {
      const chat = await findOrCreateChatByTask(task.id, task.assignedTo);
      if (chat) navigate('/messenger', { state: { chatId: chat.id } });
    } catch (err) {
      console.error('Open task chat error:', err.message);
    }
  };
  const navigateToSupport = async () => {
    const chat = await openSupport();
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };
  const [reviewStats, setReviewStats] = useState({ count: 0, average: 0 });

  useEffect(() => {
    api.getReviewStats(currentUser.id).then(setReviewStats).catch(() => {});
  }, [currentUser.id]);

  const myTasks = useMemo(() => tasks.filter(t => t.companyId === currentUser.id), [tasks, currentUser.id]);
  const openCount = myTasks.filter(t => t.status === 'Open').length;
  const inProgressCount = myTasks.filter(t => t.status === 'In Progress').length;
  const completedCount = myTasks.filter(t => t.status === 'Completed').length;
  const totalApplicants = myTasks.reduce((sum, t) => sum + (t.applicants?.length || 0), 0);

  // Get recent applicants across all tasks
  const recentApplicants = useMemo(() => {
    const list = [];
    myTasks.forEach(t => {
      if (t.applicants) {
        t.applicants.forEach(a => {
          list.push({ ...a, taskTitle: t.title, taskId: t.id });
        });
      }
    });
    return list.sort((a, b) => b.appliedAt - a.appliedAt).slice(0, 5);
  }, [myTasks]);

  return (
    <>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="w-10 h-[2px] bg-amber-500 rounded-full" />
            <span className="text-xs font-black uppercase tracking-[0.25em] text-amber-600">Система управления проектами</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tight mb-2">
            Control <span className="text-slate-300">Center</span>
          </h1>
          <p className="text-slate-500 font-bold ml-1">{currentUser.name} // Личный кабинет компании</p>
        </div>
        
        <div className="flex items-center gap-6 bg-white p-3 pr-8 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-orange-200">
            {currentUser.name.charAt(0)}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Stars rating={reviewStats.average} size="w-3.5 h-3.5" />
              <span className="text-slate-900 font-black text-sm">{reviewStats.average > 0 ? reviewStats.average.toFixed(1) : '—'}</span>
            </div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Рейтинг надежности</span>
          </div>
        </div>
      </div>

      
      {/* Mentorship Invitations */}
      {mentorshipOffers.length > 0 && (
        <div className="mb-10 animate-fade-in">
           <div className="flex items-center gap-3 mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Входящие приглашения ({mentorshipOffers.length})</h3>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mentorshipOffers.map(offer => (
                <div key={offer.offer_id} className="bg-white border-2 border-amber-500/20 rounded-[2rem] p-6 shadow-xl shadow-amber-500/5 hover:border-amber-500 transition-all group">
                   <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-lg uppercase">Offer #{offer.offer_id}</span>
                      <span className="text-[10px] font-bold text-slate-400">{offer.share_pct}% Share</span>
                   </div>
                   <h4 className="font-black text-slate-900 mb-1 line-clamp-1">{offer.task_title}</h4>
                   <p className="text-xs text-slate-500 mb-6">Студент: <span className="text-indigo-600 font-bold">{offer.other_name}</span></p>
                   <button onClick={() => navigate(`/task/${offer.task_id}`)} className="w-full py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all">Рассмотреть проект</button>
                </div>
              ))}
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-6 mb-12">
        
        {/* Main Stat Card: Active Flow */}
        <div className="md:col-span-4 lg:col-span-4 bg-slate-900 rounded-[3rem] p-10 relative overflow-hidden group shadow-2xl shadow-slate-900/40">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-amber-500/20 to-transparent rounded-full blur-[100px] -mr-40 -mt-40" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-gradient-to-tr from-orange-600/10 to-transparent rounded-full blur-[80px] -ml-20 -mb-20" />
          
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-4xl font-black text-white mb-2 leading-none">Активные проекты</h2>
                <p className="text-slate-400 text-lg font-medium">Ваш текущий пайплайн разработки</p>
              </div>
              <button 
                onClick={() => navigate('/profile')} 
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-xs uppercase tracking-widest px-8 py-4 rounded-2xl transition-all shadow-xl shadow-amber-500/20 active:scale-95"
              >
                Новая задача +
              </button>
            </div>

            <div className="mt-16 grid grid-cols-3 gap-8">
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{openCount}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500/80">Поиск талантов</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-amber-500 w-1/3" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{inProgressCount}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500">В исполнении</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-blue-500 w-2/3 animate-pulse" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{completedCount}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500">Завершено</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Applicants Box */}
        <div className="md:col-span-2 lg:col-span-2 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl shadow-indigo-200">
           <div className="relative z-10 flex flex-col h-full items-center justify-center text-center">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-200 mb-6">Всего откликов</span>
              <span className="text-8xl font-black leading-none mb-6 group-hover:scale-110 transition-transform">{totalApplicants}</span>
              <p className="text-indigo-100/60 text-xs font-bold px-6 leading-relaxed">
                Студенты активно интересуются вашими предложениями. Проверьте новые отклики.
              </p>
           </div>
           <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        </div>

        {/* Task List (Bento Body) */}
        <div className="md:col-span-3 lg:col-span-3 bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Ваши задачи
            </h3>
            <Link to="/profile" className="text-slate-400 hover:text-slate-900 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </Link>
          </div>

          {myTasks.length === 0 ? (
            <div className="py-16 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-100">
              <p className="text-slate-400 font-bold mb-4">У вас пока нет опубликованных задач</p>
              <button onClick={() => navigate('/profile')} className="btn-primary text-xs">Создать первую задачу</button>
            </div>
          ) : (
            <div className="space-y-4">
              {myTasks.slice(0, 5).map(task => (
                <div 
                  key={task.id} 
                  className="group flex items-center justify-between p-5 rounded-3xl bg-slate-50 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all cursor-pointer border border-transparent hover:border-slate-100"
                  onClick={() => navigate(`/task/${task.id}`)}
                >
                  <div className="flex items-center gap-5 min-w-0">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-xl shadow-sm transition-transform group-hover:rotate-3 ${
                      task.status === 'Completed' ? 'bg-emerald-50 text-emerald-500' : 
                      task.status === 'In Progress' ? 'bg-blue-50 text-blue-500' : 
                      'bg-white text-slate-400 border border-slate-100'
                    }`}>
                      {task.status === 'Completed' ? '✓' : task.status === 'In Progress' ? '⚡' : '○'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-black text-slate-900 truncate group-hover:text-amber-600 transition-colors">{task.title}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        {task.status === 'Open' && (
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                            {task.applicants?.length || 0} откликов
                          </span>
                        )}
                        <div className="w-1 h-1 rounded-full bg-slate-200" />
                        {task.budget && <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{task.budget.toLocaleString('ru')} ₽</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                     {task.assignedTo && (task.status === 'Assigned' || task.status === 'In Progress' || task.status === 'Revision') && (
                       <button
                         onClick={(e) => openTaskChat(task, e)}
                         className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest transition-colors shadow-sm"
                         title="Открыть чат с исполнителем"
                       >
                         Чат
                       </button>
                     )}
                     <span className={`hidden md:block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-slate-200 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900 transition-all`}>
                        {task.status === 'Open' ? 'Подбор' : task.status === 'In Progress' ? 'В работе' : 'Архив'}
                     </span>
                     <svg className="w-5 h-5 text-slate-200 group-hover:text-amber-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7"/></svg>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity / Applicants Feed */}
        <div className="md:col-span-3 lg:col-span-3 bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-[4rem]" />
           <h3 className="text-2xl font-black text-slate-900 mb-8 relative z-10">Свежие отклики</h3>
           
           <div className="space-y-6 relative z-10">
              {recentApplicants.length > 0 ? recentApplicants.map((ap, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-1">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-50 flex items-center justify-center text-indigo-600 font-black text-sm">
                           {users.find(u => u.id === ap.userId)?.name.charAt(0)}
                        </div>
                        <div>
                           <p className="text-sm font-black text-slate-900">{users.find(u => u.id === ap.userId)?.name}</p>
                           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Заявка на: {ap.taskTitle}</p>
                        </div>
                     </div>
                     <span className="text-[9px] font-black text-slate-300 uppercase">{new Date(ap.appliedAt).toLocaleDateString('ru')}</span>
                   </div>
                   <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                      <p className="text-xs text-slate-600 italic line-clamp-2">"{ap.aboutMe}"</p>
                   </div>
                </div>
              )) : (
                <div className="py-12 flex flex-col items-center justify-center text-center opacity-40">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                     <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                   </div>
                   <p className="text-sm font-bold text-slate-400 leading-relaxed">Пока никто не откликнулся.<br/>Ваши проекты ждут своих героев.</p>
                </div>
              )}
           </div>

           {recentApplicants.length > 0 && (
             <button 
               onClick={() => navigate('/profile')} 
               className="w-full mt-8 py-4 border-2 border-slate-100 rounded-2xl text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all"
             >
                Смотреть всех кандидатов
             </button>
           )}
        </div>

      </div>

      <ReviewsSection userId={currentUser.id} />
    </>
  );
}

// ─── Mentor Dashboard ─────────────────────────────────────────
function MentorDashboard({ currentUser, tasks = [], users = [], mentorshipOffers = [], navigate, openSupport }) {
  const offers = useMemo(() => 
    (mentorshipOffers || []).filter(o => o.status === 'pending' && o.mentor_id === currentUser.id),
    [mentorshipOffers, currentUser.id]
  );
  const navigateToSupport = async () => {
    const chat = await openSupport();
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };
  
  const students = useMemo(() => (users || []).filter(u => u.role === 'student'), [users]);
  const activeStudents = (students || []).filter(s => (tasks || []).some(t => t.assignedTo === s.id && t.status === 'In Progress'));
  const availableTasks = useMemo(() => (tasks || []).filter(t => t.status === 'Open').slice(0, 5), [tasks]);
  
  const pendingCount = offers.length;

  return (
    <>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="w-10 h-[2px] bg-teal-500 rounded-full" />
            <span className="text-xs font-black uppercase tracking-[0.25em] text-teal-600">Экспертная панель наставника</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tight mb-2">
            Mentor <span className="text-slate-300">Hub</span>
          </h1>
          <p className="text-slate-500 font-bold ml-1">{currentUser.name} // {currentUser.expertise || 'Специалист платформы'}</p>
        </div>
        
        <div className="flex items-center gap-6 bg-white p-3 pr-8 rounded-[2rem] border border-slate-100 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-teal-200">
            {currentUser.name.charAt(0)}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <Stars rating={5} size="w-3.5 h-3.5" />
              <span className="text-slate-900 font-black text-sm">5.0</span>
            </div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Экспертный рейтинг</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-6 mb-12">
        
        {/* Main Card: Mentorship Focus */}
        <div className="md:col-span-4 lg:col-span-4 bg-slate-900 rounded-[3rem] p-10 relative overflow-hidden group shadow-2xl shadow-slate-900/40">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-teal-500/20 to-transparent rounded-full blur-[100px] -mr-40 -mt-40" />
          <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-gradient-to-tr from-emerald-600/10 to-transparent rounded-full blur-[80px] -ml-20 -mb-20" />
          
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <h2 className="text-4xl font-black text-white mb-2 leading-none">Ваша активность</h2>
              <p className="text-slate-400 text-lg font-medium">Статистика обучения и наставничества</p>
            </div>

            <div className="mt-16 grid grid-cols-3 gap-8">
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{students.length}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-400">Всего студентов</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-teal-500 w-full" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{activeStudents.length}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">На кураторстве</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-indigo-500 w-1/2 animate-pulse" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-4xl font-black text-white mb-1">{tasks.filter(t => t.status === 'Completed').length}</span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">Успешных кейсов</span>
                <div className="h-1 w-full bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-3/4" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Box */}
        <div className="md:col-span-2 lg:col-span-2 bg-gradient-to-br from-teal-600 to-emerald-700 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl shadow-teal-200">
           <div className="relative z-10 flex flex-col h-full items-center justify-center text-center">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-teal-200 mb-6">Комиссия ментора</span>
              <span className="text-8xl font-black leading-none mb-6 group-hover:scale-110 transition-transform">15%</span>
              <p className="text-teal-100/60 text-xs font-bold px-6 leading-relaxed">
                Ваша стандартная ставка при сопровождении коммерческих проектов.
              </p>
           </div>
           <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        </div>

        {/* Available Tasks for Mentorship */}
        <div className="md:col-span-3 lg:col-span-3 bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm">
          <h3 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            Биржа проектов
          </h3>
          
          <div className="space-y-4">
             {availableTasks.length > 0 ? availableTasks.map(task => (
               <div 
                 key={task.id} 
                 className="flex items-center justify-between p-5 rounded-3xl bg-slate-50 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all cursor-pointer border border-transparent hover:border-slate-100 group"
                 onClick={() => navigate(`/task/${task.id}`)}
               >
                 <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-900 truncate group-hover:text-teal-600 transition-colors uppercase tracking-tight">{task.title}</p>
                    <p className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest">{task.difficultyName} · {task.categoryName}</p>
                 </div>
                 <svg className="w-5 h-5 text-slate-200 group-hover:text-teal-500 transition-colors ml-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7"/></svg>
               </div>
             )) : (
               <p className="text-slate-400 font-bold text-center py-10 opacity-50">Новых проектов пока нет</p>
             )}
          </div>
          <button onClick={() => navigate('/catalog')} className="w-full mt-6 py-3 border-2 border-slate-50 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all">Смотреть все задачи</button>
        </div>

        {/* Students Activity Feed */}
        <div className="md:col-span-3 lg:col-span-3 bg-white rounded-[3rem] border border-slate-100 p-10 shadow-sm relative overflow-hidden">
           <h3 className="text-2xl font-black text-slate-900 mb-8">Резерв талантов</h3>
           <div className="grid grid-cols-1 gap-4">
             {students.length > 0 ? students.slice(0, 5).map(student => (
               <div
                 key={student.id}
                 className="flex items-center justify-between p-4 rounded-3xl bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer group"
                 onClick={() => navigate(`/student/${student.id}`)}
               >
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 group-hover:bg-teal-500 group-hover:text-white flex items-center justify-center text-slate-500 font-black text-xs transition-colors">
                       {student.name?.charAt(0) || '?'}
                    </div>
                    <div>
                       <p className="text-sm font-black text-slate-900">{student.name || 'Анонимный студент'}</p>
                       <p className="text-[10px] text-slate-400 font-bold uppercase">{student.level || 'Новичок'} · {student.experience || 0} XP</p>
                    </div>
                 </div>
                 <button 
                   onClick={(e) => { e.stopPropagation(); navigate('/messenger', { state: { studentId: student.id } }); }}
                   className="p-2 text-slate-300 hover:text-teal-600 transition-colors"
                 >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                 </button>
               </div>
             )) : (
               <div className="py-12 text-center opacity-40">
                  <p className="text-sm font-bold text-slate-400">Студентов пока нет</p>
               </div>
             )}
           </div>
        </div>

      </div>

      <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden group">
         <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/20 rounded-full blur-3xl -mr-32 -mt-32 group-hover:scale-150 transition-transform duration-700" />
         <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl text-center md:text-left">
               <h3 className="text-3xl font-black mb-4">Техническая помощь</h3>
               <p className="text-slate-400 font-medium leading-relaxed">
                  Возникли сложности с арбитражем проекта или выплатой вознаграждения? Наша команда модерации поможет решить любой спор в кратчайшие сроки.
               </p>
            </div>
            <button onClick={navigateToSupport} className="px-10 py-5 bg-white text-slate-900 rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl hover:shadow-white/10 active:scale-95 transition-all w-full md:w-auto">
               Связаться с поддержкой
            </button>
         </div>
      </div>
    </>
  );
}

// ─── Admin Dashboard Redirect Info ────────────────────────────
function AdminDashboardInfo({ navigate }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-20 h-20 bg-gradient-to-br from-rose-500 to-pink-600 rounded-3xl flex items-center justify-center mb-6 shadow-xl">
        <span className="text-white text-3xl">⚙</span>
      </div>
      <h2 className="text-2xl font-black text-slate-800 mb-2">Панель администратора</h2>
      <p className="text-slate-400 mb-6">Перейдите в админ-панель для управления платформой</p>
      <button onClick={() => navigate('/admin')} className="btn-primary">
        Открыть админ-панель
      </button>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────
export default function Dashboard() {
  const { currentUser, tasks, users, mentorshipOffers, loading, openSupport, findOrCreateChatByTask } = useApp();
  const navigate = useNavigate();

  const handleSupport = async () => {
    const chat = await openSupport();
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-[1400px] mx-auto">
        
        {currentUser.role === 'student' && (
          <StudentDashboard currentUser={currentUser} tasks={tasks} navigate={navigate} openSupport={openSupport} findOrCreateChatByTask={findOrCreateChatByTask} />
        )}

        {currentUser.role === 'company' && (
          <CompanyDashboard currentUser={currentUser} tasks={tasks} users={users} mentorshipOffers={mentorshipOffers} navigate={navigate} openSupport={openSupport} findOrCreateChatByTask={findOrCreateChatByTask} />
        )}
        
        {currentUser.role === 'mentor' && (
          <MentorDashboard currentUser={currentUser} tasks={tasks} users={users} navigate={navigate} openSupport={openSupport} />
        )}
        
        {currentUser.role === 'admin' && (
          <AdminDashboardInfo navigate={navigate} />
        )}

      </div>
    </div>
  );
}
