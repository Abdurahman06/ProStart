import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 4 + 2,
  duration: Math.random() * 3 + 2,
  delay: Math.random() * 2,
}));

export default function NotFound() {
  const navigate = useNavigate();
  const [glitch, setGlitch] = useState(false);
  const [countdown, setCountdown] = useState(15);

  // Glitch effect every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 200);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Countdown redirect
  useEffect(() => {
    if (countdown <= 0) { navigate('/'); return; }
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, navigate]);

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center relative overflow-hidden bg-slate-50">
      {/* Animated background particles */}
      {PARTICLES.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full opacity-20"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: `linear-gradient(135deg, #6366f1, #a855f7)`,
            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite alternate`,
          }}
        />
      ))}

      {/* Gradient orbs */}
      <div className="absolute top-1/4 -left-32 w-64 h-64 bg-indigo-300/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 -right-32 w-64 h-64 bg-fuchsia-300/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-violet-200/10 rounded-full blur-3xl" />

      <div className="relative z-10 text-center px-6 max-w-lg">
        {/* Big 404 with glitch effect */}
        <div className="relative mb-6">
          <h1
            className="text-[10rem] sm:text-[12rem] font-black leading-none select-none"
            style={{
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 30%, #a855f7 60%, #d946ef 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: glitch ? 'blur(2px)' : 'none',
              transform: glitch ? 'translate(2px, -2px)' : 'none',
              transition: 'all 0.05s',
            }}
          >
            404
          </h1>

          {/* Glitch overlay layers */}
          {glitch && (
            <>
              <h1
                className="absolute inset-0 text-[10rem] sm:text-[12rem] font-black leading-none select-none"
                style={{
                  background: 'linear-gradient(135deg, #ec4899, #f43f5e)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  transform: 'translate(-3px, 1px)',
                  opacity: 0.7,
                  clipPath: 'inset(20% 0 30% 0)',
                }}
              >
                404
              </h1>
              <h1
                className="absolute inset-0 text-[10rem] sm:text-[12rem] font-black leading-none select-none"
                style={{
                  background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  transform: 'translate(3px, -1px)',
                  opacity: 0.7,
                  clipPath: 'inset(50% 0 10% 0)',
                }}
              >
                404
              </h1>
            </>
          )}
        </div>

        {/* Broken cable icon */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="h-px flex-1 max-w-[80px] bg-gradient-to-r from-transparent to-indigo-300" />
          <div className="w-12 h-12 rounded-2xl bg-white shadow-lg shadow-indigo-100 flex items-center justify-center border border-slate-100">
            <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m7.532 7.532l3.29 3.29M3 3l18 18"
              />
            </svg>
          </div>
          <div className="h-px flex-1 max-w-[80px] bg-gradient-to-l from-transparent to-violet-300" />
        </div>

        {/* Text */}
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-3">
          Страница не найдена
        </h2>
        <p className="text-slate-500 mb-8 leading-relaxed">
          Кажется, эта страница решила взять отпуск.
          <br className="hidden sm:block" />
          Давайте вернём вас на правильный путь.
        </p>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <button
            onClick={() => navigate('/')}
            className="btn-primary px-8 py-3 text-sm font-semibold w-full sm:w-auto"
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              На главную
            </span>
          </button>
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary px-8 py-3 text-sm font-semibold w-full sm:w-auto"
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Назад
            </span>
          </button>
          <button
            onClick={() => navigate('/catalog')}
            className="btn-ghost px-8 py-3 text-sm font-semibold text-indigo-600 w-full sm:w-auto"
          >
            Каталог задач
          </button>
        </div>

        {/* Countdown */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
          Автоматический переход на главную через {countdown} сек.
        </div>
      </div>
    </div>
  );
}
