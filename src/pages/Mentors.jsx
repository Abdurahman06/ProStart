import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Modal from '../components/ui/Modal';

const EXPERTISES = ['Web Development', 'UI/UX Design', 'Data Science', 'Marketing'];

const avatarColors = ['from-indigo-400 to-violet-500', 'from-pink-400 to-rose-500', 'from-teal-400 to-cyan-500', 'from-amber-400 to-orange-500'];

function MentorCard({ mentor, onChat, onViewProfile }) {
  const colorIdx = mentor.id % avatarColors.length;
  return (
    <div className="card p-6 flex flex-col gap-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex items-center gap-4">
        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${avatarColors[colorIdx]} flex items-center justify-center shadow-md flex-shrink-0`}>
          <span className="text-white font-black text-xl">{mentor.name.charAt(0)}</span>
        </div>
        <div>
          <h3 className="font-bold text-slate-800 text-lg leading-tight">{mentor.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="badge badge-role text-[10px]">Ментор</span>
            {mentor.reviewCount > 0 && (
              <div className="flex items-center gap-1 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-100">
                <span className="text-amber-500 text-[10px]">★</span>
                <span className="text-[10px] font-black text-amber-700">{mentor.averageRating}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="inline-flex">
        <span className="badge bg-amber-50 text-amber-700 border border-amber-100">
          {mentor.expertise || 'Общая экспертиза'}
        </span>
      </div>

      <p className="text-sm text-slate-500 leading-relaxed flex-1">
        Опытный специалист в области <span className="font-medium text-slate-600">{mentor.expertise || 'разработки'}</span>,
        готов помочь с реальными проектами и направить в нужную сторону.
      </p>

      <div className="flex gap-2 pt-2 border-t border-slate-100">
        <button onClick={() => onChat(mentor.id)} className="btn-primary flex-1 text-sm">
          Написать
        </button>
        <button onClick={() => onViewProfile(mentor)} className="btn-secondary flex-1 text-sm">
          Профиль
        </button>
      </div>
    </div>
  );
}

export default function Mentors() {
  const { users, currentUser, findOrCreateDirectChat } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [expertise, setExpertise] = useState('');
  const [selectedMentor, setSelectedMentor] = useState(null);

  const mentors = useMemo(() => {
    return users
      .filter(u => u.role === 'mentor')
      .filter(m => {
        const matchSearch = !search ||
          m.name.toLowerCase().includes(search.toLowerCase()) ||
          (m.expertise && m.expertise.toLowerCase().includes(search.toLowerCase()));
        const matchExp = !expertise || m.expertise === expertise;
        return matchSearch && matchExp;
      });
  }, [users, search, expertise]);

  const handleChat = (mentorId) => {
    if (!currentUser) { navigate('/login'); return; }
    navigate('/messenger', { state: { mentorId } });
  };

  return (
    <div className="page-container py-8">
      <div className="flex gap-8">
        {/* Sidebar */}
        <aside className="w-72 shrink-0 hidden lg:block">
          <div className="card p-5 sticky top-24">
            <h2 className="text-lg font-bold text-slate-800 mb-5">Найти ментора</h2>

            <div className="form-group">
              <label className="form-label text-xs uppercase tracking-wide text-slate-400">Поиск</label>
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  className="input-field pl-10 text-sm"
                  placeholder="Имя или специализация"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label text-xs uppercase tracking-wide text-slate-400">Экспертиза</label>
              <select className="input-field text-sm" value={expertise} onChange={e => setExpertise(e.target.value)}>
                <option value="">Все области</option>
                {EXPERTISES.map(ex => <option key={ex} value={ex}>{ex}</option>)}
              </select>
            </div>

            <div className="mt-5 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <p className="text-xs text-indigo-700 leading-relaxed">
                Свяжитесь с профессионалом напрямую для консультации или наставничества.
              </p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          {/* Mobile search */}
          <div className="lg:hidden mb-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                className="input-field pl-10 text-sm"
                placeholder="Поиск ментора..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-slate-800">Сообщество менторов</h1>
            <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {mentors.length} {mentors.length === 1 ? 'ментор' : 'менторов'}
            </span>
          </div>

          {mentors.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="text-4xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Менторы не найдены</h3>
              <p className="text-slate-400 text-sm">Попробуйте изменить критерии поиска</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {mentors.map(mentor => (
                <MentorCard
                  key={mentor.id}
                  mentor={mentor}
                  onChat={handleChat}
                  onViewProfile={setSelectedMentor}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mentor profile modal */}
      <Modal
        isOpen={!!selectedMentor}
        onClose={() => setSelectedMentor(null)}
        title="Профиль ментора"
        maxWidth="max-w-md"
      >
        {selectedMentor && (
          <div>
            <div className="flex items-center gap-4 mb-5">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${avatarColors[selectedMentor.id % avatarColors.length]} flex items-center justify-center shadow-md flex-shrink-0`}>
                <span className="text-white font-black text-2xl">{selectedMentor.name.charAt(0)}</span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">{selectedMentor.name}</h3>
                <span className="badge badge-role text-xs">Ментор</span>
              </div>
            </div>

            <div className="mb-4 flex items-center gap-3">
              <span className="badge bg-amber-50 text-amber-700 border border-amber-100 text-sm">
                {selectedMentor.expertise || 'Общая экспертиза'}
              </span>
              {selectedMentor.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                  <span className="text-amber-500 text-sm">★</span>
                  <span className="text-sm font-black text-slate-700">{selectedMentor.averageRating}</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase ml-1">{selectedMentor.reviewCount} отзывов</span>
                </div>
              )}
            </div>

            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              Опытный специалист в области <span className="font-medium">{selectedMentor.expertise || 'разработки'}</span>,
              готов помочь с реальными проектами и направить в нужную сторону.
            </p>

            <button
              onClick={() => { handleChat(selectedMentor.id); setSelectedMentor(null); }}
              className="btn-primary w-full"
            >
              Написать ментору
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
