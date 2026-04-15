import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function Footer() {
  const { currentUser } = useApp();

  return (
    <footer className="bg-slate-900 text-white mt-auto">
      <div className="page-container py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="md:col-span-1 border-b md:border-b-0 border-slate-800 pb-8 md:pb-0">
            <Link to="/" className="flex items-center gap-3 mb-6 group">
              <div className="relative">
                {/* Graduation cap */}
                <svg className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 z-10 drop-shadow-md" viewBox="0 0 24 24" fill="none">
                  <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" fill="url(#footerCapGrad)"/>
                  <path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" fill="url(#footerCapGrad)"/>
                  <defs>
                    <linearGradient id="footerCapGrad" x1="1" y1="3" x2="23" y2="21" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#6366f1"/>
                      <stop offset="0.5" stopColor="#8b5cf6"/>
                      <stop offset="1" stopColor="#d946ef"/>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 group-hover:scale-105 group-hover:rotate-6 transition-all duration-300">
                  <span className="text-white font-black text-lg">P</span>
                </div>
              </div>
              <span className="text-2xl font-black gradient-text tracking-tight">ProStart</span>
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
              Первая профессиональная экосистема, объединяющая таланты и реальный сектор экономики для создания инновационных продуктов.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-6">Ресурсы</h3>
            <div className="space-y-4">
              {currentUser ? (
                <>
                  <Link to="/catalog" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Биржа проектов</Link>
                  <Link to="/mentors" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Наставники</Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Стать частью системы</Link>
                  <Link to="/login" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Вход в кабинет</Link>
                </>
              )}
            </div>
          </div>

          {/* Role specific or extra */}
          <div>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-6">
              {currentUser ? 'Кабинет' : 'Платформа'}
            </h3>
            <div className="space-y-4">
              {currentUser ? (
                <>
                  <Link to="/dashboard" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Рабочий стол</Link>
                  <Link to="/profile" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Мой профиль</Link>
                  <Link to="/messenger" className="block text-sm font-medium text-slate-300 hover:text-indigo-400 hover:translate-x-1 transition-all">Центр связи</Link>
                </>
              ) : (
                <>
                  <span className="block text-sm font-medium text-slate-500">Кейс-стади</span>
                  <span className="block text-sm font-medium text-slate-500">База знаний</span>
                  <span className="block text-sm font-medium text-slate-500">Манифест</span>
                </>
              )}
            </div>
          </div>

          {/* Contacts */}
          <div>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-6">Связь</h3>
            <div className="space-y-5">
              <a href="mailto:support@prostart.dev" className="group flex items-center gap-3 text-sm font-medium text-slate-300 hover:text-indigo-400 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                </div>
                support@prostart.dev
              </a>
              <div className="group flex items-center gap-3 text-sm font-medium text-slate-300">
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <div className="flex flex-col">
                   <span>Симферополь, Россия</span>
                   <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Локальный штаб</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-slate-800/50 pt-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-xs font-bold text-slate-500 tracking-wide uppercase">&copy; {new Date().getFullYear()} ProStart. Все права защищены.</p>
          <div className="flex items-center gap-8">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-indigo-400 cursor-pointer transition-colors">Политика конфиденциальности</span>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-indigo-400 cursor-pointer transition-colors">Условия использования</span>
          </div>
        </div>
      </div>
    </footer>
  );
}


