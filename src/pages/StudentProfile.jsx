import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { calculateStudentLevel } from '../lib/db';
import { ReviewsSection } from '../components/ui/Reviews';
import { STUDENT_THEMES } from '../lib/themes';

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { users, currentUser, findOrCreateDirectChat } = useApp();
  const [selectedProject, setSelectedProject] = useState(null);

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

  const theme = STUDENT_THEMES[student.profileTheme] || STUDENT_THEMES.Indigo;
  const level = student.role === 'student' ? calculateStudentLevel(student.experience || 0) : null;
  const portfolio = Array.isArray(student.portfolio) ? student.portfolio : [];

  const handleChat = async () => {
    if (!currentUser) { navigate('/login'); return; }
    const chat = await findOrCreateDirectChat(student.id);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  return (
    <div className={`min-h-screen ${theme.bg} transition-colors duration-500 pb-20`}>
      <div className="page-container py-8 max-w-5xl">
        <button onClick={() => navigate(-1)} className={`mb-6 text-sm font-black uppercase tracking-widest flex items-center gap-2 ${theme.text} hover:opacity-70 transition-opacity`}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Назад к поиску
        </button>

        {/* Profile card */}
        <div className={`card p-10 mb-8 border-none ${theme.card} ${theme.shadow} relative overflow-hidden group`}>
          <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-br ${theme.gradient} opacity-5 rounded-full -mr-32 -mt-32 blur-3xl`} />
          
          <div className="flex flex-col md:flex-row items-center md:items-start gap-10 relative z-10">
            <div className={`w-32 h-32 rounded-[2.5rem] bg-gradient-to-br ${theme.gradient} flex items-center justify-center shadow-2xl shadow-indigo-500/20 shrink-0 transform group-hover:rotate-3 transition-transform duration-500`}>
              <span className="text-white font-black text-5xl">{student.name.charAt(0)}</span>
            </div>
            
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                <h1 className={`text-4xl font-black tracking-tight ${theme.text}`}>{student.name}</h1>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  <span className={`px-3 py-1 bg-gradient-to-r ${theme.gradient} text-white rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/10`}>Студент</span>
                  <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-200">{level}</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className={`flex items-center gap-2 justify-center md:justify-start ${theme.desc} font-medium`}>
                  <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  {student.email}
                </div>
                
                {student.institution && (
                  <div className={`flex items-center gap-2 justify-center md:justify-start ${theme.desc} font-medium`}>
                    <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /></svg>
                    {student.institution}
                  </div>
                )}
                
                <div className="flex items-center gap-2 justify-center md:justify-start pt-2">
                   <div className={`px-4 py-2 bg-slate-50 rounded-2xl border ${theme.border} flex items-center gap-2`}>
                      <span className={`text-lg font-black ${theme.text}`}>{student.experience || 0}</span>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Опыт XP</span>
                   </div>
                </div>
              </div>
            </div>

            {currentUser?.id !== student.id && (
              <button onClick={handleChat} className={`px-8 py-4 bg-gradient-to-r ${theme.gradient} text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all`}>
                Связаться
              </button>
            )}
          </div>
        </div>

        {/* Portfolio Showcase */}
        <div className="mt-16">
          <div className="flex items-center justify-between mb-10">
            <div>
               <h2 className={`text-4xl font-black tracking-tight flex items-center gap-4 ${theme.text}`}>
                 <span className={`w-3 h-10 rounded-full bg-gradient-to-b ${theme.gradient}`} /> 
                 Показ работ
               </h2>
            </div>
            <span className={`px-5 py-2 rounded-2xl text-xs font-black uppercase tracking-widest ${theme.card} ${theme.border} ${theme.text} shadow-sm`}>
              {portfolio.length} кейсов
            </span>
          </div>

          {portfolio.length === 0 ? (
            <div className={`text-center py-24 rounded-[3rem] border-2 border-dashed ${theme.border} opacity-50`}>
              <p className={`text-xl font-black ${theme.text} mb-2 uppercase tracking-widest`}>Кейсы в разработке</p>
              <p className={theme.desc}>Студент еще заполняет свое профессиональное портфолио.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {portfolio.map((item, i) => (
                <div key={i} onClick={() => setSelectedProject(item)} className={`group ${theme.card} rounded-[2rem] p-6 flex flex-col lg:flex-row gap-8 hover:shadow-xl transition-all duration-300 border ${theme.border} relative overflow-hidden cursor-pointer`}>
                  {/* Image / Cover Area */}
                  <div className="w-full lg:w-[320px] shrink-0 h-[220px] bg-slate-100 rounded-2xl overflow-hidden relative shadow-sm">
                     {item.imageUrl ? (
                       <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                     ) : (
                       <div className={`w-full h-full bg-gradient-to-br ${theme.gradient} flex items-center justify-center`}>
                          <span className="text-white font-black text-4xl opacity-20">{item.title?.charAt(0) || 'P'}</span>
                       </div>
                     )}
                     <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
                       {item.role && (
                         <div className="bg-white px-3 py-1 rounded-lg shadow-sm border border-white/20">
                            <span className="text-[8px] font-black uppercase tracking-widest text-indigo-600">{item.role}</span>
                         </div>
                       )}
                       <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg shadow-sm max-w-[200px] border border-white/10">
                          <span className="text-[9px] font-bold text-white truncate block tracking-tight">{item.title}</span>
                       </div>
                     </div>
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 flex flex-col min-w-0">
                     <div className="flex justify-between items-start mb-3">
                        <h3 className={`text-2xl font-black tracking-tight group-hover:text-indigo-600 transition-colors truncate ${theme.text}`}>{item.title}</h3>
                        {item.link && (
                           <a href={item.link} target="_blank" rel="noreferrer" className={`shrink-0 p-2 bg-slate-900 text-white rounded-xl hover:bg-indigo-600 transition-colors`}>
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 4h6m0 0v6m0-6L10 14"/></svg>
                           </a>
                        )}
                     </div>
                     
                     {item.description && <p className={`mb-4 leading-relaxed text-sm line-clamp-3 ${theme.desc}`}>{item.description}</p>}
                     
                     {item.achievements && (
                       <div className="mb-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                          <span className="text-[8px] font-black uppercase text-amber-500 tracking-widest block mb-1">🏁 Результат:</span>
                          <p className={`text-xs font-semibold leading-relaxed ${theme.text}`}>{item.achievements}</p>
                       </div>
                     )}

                     <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 border-t border-slate-50">
                         {(() => {
                           let techs = [];
                           try {
                             if (Array.isArray(item.technologies)) techs = item.technologies;
                             else if (typeof item.technologies === 'string' && item.technologies.trim()) techs = JSON.parse(item.technologies);
                           } catch(e) { techs = []; }
                           
                           return techs.slice(0, 5).map((t, idx) => (
                              <span key={idx} className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase border ${theme.border} ${theme.desc} tracking-wider bg-white/50`}>
                                {t}
                              </span>
                           ));
                         })()}
                         {(() => {
                           let techs = [];
                           try {
                             if (Array.isArray(item.technologies)) techs = item.technologies;
                             else if (typeof item.technologies === 'string' && item.technologies.trim()) techs = JSON.parse(item.technologies);
                           } catch(e) { techs = []; }
                           return techs.length > 5 ? <span className="text-[9px] font-black text-slate-400">+{techs.length-5}</span> : null;
                         })()}
                     </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedProject && <ProjectDetailsModal item={selectedProject} onClose={() => setSelectedProject(null)} />}

        {/* Reviews Section */}
        <div className="mt-20">
           <ReviewsSection userId={student.id} title="Оценка сообщества" />
        </div>
      </div>
    </div>
  );
}

// ─── Project Details Modal ─────────────────────────────────────
function ProjectDetailsModal({ item, onClose }) {
  if (!item) return null;

  const getTechs = () => {
    try {
      if (Array.isArray(item.technologies)) return item.technologies;
      if (typeof item.technologies === 'string' && item.technologies.trim()) return JSON.parse(item.technologies);
    } catch(e) {}
    return [];
  };
  
  const techs = getTechs();
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-fade-in" onClick={onClose} />
      
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-[2rem] shadow-2xl overflow-hidden animate-scale-in flex flex-col">
        {/* Header with Close */}
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/30 backdrop-blur-md rounded-full text-white transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/></svg>
        </button>

        <div className="overflow-y-auto scrollbar-thin flex-1">
          {/* Hero Banner - COMPACTED */}
          <div className="h-[200px] sm:h-[300px] relative shrink-0">
            {item.imageUrl ? (
              <img src={item.imageUrl} className="w-full h-full object-cover" alt={item.title} />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center">
                <span className="text-white font-black text-6xl opacity-20">{item.title?.charAt(0)}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-70" />
            <div className="absolute bottom-6 left-8 right-8">
               <div className="flex flex-wrap gap-2 mb-2">
                 {item.role && <span className="px-3 py-1 bg-indigo-500 text-white rounded-lg text-[8px] font-black uppercase tracking-widest">{item.role}</span>}
                 {techs.slice(0,3).map((t, idx) => (
                   <span key={idx} className="px-3 py-1 bg-white/20 backdrop-blur-md text-white rounded-lg text-[8px] font-black uppercase border border-white/20">{t}</span>
                 ))}
               </div>
               <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">{item.title}</h2>
            </div>
          </div>

          {/* Content Body - TIGHTER PADDING */}
          <div className="p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div>
                <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-3">
                  <span className="w-8 h-px bg-slate-200" /> О проекте
                </h3>
                <p className="text-base text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">
                  {item.description || 'Данные о проекте обрабатываются...'}
                </p>
              </div>

              {item.achievements && (
                <div className="p-6 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex gap-5 items-start relative overflow-hidden group">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-md shrink-0">
                    <span className="text-xl">⚡</span>
                  </div>
                  <div>
                    <h4 className="text-[8px] font-black text-indigo-600 uppercase tracking-widest mb-1">Результат</h4>
                    <p className="text-base text-slate-800 font-bold leading-snug">{item.achievements}</p>
                  </div>
                </div>
              )}

              {item.reviewText && (
                <div className="p-8 bg-slate-900 rounded-3xl shadow-lg relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-6 opacity-5">
                      <svg className="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21L14.017 18C14.017 16.8954 14.9124 16 16.017 16H19.017C19.5693 16 20.017 15.5523 20.017 15V9C20.017 8.44772 19.5693 8 19.017 8H16.017C15.4647 8 15.017 8.44772 15.017 9V12C15.017 12.5523 14.5693 13 14.017 13H12.017V21H14.017ZM6.017 21L6.017 18C6.017 16.8954 6.91243 16 8.017 16H11.017C11.5693 16 12.017 15.5523 12.017 15V9C12.017 8.44772 11.5693 8 11.017 8H8.017C7.46472 8 7.017 8.44772 7.017 9V12C7.017 12.5523 6.56929 13 6.017 13H4.017V21H6.017Z" /></svg>
                   </div>
                   <div className="relative z-10">
                      <p className="text-lg text-white font-medium italic mb-6 leading-relaxed">"{item.reviewText}"</p>
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-black">
                            {item.reviewAuthor?.charAt(0) || 'K'}
                         </div>
                         <div>
                            <p className="text-white font-bold text-[11px] uppercase tracking-wider">{item.reviewAuthor || 'Заказчик'}</p>
                            <p className="text-indigo-400 text-[9px] font-black uppercase tracking-tighter">Рекомендация</p>
                         </div>
                      </div>
                   </div>
                </div>
              )}

              {/* Gallery - COMPACTED */}
              {item.galleryUrls && item.galleryUrls.length > 0 && (
                <div>
                  <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-3">
                    <span className="w-8 h-px bg-slate-200" /> Визуализация
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {item.galleryUrls.map((url, i) => (
                      <div key={i} className="rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
                        <img src={url} className="w-full h-auto object-cover" alt={`Gallery ${i}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar info - COMPACTED */}
            <div className="space-y-8">
               {techs.length > 0 && (
                 <div>
                    <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 underline decoration-indigo-500 underline-offset-4 decoration-2">Технологии</h4>
                    <div className="flex flex-wrap gap-1.5">
                       {techs.map((t, i) => (
                         <span key={i} className="px-3 py-1.5 bg-slate-50 text-slate-700 rounded-lg text-[9px] font-bold uppercase border border-slate-100 tracking-tight">{t}</span>
                       ))}
                    </div>
                 </div>
               )}

               {item.link && (
                 <div className="pt-4 border-t border-slate-100">
                    <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4 text-center">Проект в сети</h4>
                    <a href={item.link} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg active:scale-95 group">
                      Live Preview
                      <svg className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                    </a>
                 </div>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
