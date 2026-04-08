import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { calculateStudentLevel } from '../lib/db';

const avatarColors = ['from-indigo-400 to-violet-500', 'from-pink-400 to-rose-500', 'from-teal-400 to-cyan-500', 'from-amber-400 to-orange-500'];

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { users, currentUser, findOrCreateDirectChat } = useApp();

  const student = users.find(u => u.id === parseInt(id) && u.role === 'student');

  if (!student) {
    return (
      <div className="page-container py-16 text-center">
        <div className="text-5xl mb-4">👤</div>
        <h2 className="text-2xl font-bold text-slate-700 mb-2">Студент не найден</h2>
        <button onClick={() => navigate(-1)} className="btn-primary mt-4">Назад</button>
      </div>
    );
  }

  const level = student.level || calculateStudentLevel(student.experience || 0);
  const portfolio = Array.isArray(student.portfolio) ? student.portfolio : [];
  const colorIdx = student.id % avatarColors.length;

  const handleChat = async () => {
    if (!currentUser) { navigate('/login'); return; }
    if (currentUser.role !== 'mentor') return;
    const chat = await findOrCreateDirectChat(student.id);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  return (
    <div className="page-container py-8 max-w-3xl">
      <button onClick={() => navigate(-1)} className="btn-ghost mb-6 text-sm">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Назад
      </button>

      {/* Profile card */}
      <div className="card p-8 mb-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${avatarColors[colorIdx]} flex items-center justify-center shadow-lg shrink-0`}>
            <span className="text-white font-black text-4xl">{student.name.charAt(0)}</span>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-bold text-slate-800 mb-1">{student.name}</h1>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start mb-3">
              <span className="badge badge-role">Студент</span>
              <span className="badge bg-violet-50 text-violet-700 border border-violet-100">{level}</span>
            </div>
            <p className="text-sm text-slate-500">{student.email}</p>
            {typeof student.experience === 'number' && (
              <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="text-sm font-semibold text-slate-700">{student.experience} XP</span>
              </div>
            )}
          </div>
          {currentUser?.role === 'mentor' && (
            <button onClick={handleChat} className="btn-primary shrink-0">
              Написать студенту
            </button>
          )}
        </div>
      </div>

      {/* Portfolio */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-slate-800">Портфолио</h2>
          <span className="badge bg-slate-100 text-slate-500">{portfolio.length} проектов</span>
        </div>

        {portfolio.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <div className="text-4xl mb-3">📁</div>
            <p className="text-sm">Портфолио пока пусто</p>
          </div>
        ) : (
          <div className="space-y-4">
            {portfolio.map((item, i) => (
              <div key={i} className="p-4 border-l-4 border-indigo-400 bg-indigo-50/50 rounded-r-xl">
                <h3 className="font-semibold text-slate-800 mb-1">{item.title || `Проект ${i + 1}`}</h3>
                {item.description && <p className="text-sm text-slate-500 mb-2">{item.description}</p>}
                {item.link && (
                  <a href={item.link} target="_blank" rel="noreferrer" className="text-indigo-600 text-sm font-medium hover:underline">
                    Посмотреть →
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
