import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const ROLES = [
  {
    value: 'student',
    label: 'Студент',
    desc: 'Ищу реальные задачи для прокачки навыков.',
    icon: (props) => (
      <svg {...props} fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"/>
      </svg>
    ),
  },
  {
    value: 'mentor',
    label: 'Ментор',
    desc: 'Помогаю студентам расти и развиваться.',
    icon: (props) => (
      <svg {...props} fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.82 1.508-2.316a7.5 7.5 0 10-7.516 0c.85.496 1.508 1.333 1.508 2.316V18"/>
      </svg>
    ),
  },
  {
    value: 'company',
    label: 'Компания',
    desc: 'Публикую задачи и нахожу таланты.',
    icon: (props) => (
      <svg {...props} fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z"/>
      </svg>
    ),
  },
];

const FEATURES = [
  {
    title: 'Безопасная сделка',
    desc: 'Деньги замораживаются до приёмки работы.',
    color: 'emerald',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
      </svg>
    ),
  },
  {
    title: 'Система рангов',
    desc: 'Опыт за каждую задачу — рост в рангах.',
    color: 'indigo',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 002.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 012.916.52 6.003 6.003 0 01-5.395 4.972m0 0a6.726 6.726 0 01-2.749 1.35m0 0a6.772 6.772 0 01-3.044 0"/>
      </svg>
    ),
  },
  {
    title: 'Низкая комиссия',
    desc: 'Минимальный процент — почти всё на руки.',
    color: 'fuchsia',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
    ),
  },
];

const COLORS = {
  emerald: { bg: 'bg-emerald-500/15', border: 'border-emerald-400/30', text: 'text-emerald-300' },
  indigo:  { bg: 'bg-indigo-500/15',  border: 'border-indigo-400/30',  text: 'text-indigo-300'  },
  fuchsia: { bg: 'bg-fuchsia-500/15', border: 'border-fuchsia-400/30', text: 'text-fuchsia-300' },
};

const THEMES = {
  student: {
    badge: 'Старт карьеры',
    badgeText: 'text-violet-300',
    badgeDot:  'bg-violet-400',
    image: '/mentors_3d.png',
    titleA: 'Учитесь, выполняя',
    titleB: 'настоящие задачи.',
    titleGradient: 'from-violet-300 via-fuchsia-300 to-pink-300',
    desc: 'Откликайтесь на проекты от компаний, получайте поддержку менторов и собирайте портфолио.',
    halo: 'from-violet-500/35 via-fuchsia-500/30 to-pink-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(168,85,247,0.35)]',
  },
  mentor: {
    badge: 'Делитесь опытом',
    badgeText: 'text-emerald-300',
    badgeDot:  'bg-emerald-400',
    image: '/portfolio_3d.png',
    titleA: 'Передавайте знания,',
    titleB: 'получайте долю.',
    titleGradient: 'from-emerald-300 via-teal-300 to-cyan-300',
    desc: 'Помогайте студентам пройти сложные участки задач и получайте процент от заказчика.',
    halo: 'from-emerald-500/35 via-teal-500/30 to-cyan-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(16,185,129,0.35)]',
  },
  company: {
    badge: 'Найдите исполнителя',
    badgeText: 'text-amber-300',
    badgeDot:  'bg-amber-400',
    image: '/tasks_3d.png',
    titleA: 'Закрывайте задачи',
    titleB: 'быстро и недорого.',
    titleGradient: 'from-amber-300 via-orange-300 to-rose-300',
    desc: 'Публикуйте задачи, отбирайте лучших студентов и оплачивайте только готовый результат.',
    halo: 'from-amber-500/35 via-orange-500/30 to-rose-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(245,158,11,0.35)]',
  },
};

export default function Register() {
  const { register, currentUser } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', institution: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (currentUser) {
    return <Navigate to={currentUser.role === 'company' ? '/profile' : '/catalog'} replace />;
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Заполните все поля.');
      return;
    }
    if (form.role === 'student' && !form.institution.trim()) {
      setError('Укажите учебное заведение.');
      return;
    }
    setLoading(true);
    try {
      const result = await register(
        form.name.trim(),
        form.email.trim(),
        form.password,
        form.role,
        form.role === 'student' ? form.institution.trim() : undefined
      );
      if (result.success) {
        navigate(result.user.role === 'company' ? '/profile' : '/catalog', { replace: true });
      } else {
        setError(result.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-white grid grid-cols-1 lg:grid-cols-2">

      {/* ── VISUAL (left) ───────────────────────────────────────── */}
      <div className="relative hidden lg:flex flex-col h-full overflow-hidden bg-[#0B0F1A] p-12">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-violet-600/30 blur-[140px] pointer-events-none" />
        <div className="absolute bottom-[-15%] right-[10%] w-[420px] h-[420px] rounded-full bg-indigo-500/20 blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full bg-fuchsia-500/15 blur-[120px] pointer-events-none" />

        {(() => {
          const theme = THEMES[form.role] || THEMES.student;
          return (
        <div key={form.role} className="relative z-10 flex flex-col h-full animate-in fade-in duration-500">
          <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest ${theme.badgeText} backdrop-blur-md w-fit`}>
            <span className={`w-1.5 h-1.5 rounded-full ${theme.badgeDot} animate-pulse`} />
            {theme.badge}
          </span>
          <h2 className="mt-5 text-4xl font-black tracking-tight leading-tight text-white">
            {theme.titleA}<br />
            <span className={`bg-gradient-to-r ${theme.titleGradient} bg-clip-text text-transparent`}>
              {theme.titleB}
            </span>
          </h2>
          <p className="mt-3 text-slate-400 text-sm leading-relaxed max-w-md">
            {theme.desc}
          </p>

          {/* Illustration */}
          <div className="relative flex items-center justify-center my-4 flex-1 min-h-0">
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className={`w-[85%] h-[90%] rounded-full bg-gradient-to-br ${theme.halo} blur-3xl`} />
            </div>
            <img
              src={theme.image}
              alt=""
              aria-hidden="true"
              className={`relative z-10 h-full w-full object-contain ${theme.drop} select-none pointer-events-none`}
              draggable={false}
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          </div>

          {/* Compact features pills */}
          <div className="grid grid-cols-3 gap-2">
            {FEATURES.map((f, i) => {
              const c = COLORS[f.color];
              return (
                <div key={i} className="flex items-center gap-2 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2">
                  <div className={`w-7 h-7 shrink-0 rounded-md ${c.bg} border ${c.border} ${c.text} flex items-center justify-center`}>
                    {f.icon}
                  </div>
                  <p className="text-[11px] font-black text-white tracking-tight leading-tight">{f.title}</p>
                </div>
              );
            })}
          </div>
        </div>
          );
        })()}
      </div>

      {/* ── FORM (right) ────────────────────────────────────────── */}
      <div className="relative flex flex-col h-full overflow-y-auto px-8 lg:px-12 py-4">
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit lg:hidden">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-white font-black text-base">P</span>
          </div>
          <span className="text-lg font-black text-slate-900 tracking-tight">ProStart</span>
        </Link>

        <div className="hidden lg:flex justify-end">
          <Link to="/" className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors">
            На главную
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center py-2">
          <div className="w-full max-w-sm">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Присоединяйтесь</h1>
            <p className="mt-1 text-xs text-slate-500">
              Создайте аккаунт за минуту — без скрытых платежей.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {error && (
                <div className="px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-600 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Роль</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {ROLES.map((r) => {
                    const active = form.role === r.value;
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/60 text-indigo-700 shadow-sm'
                            : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4 mx-auto mb-1" />
                        <div className="text-[10px] font-black uppercase tracking-wider">{r.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">
                  {form.role === 'company' ? 'Название компании' : 'ФИО'}
                </label>
                <input
                  type="text"
                  placeholder={form.role === 'company' ? 'ООО «Ромашка»' : 'Иван Иванов'}
                  value={form.name}
                  onChange={set('name')}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Email</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={set('email')}
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
                />
              </div>

              {form.role === 'student' && (
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Учебное заведение</label>
                  <input
                    type="text"
                    placeholder="МГУ, КИПУ, СПбГУ…"
                    value={form.institution}
                    onChange={set('institution')}
                    required
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Пароль</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Минимум 8 символов"
                    value={form.password}
                    onChange={set('password')}
                    required
                    className="w-full px-4 py-2.5 pr-11 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    tabIndex={-1}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500 transition-colors p-1"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"/>
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:via-violet-500 hover:to-fuchsia-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all"
              >
                {loading ? 'Регистрируем…' : 'Зарегистрироваться'}
              </button>
            </form>

            <p className="text-center mt-3 text-sm text-slate-500">
              Уже есть аккаунт?{' '}
              <Link to="/login" className="text-indigo-600 font-bold hover:text-indigo-700">
                Войти
              </Link>
            </p>
          </div>
        </div>

        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest text-center">
          © {new Date().getFullYear()} ProStart Platform
        </p>
      </div>
    </div>
  );
}
