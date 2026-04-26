import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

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
  default: {
    badge: 'ProStart Platform',
    badgeText: 'text-indigo-300',
    badgeDot:  'bg-indigo-400',
    image: '/hero_banner.png',
    titleA: 'Реальные задачи.',
    titleB: 'Реальный опыт.',
    titleGradient: 'from-indigo-300 via-violet-300 to-fuchsia-300',
    desc: 'Биржа учебно-производственных задач для студентов, наставников и представителей бизнеса.',
    halo: 'from-indigo-500/35 via-violet-500/30 to-fuchsia-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(99,102,241,0.35)]',
  },
  student: {
    badge: 'Студент',
    badgeText: 'text-violet-300',
    badgeDot:  'bg-violet-400',
    image: '/mentors_3d.png',
    titleA: 'Откликайтесь, выполняйте,',
    titleB: 'растите.',
    titleGradient: 'from-violet-300 via-fuchsia-300 to-pink-300',
    desc: 'Реальные проекты от компаний, поддержка менторов и публичное портфолио.',
    halo: 'from-violet-500/35 via-fuchsia-500/30 to-pink-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(168,85,247,0.35)]',
  },
  mentor: {
    badge: 'Ментор',
    badgeText: 'text-emerald-300',
    badgeDot:  'bg-emerald-400',
    image: '/portfolio_3d.png',
    titleA: 'Передавайте знания,',
    titleB: 'получайте долю.',
    titleGradient: 'from-emerald-300 via-teal-300 to-cyan-300',
    desc: 'Подключайтесь к проектам студентов, помогайте на сложных участках и получайте процент от заказчика.',
    halo: 'from-emerald-500/35 via-teal-500/30 to-cyan-500/30',
    drop: 'drop-shadow-[0_30px_60px_rgba(16,185,129,0.35)]',
  },
  company: {
    badge: 'Заказчик',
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

export default function Login() {
  const { login, currentUser } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('student@test.com');
  const [password, setPassword] = useState('password');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewRole, setPreviewRole] = useState('default');

  if (currentUser) {
    return <Navigate to={currentUser.role === 'company' ? '/profile' : '/catalog'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.success) {
        const from = location.state?.from?.pathname;
        navigate(from || (result.user.role === 'company' ? '/profile' : '/catalog'), { replace: true });
      } else {
        setError(result.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-white grid grid-cols-1 lg:grid-cols-2">

      {/* ── FORM ────────────────────────────────────────────────── */}
      <div className="relative flex flex-col h-full overflow-y-auto px-8 lg:px-14 py-8">
        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-white font-black text-base">P</span>
          </div>
          <span className="text-lg font-black text-slate-900 tracking-tight">ProStart</span>
        </Link>

        {/* Centered form */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">С возвращением</h1>
            <p className="mt-2 text-sm text-slate-500">
              Войдите, чтобы продолжить работу с задачами и портфолио.
            </p>

            <div className="grid grid-cols-3 gap-1.5 mt-6">
              {[
                { label: 'Студент',  email: 'student@test.com', role: 'student' },
                { label: 'Ментор',   email: 'mentor@test.com',  role: 'mentor' },
                { label: 'Компания', email: 'company@test.com', role: 'company' },
              ].map(({ label, email: e, role }) => {
                const active = previewRole === role;
                return (
                  <button
                    key={e}
                    type="button"
                    onClick={() => { setEmail(e); setPassword('password'); setPreviewRole(role); }}
                    className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-2 rounded-lg border transition-all ${
                      active
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="px-3.5 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-600 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Email</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 block">Пароль</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Введите пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 pr-11 rounded-lg border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition-colors"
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
                className="w-full py-3 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:via-violet-500 hover:to-fuchsia-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all"
              >
                {loading ? 'Входим…' : 'Войти'}
              </button>
            </form>

            <p className="text-center mt-6 text-sm text-slate-500">
              Нет аккаунта?{' '}
              <Link to="/register" className="text-indigo-600 font-bold hover:text-indigo-700">
                Зарегистрироваться
              </Link>
            </p>
          </div>
        </div>

        <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest text-center">
          © {new Date().getFullYear()} ProStart Platform
        </p>
      </div>

      {/* ── VISUAL ──────────────────────────────────────────────── */}
      <div className="relative hidden lg:flex flex-col h-full overflow-hidden bg-[#0B0F1A] p-12">
        <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-indigo-600/30 blur-[140px] pointer-events-none" />
        <div className="absolute bottom-[-15%] left-[10%] w-[420px] h-[420px] rounded-full bg-fuchsia-500/20 blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full bg-violet-500/20 blur-[120px] pointer-events-none" />

        {(() => {
          const theme = THEMES[previewRole] || THEMES.default;
          return (
        <div key={previewRole} className="relative z-10 flex flex-col h-full animate-in fade-in duration-500">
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
    </div>
  );
}
