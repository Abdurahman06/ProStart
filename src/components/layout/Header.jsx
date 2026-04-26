import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getRoleName } from '../../lib/db';

export default function Header() {
  const { 
    currentUser, logout, openSupport, unreadCount, 
    notifications, unreadNotificationsCount, markNotificationRead, clearAllNotifications 
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSupport = () => {
    setMenuOpen(false);
    navigate(currentUser?.role === 'admin' ? '/admin/support' : '/support');
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotifClick = (n) => {
    markNotificationRead(n.id);
    if (n.link) navigate(n.link);
    setNotifOpen(false);
  };

  const isActive = (path) => location.pathname === path;
  const linkClass = (path) =>
    `text-sm font-bold transition-all duration-300 relative py-2 ${isActive(path)
      ? 'text-indigo-600'
      : 'text-slate-500 hover:text-indigo-600'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl border-b border-white/50 shadow-sm">
      <div className="page-container">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              {/* Graduation cap */}
              <svg className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 z-10 drop-shadow-md" viewBox="0 0 24 24" fill="none">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" fill="url(#capGrad)"/>
                <path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z" fill="url(#capGrad)"/>
                <defs>
                  <linearGradient id="capGrad" x1="1" y1="3" x2="23" y2="21" gradientUnits="userSpaceOnUse">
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

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {currentUser ? (
              currentUser.role !== 'admin' && (
                <Link to="/dashboard" className={linkClass('/dashboard')}>
                  Дашборд
                  {isActive('/dashboard') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
                </Link>
              )
            ) : (
              <Link to="/" className={linkClass('/')}>
                Главная
                {isActive('/') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
              </Link>
            )}

            {currentUser?.role !== 'company' && currentUser?.role !== 'admin' && (
              <Link to="/catalog" className={linkClass('/catalog')}>
                Биржа задач
                {isActive('/catalog') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
              </Link>
            )}
            
            {currentUser?.role !== 'mentor' && currentUser?.role !== 'admin' && currentUser?.role !== 'company' && (
              <Link to="/mentors" className={linkClass('/mentors')}>
                Менторы
                {isActive('/mentors') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
              </Link>
            )}

            {currentUser && currentUser.role === 'admin' && (
              <Link to="/admin" className={`${linkClass('/admin')} text-rose-500 hover:text-rose-600`}>
                Админка
                {isActive('/admin') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-rose-500 rounded-t-full"></span>}
              </Link>
            )}

            {currentUser && (
              <>
                <Link to="/profile" className={linkClass('/profile')}>
                  Профиль
                  {isActive('/profile') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
                </Link>
                <Link to="/messenger" className={`${linkClass('/messenger')} flex items-center gap-1.5`}>
                  Сообщения
                  {unreadCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white shadow-sm ring-2 ring-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                  {isActive('/messenger') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>}
                </Link>
              </>
            )}
          </nav>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-4 bg-white/50 px-2 py-1.5 rounded-2xl border border-slate-100 shadow-sm relative">
                
                {/* Support button */}
                <button
                  type="button"
                  onClick={handleSupport}
                  title={currentUser.role === 'admin' ? 'Очередь обращений' : 'Поддержка'}
                  className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </button>

                {/* Notifications Bell */}
                <div className="relative" ref={notifRef}>
                  <button 
                    onClick={() => setNotifOpen(!notifOpen)}
                    className={`p-2 rounded-xl transition-all ${notifOpen ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
                    )}
                  </button>

                  {/* Notification Dropdown */}
                  {notifOpen && (
                    <div className="absolute right-0 mt-3 w-80 bg-white rounded-3xl shadow-2xl shadow-indigo-200/50 border border-slate-100 overflow-hidden z-[60] animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-5 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Уведомления</h3>
                        <button 
                          onClick={clearAllNotifications}
                          className="text-[9px] font-black uppercase text-rose-500 hover:text-rose-600 transition-colors"
                        >
                          Очистить всё
                        </button>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-6 py-10 text-center text-slate-400">
                             <div className="text-3xl mb-2 opacity-30">🔔</div>
                             <p className="text-xs font-bold">У вас нет новых уведомлений</p>
                          </div>
                        ) : (
                          notifications.map(n => (
                            <button
                              key={n.id}
                              onClick={() => handleNotifClick(n)}
                              className={`w-full px-5 py-4 text-left border-b border-slate-50 transition-all hover:bg-indigo-50/30 relative flex gap-3 ${!n.isRead ? 'bg-indigo-50/20' : ''}`}
                            >
                              {!n.isRead && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"></div>}
                              <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs ${
                                n.type === 'deal' ? 'bg-amber-100 text-amber-600' : 
                                n.type === 'task' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {n.type === 'deal' ? '🤝' : n.type === 'task' ? '🚀' : 'ℹ️'}
                              </div>
                              <div className="min-w-0">
                                <p className={`text-[11px] leading-tight mb-1 ${!n.isRead ? 'font-black text-slate-900' : 'font-bold text-slate-600'}`}>{n.title}</p>
                                <p className="text-[10px] text-slate-400 font-medium line-clamp-2">{n.message}</p>
                                <p className="text-[9px] text-slate-300 font-bold uppercase mt-1.5">{new Date(n.createdAt).toLocaleDateString('ru', { hour: '2-digit', minute: '2-digit' })}</p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="bg-slate-50/50 p-3 text-center border-t border-slate-100">
                         <button onClick={() => setNotifOpen(false)} className="text-[10px] font-black uppercase text-indigo-500 hover:text-indigo-600">Закрыть</button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 px-3">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-md overflow-hidden border border-white/20">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-sm font-black">
                      {(currentUser.name || '?').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                  <div className="text-sm">
                    <span className="font-bold text-slate-800 max-w-[120px] truncate block leading-tight">{currentUser.name}</span>
                    <span className="text-indigo-500 text-xs font-semibold">{getRoleName(currentUser.role)}</span>
                  </div>
                </div>
                {currentUser?.role !== 'admin' && (
                  <button onClick={handleSupport} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors shrink-0" title="Поддержка">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  </button>
                )}
                <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors shrink-0 mr-1" title="Выйти">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm px-6 py-2.5">Войти</Link>
                <Link to="/register" className="btn-primary text-sm px-6 py-2.5">Регистрация</Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden pb-6 pt-2 flex flex-col gap-2 border-t border-slate-100/50 mt-2 absolute w-full left-0 px-6 bg-white/95 backdrop-blur-xl shadow-xl rounded-b-3xl">
            {currentUser?.role !== 'company' && (
              <Link to="/catalog" className="text-slate-800 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>Биржа задач</Link>
            )}
            {currentUser?.role !== 'mentor' && currentUser?.role !== 'admin' && currentUser?.role !== 'company' && (
              <Link to="/mentors" className="text-slate-800 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>Менторы</Link>
            )}
            {currentUser && (
              <>
                <div className="flex items-center gap-4 py-4 border-b border-slate-100 mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg overflow-hidden border-2 border-white">
                    {currentUser.avatarUrl ? (
                      <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white text-xl font-black">{(currentUser.name || '?').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div>
                    <p className="font-black text-slate-800 leading-tight">{currentUser.name}</p>
                    <p className="text-indigo-500 text-xs font-bold">{getRoleName(currentUser.role)}</p>
                  </div>
                </div>
                {currentUser.role === 'admin' ? (
                  <Link to="/admin" className="text-rose-500 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>Админка</Link>
                ) : (
                  <Link to="/dashboard" className="text-slate-800 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>Рабочий стол</Link>
                )}
                <Link to="/profile" className="text-slate-800 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>Профиль</Link>
                <Link to="/messenger" className="flex items-center justify-between text-slate-800 font-bold py-3 text-lg border-b border-slate-100" onClick={() => setMenuOpen(false)}>
                  Сообщения
                  {unreadCount > 0 && (
                    <span className="flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-black text-white shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                {currentUser?.role !== 'admin' && (
                  <button onClick={handleSupport} className="text-left text-indigo-600 font-bold py-3 text-lg border-b border-slate-100">Связаться с поддержкой</button>
                )}
                <button onClick={() => { setMenuOpen(false); handleLogout(); }} className="text-left text-rose-500 font-bold py-3 text-lg">Выйти</button>
              </>
            )}
            {!currentUser && (
              <div className="flex flex-col gap-3 pt-4">
                <Link to="/login" className="btn-secondary text-base w-full text-center py-3" onClick={() => setMenuOpen(false)}>Войти</Link>
                <Link to="/register" className="btn-primary text-base w-full text-center py-3" onClick={() => setMenuOpen(false)}>Регистрация</Link>
              </div>
            )}
          </div>
        )}
      </div>

    </header>
  );
}
