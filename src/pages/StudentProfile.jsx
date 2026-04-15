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

  const level = student.role === 'student' ? calculateStudentLevel(student.experience || 0) : null;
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
            {student.institution && (
              <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start text-slate-600">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                </svg>
                <span className="text-sm font-medium">{student.institution}</span>
              </div>
            )}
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

      {/* Portfolio Showcase */}
      <div className="mt-12">
        <div className="flex items-center justify-between mb-8">
           <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-indigo-500" /> 
                Портфолио
              </h2>
           </div>
           <span className="bg-slate-100 text-slate-500 font-bold px-4 py-2 rounded-xl text-xs uppercase tracking-widest">{portfolio.length} проектов</span>
        </div>

        {portfolio.length === 0 ? (
          <div className="text-center py-20 bg-slate-50 rounded-[3rem] border border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
            </div>
            <p className="text-xl font-black text-slate-800 mb-2">Старт карьеры начался</p>
            <p className="text-slate-500 max-w-md mx-auto">Студент еще заполняет свое профессиональное портфолио.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {portfolio.map((item, i) => (
              <div key={i} className="group bg-white rounded-[2.5rem] border border-slate-100 p-8 flex flex-col md:flex-row gap-8 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 relative overflow-hidden">
                {/* Image / Cover Area */}
                <div className="w-full md:w-[350px] shrink-0 h-[250px] bg-slate-100 rounded-[2rem] overflow-hidden relative">
                   {item.imageUrl ? (
                     <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                   ) : (
                     <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center">
                        <span className="text-white font-black text-3xl opacity-50">{item.title?.charAt(0) || 'P'}</span>
                     </div>
                   )}
                   {/* Roles Badge Overlay */}
                   {item.role && (
                     <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">{item.role}</span>
                     </div>
                   )}
                </div>

                {/* Content Area */}
                <div className="flex-1 flex flex-col justify-between">
                   <div>
                      <h3 className="text-3xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors mb-4">{item.title || `Проект ${i + 1}`}</h3>
                      
                      {item.description && <p className="text-slate-600 mb-6 leading-relaxed whitespace-pre-wrap">{item.description}</p>}
                      
                      {item.achievements && (
                        <div className="mb-6 p-5 bg-amber-50/50 rounded-2xl border border-amber-100/50">
                           <span className="text-[10px] font-black uppercase text-amber-500 tracking-widest block mb-2">🏆 Основные достижения</span>
                           <p className="text-sm text-slate-700 italic">{item.achievements}</p>
                        </div>
                      )}

                      {/* Tech Stack */}
                      {item.technologies && Array.isArray(item.technologies) && item.technologies.length > 0 && (
                         <div className="flex flex-wrap gap-2 mb-6">
                           {item.technologies.map((t, idx) => (
                              <span key={idx} className="px-3 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black uppercase text-slate-500 tracking-wider">
                                {t}
                              </span>
                           ))}
                         </div>
                      )}
                   </div>

                   {/* Gallery Thumbnails (if any) and Link */}
                   <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-2">
                        {item.galleryUrls && Array.isArray(item.galleryUrls) && item.galleryUrls.map((gImg, idx) => (
                           <div key={idx} className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden border-2 border-white shadow-sm hover:scale-150 transform transition-transform origin-bottom cursor-pointer relative z-10 hover:z-20">
                              <img src={gImg} alt="Gallery item" className="w-full h-full object-cover" />
                           </div>
                        ))}
                      </div>
                      
                      {item.link && (
                         <a href={item.link} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-indigo-600 transition-colors">
                           Смотреть проект
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                         </a>
                      )}
                   </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
