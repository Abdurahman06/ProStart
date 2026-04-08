import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const features = [
  {
    title: 'Реальные задачи',
    desc: 'Никаких учебных проектов. Работайте над задачами, которые компании действительно хотят решить.',
    gradient: 'from-indigo-500 to-violet-600',
    lightGradient: 'from-indigo-500/10 to-violet-500/10',
    image: '/tasks_3d.png',
  },
  {
    title: 'Опытные менторы',
    desc: 'Персональная обратная связь от действующих специалистов индустрии на каждом этапе.',
    gradient: 'from-fuchsia-500 to-rose-500',
    lightGradient: 'from-fuchsia-500/10 to-rose-500/10',
    image: '/mentors_3d.png',
  },
  {
    title: 'Сильное портфолио',
    desc: 'Каждый завершённый проект становится доказательством ваших навыков для работодателя.',
    gradient: 'from-emerald-500 to-teal-500',
    lightGradient: 'from-emerald-500/10 to-teal-500/10',
    image: '/portfolio_3d.png',
  },
];

const steps = [
  {
    num: '01',
    title: 'Создай аккаунт',
    desc: 'Быстрая регистрация за 1 минуту как студент, ментор или компания.',
    gradient: 'from-indigo-500 to-violet-600',
    glow: 'shadow-indigo-500/30',
    border: 'hover:border-indigo-500/40',
    bg: 'group-hover:bg-indigo-500/5',
    numColor: 'text-indigo-500/10',
    tag: 'Старт',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Найди задачу',
    desc: 'Просматривай актуальные задачи по своему направлению и уровню сложности.',
    gradient: 'from-cyan-500 to-blue-600',
    glow: 'shadow-cyan-500/30',
    border: 'hover:border-cyan-500/40',
    bg: 'group-hover:bg-cyan-500/5',
    numColor: 'text-cyan-500/10',
    tag: 'Поиск',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Откликнись',
    desc: 'Отправь отклик — компания увидит твой профиль, навыки и сопроводительное письмо.',
    gradient: 'from-fuchsia-500 to-pink-600',
    glow: 'shadow-fuchsia-500/30',
    border: 'hover:border-fuchsia-500/40',
    bg: 'group-hover:bg-fuchsia-500/5',
    numColor: 'text-fuchsia-500/10',
    tag: 'Отклик',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
      </svg>
    ),
  },
  {
    num: '04',
    title: 'Выполни и расти',
    desc: 'Заверши задачу, получи реальный опыт, XP и обнови крутое портфолио.',
    gradient: 'from-emerald-500 to-teal-600',
    glow: 'shadow-emerald-500/30',
    border: 'hover:border-emerald-500/40',
    bg: 'group-hover:bg-emerald-500/5',
    numColor: 'text-emerald-500/10',
    tag: 'Рост',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
      </svg>
    ),
  },
];

export default function Home() {
  const { currentUser } = useApp();

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center bg-gradient-hero text-white overflow-hidden">
        {/* Animated Background Blobs */}
        <div className="absolute top-0 -left-4 w-72 h-72 bg-fuchsia-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob z-0" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000 z-0" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000 z-0" />

        {/* Mesh Overlay */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 z-0"></div>

        <div className="page-container relative z-10 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column: Text Content */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-5 py-2 mb-8 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-sm font-semibold tracking-wide text-indigo-200 shadow-glass animate-float">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                Платформа для студентов
              </div>

              <h1 className="text-5xl md:text-7xl font-extrabold leading-tight tracking-tight mb-8">
                Реальные задачи <br className="hidden md:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-indigo-400 to-cyan-400 animate-pulse-slow">
                  реальный опыт
                </span>
              </h1>

              <p className="text-lg md:text-2xl text-slate-300 max-w-2xl mx-auto lg:mx-0 mb-12 font-light leading-relaxed">
                Получайте задания от компаний, работайте с менторами и стройте портфолио для успешного старта карьеры.
              </p>

              <div className="flex flex-col sm:flex-row gap-5 justify-center lg:justify-start">
                {currentUser ? (
                  <Link to="/catalog" className="btn-primary text-lg px-10 py-4 w-full sm:w-auto">
                    Смотреть задачи
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn-primary text-lg px-10 py-4 w-full sm:w-auto">
                      Начать бесплатно
                    </Link>
                    <Link
                      to="/catalog"
                      className="inline-flex items-center justify-center gap-2 px-10 py-4 rounded-2xl font-bold text-white border-2 border-white/20 hover:bg-white/10 hover:border-white/40 transition-all duration-300 w-full sm:w-auto backdrop-blur-sm"
                    >
                      Посмотреть задачи
                    </Link>
                  </>
                )}
              </div>

              {/* Stats Bar */}
              <div className="mt-16 flex flex-wrap justify-center lg:justify-start gap-8 md:gap-16">
                {[['50+', 'Задач'], ['20+', 'Компаний'], ['100+', 'Студентов']].map(([num, label]) => (
                  <div key={label} className="text-center lg:text-left group">
                    <div className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 group-hover:to-indigo-300 transition-colors duration-300">{num}</div>
                    <div className="text-[10px] md:text-xs font-medium text-indigo-200 mt-1 tracking-widest uppercase">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: 3D Illustration */}
            <div className="relative hidden lg:block">
              {/* Background glow */}
              <div className="absolute -inset-6 bg-gradient-to-br from-indigo-500/30 via-violet-500/20 to-fuchsia-500/30 blur-[80px] rounded-full animate-pulse-slow"></div>

              {/* Gradient border frame */}
              <div className="relative z-10 p-[2px] rounded-3xl bg-gradient-to-br from-indigo-400/60 via-violet-400/40 to-fuchsia-400/60 shadow-[0_0_60px_rgba(99,102,241,0.3)] animate-float" style={{ animationDuration: '6s' }}>
                <div className="rounded-[22px] overflow-hidden bg-slate-900/40 backdrop-blur-sm">
                  <img
                    src="/hero_banner.png"
                    alt="ProStart Illustration"
                    className="w-full h-auto block"
                  />
                </div>
              </div>

              {/* Decorative floating elements */}
              <div className="absolute -top-8 -right-8 w-20 h-20 bg-gradient-to-br from-fuchsia-500 to-indigo-500 rounded-2xl opacity-30 blur-xl animate-blob"></div>
              <div className="absolute -bottom-8 -left-8 w-28 h-28 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-full opacity-25 blur-xl animate-blob animation-delay-2000"></div>
              <div className="absolute top-1/2 -right-4 w-16 h-16 bg-gradient-to-br from-violet-400 to-indigo-400 rounded-full opacity-20 blur-lg animate-blob animation-delay-4000"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 md:py-32 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-br from-indigo-100/40 via-violet-100/30 to-fuchsia-100/40 rounded-full blur-3xl pointer-events-none"></div>

        <div className="page-container relative z-10">
          <div className="text-center mb-16 md:mb-20">
            <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 tracking-tight">
              Почему <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">ProStart</span>?
            </h2>
            <p className="text-slate-500 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
              Мы соединяем студентов с реальными проектами и опытными наставниками, создавая мост между учебой и карьерой.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 md:gap-8 relative z-10">
            {features.map(({ title, desc, gradient, lightGradient, image }) => (
              <div key={title} className="group relative">
                <div className="relative bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500 h-full flex flex-col overflow-hidden">
                  {/* Image area */}
                  <div className={`relative w-full h-52 bg-gradient-to-br ${lightGradient} overflow-hidden`}>
                    <img src={image} alt={title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>

                  {/* Text content */}
                  <div className="p-8 md:p-9 text-center">
                    <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
                    <p className="text-slate-500 leading-relaxed text-[15px] mb-5">{desc}</p>
                    <div className={`h-1 w-12 mx-auto rounded-full bg-gradient-to-r ${gradient} group-hover:w-full transition-all duration-700 ease-out`}></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 md:py-32 bg-slate-900 text-white relative overflow-hidden">
        {/* Background accents */}
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/60 to-slate-900 pointer-events-none" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="page-container relative z-10">
          {/* Header */}
          <div className="text-center mb-16 md:mb-20">
            <span className="inline-block px-4 py-1.5 mb-4 rounded-full bg-white/5 border border-white/10 text-indigo-300 text-sm font-semibold tracking-widest uppercase">
              Процесс
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold mb-5 tracking-tight text-white">Как это работает?</h2>
            <p className="text-slate-400 text-lg max-w-xl mx-auto leading-relaxed">
              Четыре шага до первого реального проекта в вашем резюме
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map(({ num, title, desc, gradient, glow, border, bg, numColor, tag, icon }, i) => (
              <div key={num} className="relative group">
                {/* Connector line */}
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-[calc(100%-12px)] w-6 z-20 flex items-center justify-center">
                    <div className={`h-px w-full bg-gradient-to-r ${gradient} opacity-40`} />
                  </div>
                )}

                <div className={`relative h-full rounded-2xl border border-white/8 ${border} bg-slate-800/40 backdrop-blur-sm ${bg} transition-all duration-400 overflow-hidden group-hover:-translate-y-1 group-hover:shadow-2xl ${glow} shadow-lg`}>
                  {/* Large decorative number */}
                  <div className={`absolute -right-3 -top-4 text-[7rem] font-black leading-none select-none pointer-events-none ${numColor} transition-all duration-500 group-hover:scale-110`}>
                    {num}
                  </div>

                  {/* Top gradient line */}
                  <div className={`h-[3px] w-full bg-gradient-to-r ${gradient} opacity-70 group-hover:opacity-100 transition-opacity duration-300`} />

                  <div className="p-7 relative z-10 flex flex-col h-full">
                    {/* Icon badge */}
                    <div className={`w-14 h-14 mb-5 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg ${glow} shadow-md group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300`}>
                      {icon}
                    </div>

                    {/* Tag */}
                    <span className={`inline-block px-2.5 py-0.5 mb-3 rounded-full text-[11px] font-bold tracking-widest uppercase bg-gradient-to-r ${gradient} bg-clip-text text-transparent border border-white/10 w-fit`}>
                      {tag}
                    </span>

                    <h3 className="text-lg font-bold text-white mb-2 leading-tight">{title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed flex-1">{desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modern CTA */}
      <section className="py-24 md:py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 animate-pulse-slow opacity-90"></div>
        <div className="page-container relative z-10 text-center text-white">
          <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">Готовы начать карьеру?</h2>
          <p className="text-indigo-100 text-xl md:text-2xl mb-12 max-w-3xl mx-auto font-light leading-relaxed">
            Присоединяйтесь к сообществу ProStart прямо сейчас и получите свой первый реальный коммерческий опыт уже сегодня.
          </p>
          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-10 py-5 bg-white text-indigo-600 font-extrabold rounded-2xl hover:bg-indigo-50 hover:scale-105 transition-all text-lg shadow-xl shadow-white/20"
            >
              Создать аккаунт
            </Link>
            <Link
              to="/catalog"
              className="inline-flex items-center justify-center gap-2 px-10 py-5 border-2 border-white/30 text-white font-bold rounded-2xl hover:border-white hover:bg-white/10 transition-all text-lg backdrop-blur-sm"
            >
              Искать задачи
            </Link>
          </div>
        </div>
      </section>
    </div >
  );
}
