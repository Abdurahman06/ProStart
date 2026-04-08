import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="page-container py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">P</span>
            </div>
            <span className="text-lg font-bold gradient-text">ProStart</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <Link to="/catalog" className="hover:text-indigo-600 transition-colors">Задачи</Link>
            <Link to="/mentors" className="hover:text-indigo-600 transition-colors">Менторы</Link>
            <a href="#" className="hover:text-indigo-600 transition-colors">Контакты</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Политика</a>
          </div>
          <p className="text-sm text-slate-400">&copy; 2025 ProStart. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
