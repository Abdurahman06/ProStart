import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';

export function StarRating({ value, onChange, readonly = false, size = "w-5 h-5" }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onClick={() => !readonly && onChange?.(i)}
          className={`${readonly ? '' : 'cursor-pointer hover:scale-110'} transition-transform`}
          disabled={readonly}
        >
          <svg className={`${size} ${i <= value ? 'text-amber-400' : 'text-slate-200'}`} fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function ReviewsSection({ userId, title = "Отзывы" }) {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ count: 0, average: 0 });

  useEffect(() => {
    if (userId) {
      api.getReviews(userId).then(setReviews).catch(() => {});
      api.getReviewStats(userId).then(setStats).catch(() => {});
    }
  }, [userId]);

  if (stats.count === 0 && reviews.length === 0) return null;

  return (
    <div className="mt-12 bg-white rounded-[2.5rem] border border-slate-100 p-6 sm:p-10 shadow-xl shadow-slate-200/40 relative overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
        <div className="max-w-md">
          <h2 className="text-3xl font-black text-slate-900 flex items-center gap-3">
            <span className="w-2.5 h-10 bg-indigo-600 rounded-full" />
            {title}
          </h2>
          <p className="text-slate-500 font-medium mt-3 leading-relaxed">Настоящие отзывы от студентов и компаний, с которыми вы работали вместе.</p>
        </div>
        
        <div className="flex items-center gap-6 bg-slate-50 px-6 py-4 rounded-[1.5rem] border border-slate-200 self-start lg:self-center shadow-sm">
          <div className="flex flex-col items-center">
             <StarRating value={Math.round(stats.average)} readonly size="w-4 h-4" />
             <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-slate-900">{stats.average > 0 ? stats.average.toFixed(1) : '—'}</span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">/ 5.0</span>
             </div>
          </div>
          <div className="w-px h-8 bg-slate-200" />
          <div className="flex flex-col">
             <span className="text-lg font-black text-slate-800 leading-none mb-1">{stats.count}</span>
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">отзывов</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {reviews.map(r => (
          <div key={r.id} className="p-8 bg-white border border-slate-100 rounded-[2.5rem] hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500 group relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg transform group-hover:rotate-3 transition-transform`}>
                  <span className="text-white font-black text-xl">{r.reviewerName?.charAt(0)}</span>
                </div>
                <div>
                  <span className="text-lg font-black text-slate-800 block mb-1">{r.reviewerName}</span>
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none flex items-center gap-2">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    {new Date(r.createdAt).toLocaleDateString('ru')}
                  </span>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100/50">
                 <StarRating value={r.rating} readonly size="w-3.5 h-3.5" />
              </div>
            </div>

            {r.comment && (
              <div className="relative z-10 bg-slate-50/50 p-6 rounded-2xl border border-slate-100/50 italic text-slate-600 text-base leading-relaxed font-medium">
                "{r.comment}"
              </div>
            )}

            {r.taskTitle && (
               <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-2 relative z-10">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Проект:</span>
                  <Link to={`/task/${r.taskId}`} className="text-sm font-black text-indigo-500 hover:text-indigo-600 transition-colors bg-indigo-50/50 px-3 py-1 rounded-lg">
                    {r.taskTitle}
                  </Link>
               </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
