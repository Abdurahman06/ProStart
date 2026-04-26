import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import { isUserApplicant } from '../lib/db';
import ApplyModal from '../components/ui/ApplyModal';
import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { StarRating } from '../components/ui/Reviews';
import Modal from '../components/ui/Modal';

const difficultyColors = {
  'Легчайший': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Легкий': 'bg-sky-50 text-sky-700 border-sky-200',
  'Средний': 'bg-amber-50 text-amber-700 border-amber-200',
  'Сложный': 'bg-red-50 text-red-700 border-red-200',
};

function Timer({ targetDate }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!targetDate) return;
    const interval = setInterval(() => {
      const now = new Date();
      const target = new Date(targetDate);
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft('Срок истёк');
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(`${days}д ${hours}ч ${mins}м ${secs}с`);
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  return <span className="font-mono text-xl font-black tracking-widest text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">{timeLeft || '--:--:--'}</span>;
}

export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { 
    tasks, currentUser, applyToTask, findOrCreateChatByTask, chats, users, assignTask,
    provideInstructions, startTask, submitWork, requestRevision, completeTask,
    sendMentorshipOffer, acceptMentorshipOffer, rejectMentorshipOffer
  } = useApp();
  const notify = useNotify();
  const [applyOpen, setApplyOpen] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [selectedMentor, setSelectedMentor] = useState('');
  const [mentorShare, setMentorShare] = useState(20);

  // States for deal process inputs
  const [instructionText, setInstructionText] = useState('');
  const [workResultText, setWorkResultText] = useState('');
  const [revisionNotesText, setRevisionNotesText] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Mentorship UI states
  const [mentorshipOpen, setMentorshipOpen] = useState(false);
  const [targetMentorId, setTargetMentorId] = useState('');
  const [offerPct, setOfferPct] = useState(20);
  const [offerDesc, setOfferDesc] = useState('');
  const [mentorshipOffers, setMentorshipOffers] = useState([]);
  const [fetchingOffers, setFetchingOffers] = useState(false);

  // Review states
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '', targetId: null });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  const mentors = users.filter(u => u.role === 'mentor');

  const refreshOffers = async () => {
    try {
      setFetchingOffers(true);
      const res = await api.getMentorshipOffers();
      setMentorshipOffers(res.filter(o => o.task_id === parseInt(id)));
    } catch (err) {
      console.error('Fetch offers error:', err);
    } finally {
      setFetchingOffers(false);
    }
  };

  useEffect(() => {
    refreshOffers();
  }, [id]);

  const task = tasks.find(t => t.id === parseInt(id));

  if (!task) {
    return (
      <div className="page-container py-16 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
          <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-700 mb-2">Задача не найдена</h2>
        <p className="text-slate-400 mb-6">Возможно, она была удалена или вы перешли по неверной ссылке.</p>
        <button onClick={() => navigate('/catalog')} className="btn-primary">
          Вернуться в каталог
        </button>
      </div>
    );
  }

  const isApplicant = currentUser && isUserApplicant(task, currentUser.id);
  const isAssigned = currentUser && task.assignedTo === currentUser.id;
  const isOwner = currentUser && task.companyId === currentUser.id;

  const currentMentorship = mentorshipOffers.find(o => o.status === 'accepted');
  const isMentor = currentUser && currentMentorship && currentMentorship.mentor_id === currentUser.id;
  
  const pendingOffer = mentorshipOffers.find(o => o.status === 'pending');
  const isMentorInvited = pendingOffer && pendingOffer.mentor_id === currentUser?.id;

  // Student can only chat with the company if the company has already replied
  // to the application (= sent at least one message in the task chat).
  const taskChatWithCompany = currentUser && chats.find(c =>
    c.taskId === task.id &&
    c.participants.includes(currentUser.id) &&
    c.participants.includes(task.companyId)
  );
  const companyHasReplied = !!taskChatWithCompany?.messages?.some(m => m.senderId === task.companyId);

  const handleApplySubmit = async (data) => {
    const res = await applyToTask(task.id, data);
    if (res.success) {
      notify.success('Отклик успешно отправлен!');
      setApplyOpen(false);
    } else notify.error(res.error);
  };

  const handleChat = async () => {
    const chat = await findOrCreateChatByTask(task.id);
    if (chat) navigate('/messenger', { state: { chatId: chat.id } });
  };

  const handleAssign = async (userId) => {
    setAssigning(userId);
    const res = await assignTask(task.id, userId, selectedMentor, mentorShare);
    setAssigning(null);
    if (res.success) notify.success('Исполнитель назначен!');
    else notify.error(res.error);
  };

  const handleHireMentor = async () => {
    if (!targetMentorId) return notify.error('Выберите ментора');
    setLoading(true);
    const res = await sendMentorshipOffer({
      taskId: parseInt(id),
      mentorId: parseInt(targetMentorId),
      sharePct: parseInt(offerPct),
      description: offerDesc
    });
    setLoading(true); // Wait for refresh actually
    await refreshOffers();
    setLoading(false);
    if (res.success) {
      notify.success('Предложение отправлено ментору!');
      setMentorshipOpen(false);
    } else notify.error(res.error);
  };

  const handleAcceptOffer = async (offerId) => {
    setLoading(true);
    const res = await acceptMentorshipOffer(offerId);
    if (res.success) {
      notify.success('Наставничество принято!');
      await refreshOffers();
    } else notify.error(res.error);
    setLoading(false);
  };

  const handleRejectOffer = async (offerId) => {
    setLoading(true);
    const res = await rejectMentorshipOffer(offerId);
    if (res.success) notify.success('Отклонено');
    else notify.error(res.error);
    await refreshOffers();
    setLoading(false);
  };

  const handleProvideInstructions = async () => {
    if (!instructionText) return notify.error('Введите инструкции');
    setLoading(true);
    const res = await provideInstructions(task.id, instructionText);
    setLoading(false);
    if (res.success) notify.success('Инструкции предоставлены!');
    else notify.error(res.error);
  };

  const handleStartTask = async () => {
    setLoading(true);
    const res = await startTask(task.id);
    setLoading(false);
    if (res.success) notify.success('Работа начата!');
    else notify.error(res.error);
  };

  const handleSubmitWork = async () => {
    if (!workResultText) return notify.error('Опишите результат работы');
    setLoading(true);
    const res = await submitWork(task.id, workResultText, selectedFiles);
    setLoading(false);
    if (res.success) {
      notify.success('Работа сдана на проверку!');
      setSelectedFiles([]);
    } else notify.error(res.error);
  };

  const handleRequestRevision = async () => {
    if (!revisionNotesText) return notify.error('Опишите, что нужно исправить');
    setLoading(true);
    const res = await requestRevision(task.id, revisionNotesText);
    setLoading(false);
    if (res.success) notify.success('Отправлено на доработку');
    else notify.error(res.error);
  };

  const handleCompleteTask = async () => {
    setLoading(true);
    const res = await completeTask(task.id);
    setLoading(false);
    if (res.success) notify.success('Проект успешно завершен!');
    else notify.error(res.error);
  };
  
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.targetId) return;
    setSubmittingReview(true);
    try {
      const res = await api.createReview({
        taskId: task.id,
        targetId: reviewForm.targetId,
        rating: reviewForm.rating,
        comment: reviewForm.comment
      });
      notify.success('Отзыв опубликован!');
      setReviewModalOpen(false);
      setReviewForm({ rating: 5, comment: '', targetId: null });
    } catch (err) {
      notify.error(err.message || 'Ошибка публикации отзыва.');
    }
    setSubmittingReview(false);
  };

  const getStatusInfo = (status) => {
    switch(status) {
      case 'Open': return { label: 'Открыта', color: 'badge-status-open', icon: '🌐' };
      case 'Assigned': return { label: 'Ожидает начала', color: 'bg-blue-50 text-blue-700 border-blue-200', icon: '👤' };
      case 'In Progress': return { label: 'В работе', color: 'badge-status-progress', icon: '⚡' };
      case 'Review': return { label: 'На проверке', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: '👀' };
      case 'Revision': return { label: 'На доработке', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: '🔄' };
      case 'Completed': return { label: 'Завершена', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '✅' };
      default: return { label: status, color: 'badge-status-open', icon: '📄' };
    }
  };

  const statusInfo = getStatusInfo(task.status);

  return (
    <div className="page-container py-12 px-4 max-w-7xl mx-auto">
      {/* Upper Navigation & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <button onClick={() => navigate(-1)} className="group flex items-center gap-3 text-slate-400 hover:text-slate-900 transition-all font-black uppercase text-[10px] tracking-widest">
           <div className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center group-hover:border-slate-900 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
           </div>
           Назад к списку
        </button>
        <div className="flex items-center gap-3">
          {task.assignedTo && (isOwner || isAssigned) && task.status !== 'Open' && (
            <button
              onClick={handleChat}
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-2 shadow-sm transition-colors"
              title={isOwner ? 'Открыть чат с исполнителем' : 'Открыть чат с заказчиком'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Чат
            </button>
          )}
          <div className={`px-6 py-2.5 rounded-2xl border ${statusInfo.color} font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-2 shadow-sm`}>
             <span>{statusInfo.icon}</span>
             {statusInfo.label}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main Content (Left Column) */}
        <div className="lg:col-span-2">
          <div className="bg-slate-900 rounded-[3rem] p-10 md:p-14 text-white relative overflow-hidden shadow-2xl shadow-slate-900/40">
            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <span className="px-4 py-1.5 bg-white/10 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest border border-white/10">{task.categoryName}</span>
                <span className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${difficultyColors[task.difficultyName] || 'bg-white/10 text-white border-white/10'}`}>
                   {task.difficultyName}
                </span>
                {task.isPremium && <span className="px-4 py-1.5 bg-amber-500 text-slate-900 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-amber-500/20">PREMIUM</span>}
              </div>

              <h1 className="text-4xl md:text-5xl font-black mb-8 leading-tight tracking-tight">{task.title}</h1>
              
              <div className="prose prose-invert max-w-none">
                <p className="text-slate-400 text-lg leading-relaxed font-medium mb-10">{task.description}</p>
              </div>

              {/* Interaction Panel (Contextual) */}
              <div className="mt-12 pt-12 border-t border-white/5 relative">
                  
                  {/* GUEST / APPLICANT VIEW */}
                  {!currentUser?.role && (
                    <div className="bg-white/5 p-8 rounded-3xl text-center border border-white/5">
                       <p className="text-slate-400 text-sm font-bold mb-6">Войдите как студент, чтобы откликнуться на этот проект</p>
                       <button onClick={() => navigate('/auth')} className="btn-primary w-full py-4">Войти в систему</button>
                    </div>
                  )}

                  {currentUser?.role === 'student' && !isAssigned && (
                    <div className="flex flex-col sm:flex-row gap-4">
                       <button
                         onClick={() => setApplyOpen(true)}
                         disabled={isApplicant}
                         className={`flex-1 py-5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${
                            isApplicant ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/20 active:scale-95'
                         }`}
                       >
                          {isApplicant ? 'Вы уже откликнулись' : 'Откликнуться на проект'}
                       </button>
                       {companyHasReplied && (
                         <button onClick={handleChat} className="px-10 py-5 bg-white/5 border border-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white/10 transition-all">
                            Написать заказчику
                         </button>
                       )}
                    </div>
                  )}

                  {/* ASSIGNED STUDENT VIEW (SAFE DEAL) */}
                  {isAssigned && (
                     <div className="space-y-6">
                        {task.status === 'Assigned' && (
                          <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/5 text-center">
                             <h4 className="text-xl font-black mb-2">Проект закреплен за вами</h4>
                             <p className="text-sm text-slate-400 mb-8 font-medium">Ознакомьтесь с инструкциями и нажмите «Приступить к работе», чтобы начать отсчет времени.</p>
                             <button onClick={handleStartTask} disabled={loading} className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-emerald-600/20 active:scale-95 transition-all">
                                Приступить к работе
                             </button>
                          </div>
                        )}

                        {(task.status === 'In Progress' || task.status === 'Revision') && (
                          <div className="space-y-8">
                             {/* Timer Widget */}
                             <div className="flex items-center justify-between p-8 bg-black/40 rounded-[2.5rem] border border-white/5 relative overflow-hidden">
                                <div>
                                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Оставшееся время:</span>
                                   <Timer targetDate={task.deadline} />
                                </div>
                                <div className="text-right">
                                   <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-2 block">Статус SafeDeal:</span>
                                   <span className="text-xs font-bold text-white uppercase tracking-widest">Бюджет заморожен</span>
                                </div>
                             </div>

                             {/* Work Submission Form */}
                             <div className="bg-white/5 p-8 rounded-[3.5rem] border border-white/5">
                                <label className="text-[11px] font-black text-white uppercase tracking-[0.2em] mb-4 block">Результат вашей работы:</label>
                                <textarea 
                                   className="w-full p-6 bg-slate-900/50 border border-white/5 rounded-[2rem] text-sm text-indigo-100 placeholder:text-slate-600 outline-none focus:border-indigo-500 transition-all min-h-[180px] mb-6 font-medium leading-relaxed"
                                   placeholder="Опишите выполненную работу, предоставьте ссылки на GitHub, Figma или другие ресурсы..."
                                   value={workResultText}
                                   onChange={e => setWorkResultText(e.target.value)}
                                />
                                
                                <div className="flex flex-col md:flex-row gap-4">
                                   <label className="flex-1 cursor-pointer group">
                                      <div className="w-full py-5 bg-white/5 border-2 border-dashed border-white/10 rounded-2xl flex items-center justify-center gap-3 text-slate-400 group-hover:bg-white/10 group-hover:border-indigo-500 transition-all">
                                         <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                         <span className="text-[10px] font-black uppercase tracking-widest">Прикрепить файлы (Zip, PDF...)</span>
                                      </div>
                                      <input 
                                         type="file" multiple className="hidden" 
                                         onChange={e => setSelectedFiles([...selectedFiles, ...Array.from(e.target.files)])}
                                      />
                                   </label>
                                   
                                   {selectedFiles.length > 0 && (
                                      <div className="space-y-2 max-h-[120px] overflow-y-auto pr-2 scrollbar-thin">
                                         {selectedFiles.map((file, i) => (
                                            <div key={i} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl">
                                               <span className="text-[10px] text-indigo-300 truncate max-w-[120px] font-bold">{file.name}</span>
                                               <button onClick={() => setSelectedFiles(selectedFiles.filter((_, idx) => idx !== i))} className="text-rose-500 hover:text-rose-400 p-1">
                                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                                               </button>
                                            </div>
                                         ))}
                                      </div>
                                   )}
                                </div>
                                <button onClick={handleSubmitWork} disabled={loading} className="w-full mt-6 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all">
                                   {loading ? 'ОТПРАВКА ДАННЫХ...' : 'Сдать проект на проверку'}
                                </button>
                             </div>
                          </div>
                        )}

                        {task.status === 'Review' && (
                          <div className="text-center py-6">
                             <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-indigo-500 mx-auto mb-4 border border-white/5">
                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                             </div>
                             <h4 className="text-white font-black">Проект на проверке</h4>
                             <p className="text-xs text-slate-500 mt-2">Заказчик изучает предоставленные материалы. Вы получите уведомление о решении.</p>
                          </div>
                        )}

                        {task.status === 'Completed' && (
                            <div className="text-center py-6 bg-emerald-500/5 rounded-3xl border border-emerald-500/10">
                               <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-emerald-500/20">
                                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                               </div>
                               <h4 className="text-white font-black text-xl mb-2">Проект успешно завершен</h4>
                               <p className="text-sm text-slate-400 mb-6 font-medium">Сделка закрыта, средства перечислены исполнителю.</p>
                               <button 
                                 onClick={() => {
                                   let defaultTarget = null;
                                   if (isOwner) defaultTarget = task.assignedTo;
                                   else if (isAssigned) defaultTarget = task.companyId;
                                   setReviewForm(f => ({ ...f, targetId: defaultTarget }));
                                   setReviewModalOpen(true);
                                 }}
                                 className="px-10 py-4 bg-white text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 active:scale-95 transition-all"
                               >
                                 Оставить отзыв
                               </button>
                            </div>
                         )}

                        {/* Mentorship Section for Student */}
                        {task.status !== 'Completed' && (
                          <div className="mt-8 pt-8 border-t border-white/5">
                             {!currentMentorship && !pendingOffer && (
                               <div className="flex items-center justify-between p-6 bg-indigo-600/10 border border-indigo-500/20 rounded-3xl">
                                  <div className="flex items-center gap-4">
                                     <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                     </div>
                                     <div>
                                        <h5 className="text-xs font-black text-white uppercase tracking-widest">Нужна помощь ментора?</h5>
                                        <p className="text-[10px] text-indigo-300 mt-1">Привлеките эксперта за процент от сделки</p>
                                     </div>
                                  </div>
                                  <button onClick={() => setMentorshipOpen(true)} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Нанять ментора</button>
                               </div>
                             )}
                             {pendingOffer && pendingOffer.student_id === currentUser.id && (
                               <div className="p-6 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                     <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                     </div>
                                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ожидание ответа от {users.find(u => u.id === pendingOffer.mentor_id)?.name}</span>
                                  </div>
                                  <button onClick={() => handleRejectOffer(pendingOffer.offer_id)} className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-rose-400">Отменить</button>
                               </div>
                             )}
                             {currentMentorship && (
                               <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl flex items-center gap-4">
                                  <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white">
                                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                  </div>
                                  <div>
                                     <h5 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Активное наставничество</h5>
                                     <p className="text-xs text-white mt-1">Ваш ментор: <span className="font-bold text-indigo-400">{users.find(u => u.id === currentMentorship.mentor_id)?.name}</span> ({currentMentorship.share_pct}%)</p>
                                  </div>
                               </div>
                             )}
                          </div>
                        )}
                     </div>
                  )}

                  {/* MENTOR VIEW - INVITATION */}
                  {isMentorInvited && (
                    <div className="p-8 bg-indigo-600/10 border border-indigo-500/30 rounded-[2.5rem] mb-6">
                       <h4 className="text-white font-black mb-2 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                          Приглашение к наставничеству
                       </h4>
                       <p className="text-xs text-indigo-300 leading-relaxed mb-6">Студент <span className="text-white font-bold">{users.find(u => u.id === pendingOffer.student_id)?.name}</span> просит вашей помощи. Предлагаемая доля: <span className="text-white font-bold">{pendingOffer.share_pct}%</span></p>
                       <div className="p-4 bg-black/20 rounded-2xl mb-6 italic text-indigo-100/60 text-xs leading-relaxed border border-white/5">
                          "{pendingOffer.description}"
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                          <button onClick={() => handleAcceptOffer(pendingOffer.offer_id)} disabled={loading} className="py-4 bg-white text-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all">Принять проект</button>
                          <button onClick={() => handleRejectOffer(pendingOffer.offer_id)} disabled={loading} className="py-4 bg-white/5 border border-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">Отклонить</button>
                       </div>
                    </div>
                  )}

                  {/* COMPANY VIEW */}
                  {isOwner && (
                    <div className="space-y-8">
                       {task.status === 'Assigned' && (
                          <div className="p-8 bg-white/5 rounded-3xl border border-white/5">
                             <h5 className="text-[11px] font-black text-white uppercase tracking-widest mb-6">Инструкции к работе:</h5>
                             <textarea 
                                className="w-full p-6 bg-slate-900 border border-white/5 rounded-2xl text-sm mb-6 outline-none focus:border-indigo-500"
                                placeholder="Добавьте подробности для исполнителя..."
                                value={instructionText}
                                onChange={e => setInstructionText(e.target.value)}
                             />
                             <button onClick={handleProvideInstructions} disabled={loading} className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all">Обновить техзадание</button>
                          </div>
                       )}

                        {task.status === 'Review' && (
                          <div className="space-y-8">
                             <div className="p-8 bg-slate-800/40 border border-white/5 rounded-[2.5rem]">
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-4 block">Результат исполнения:</span>
                                <div className="p-6 bg-slate-900/50 rounded-3xl border border-white/5 mb-6">
                                   <p className="text-indigo-100 text-sm leading-relaxed whitespace-pre-wrap font-medium">{task.workResult || 'Описание не предоставлено'}</p>
                                </div>
                                
                                {task.attachments && task.attachments.length > 0 && (
                                   <div>
                                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 block">Прикрепленные файлы:</span>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                         {task.attachments.map(file => (
                                            <a 
                                              key={file.id} 
                                              href={`${import.meta.env.VITE_API_URL || ''}${file.url}`} 
                                              target="_blank" 
                                              rel="noopener noreferrer"
                                              className="flex items-center gap-4 p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all group"
                                            >
                                               <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                               </div>
                                               <div className="min-w-0">
                                                  <p className="text-[10px] font-black text-white truncate uppercase tracking-tight">{file.name}</p>
                                                  <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{(file.size / 1024).toFixed(1)} KB</p>
                                               </div>
                                            </a>
                                         ))}
                                      </div>
                                   </div>
                                )}
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <button onClick={handleCompleteTask} disabled={loading} className="py-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[2rem] text-xs font-black uppercase tracking-widest shadow-xl shadow-emerald-600/10">Принять работу</button>
                                <button onClick={() => setFetchingOffers(true)} className="py-6 bg-white/5 border border-white/10 text-white rounded-[2rem] text-xs font-black uppercase tracking-widest">Отправить на доработку</button>
                             </div>

                             {fetchingOffers && (
                                <div className="p-8 bg-black/40 rounded-[2.5rem]">
                                   <textarea 
                                      className="w-full p-6 bg-slate-900 border border-white/10 rounded-2xl text-sm mb-4"
                                      placeholder="Что нужно исправить?"
                                      value={revisionNotesText}
                                      onChange={e => setRevisionNotesText(e.target.value)}
                                   />
                                   <div className="flex gap-4">
                                      <button onClick={handleRequestRevision} className="flex-1 py-4 bg-rose-600 text-white rounded-xl text-[10px] font-black">Подтвердить возврат</button>
                                      <button onClick={() => setFetchingOffers(false)} className="px-6 py-4 bg-white/10 text-white rounded-xl text-[10px] font-black">Отмена</button>
                                   </div>
                                </div>
                             )}
                          </div>
                       )}

                       {task.status === 'Revision' && (
                          <div className="p-10 bg-rose-600/10 border border-rose-500/20 rounded-[3rem] text-center">
                             <h4 className="text-white font-black mb-2">На доработке</h4>
                             <p className="text-xs text-slate-500 mt-2">Вы получите письмо и уведомление, когда результат будет готов к проверке</p>
                          </div>
                       )}
                    </div>
                  )}

                  {/* Shared Info */}
                  {task.instructions && task.status !== 'Open' && (
                    <div className="mt-10 p-8 bg-black/20 rounded-[2.5rem] border border-white/5">
                       <h5 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-4 flex items-center gap-2">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          Действующие инструкции
                       </h5>
                       <p className="text-indigo-100/60 text-xs leading-relaxed whitespace-pre-wrap italic">"{task.instructions}"</p>
                    </div>
                  )}
                  {task.revisionNotes && task.status === 'Revision' && (
                    <div className="mt-4 p-8 bg-rose-950/20 rounded-[2.5rem] border border-rose-500/20">
                       <h5 className="text-[10px] font-black uppercase tracking-widest text-rose-400 mb-4">Требуемые исправления:</h5>
                       <p className="text-rose-100/80 text-xs leading-relaxed font-bold italic">"{task.revisionNotes}"</p>
                    </div>
                  )}
              </div>
            </div>

            {/* Decorative Background */}
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] -mr-[150px] -mt-[150px]" />
            <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-indigo-900/20 rounded-full blur-[80px] -ml-[100px] -mb-[100px]" />
          </div>
        </div>

        {/* Info Column (Right Column) */}
        <div className="space-y-6">
          {/* Budget Widget */}
          <div className="card border-emerald-500/20 bg-emerald-500/5 p-8 relative overflow-hidden group">
            <div className="relative z-10">
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-2">Бюджет проекта</p>
              <h3 className="text-4xl font-black text-slate-900 tracking-tight">{task.budget?.toLocaleString('ru')} ₽</h3>
              <div className="flex items-center gap-2 mt-4 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1.5 rounded-lg w-fit">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4" /></svg>
                СРЕДСТВА ЗАМОРОЖЕНЫ
              </div>
            </div>
          </div>

          {/* Details Overview */}
          <div className="card p-8 border-slate-200/60">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-6">Параметры задачи</h3>
            <div className="space-y-6">
              {[
                { label: 'Заказчик', value: task.companyName || '—', icon: <path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /> },
                { label: 'Откликов', value: String(task.applicants?.length || 0), icon: <path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /> },
                { label: 'Крайний срок', value: task.deadline ? new Date(task.deadline).toLocaleDateString('ru') : '—', icon: <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /> },
                { label: 'Категория', value: task.categoryName, icon: <path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /> },
                { label: 'Сложность', value: task.difficultyName, icon: <path d="M13 10V3L4 14h7v7l9-11h-7z" /> },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">{item.icon}</svg>
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{item.label}</p>
                    <p className="text-sm font-black text-slate-800 mt-0.5">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Candidates Section for Owner */}
      {isOwner && task.status === 'Open' && (
        <div className="mt-12 space-y-6">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Претенденты на проект</h2>
            <div className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase">{task.applicants?.length || 0}</div>
          </div>

          {!task.applicants || task.applicants.length === 0 ? (
            <div className="p-16 border-2 border-dashed border-slate-200 rounded-[3rem] text-center">
              <svg className="w-12 h-12 text-slate-200 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Ожидание первых откликов...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
               {task.applicants.map((app) => {
                 const applicant = users.find(u => u.id === app.userId) || app; // Fallback to app object if not in users
                 const isPremiumApp = app.isPremium;
                 
                 return (
                   <div key={app.userId} className={`card p-8 transition-all group overflow-hidden relative shadow-sm hover:shadow-2xl ${
                     isPremiumApp 
                       ? 'border-indigo-500/40 bg-indigo-50/20 shadow-indigo-500/5' 
                       : 'border-slate-200/60 bg-white shadow-slate-200/20'
                   }`}>
                     {isPremiumApp && (
                       <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 pointer-events-none" />
                     )}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                       <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-[1.5rem] bg-slate-900 flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-slate-900/20">{applicant.name?.charAt(0)}</div>
                          <div>
                             <h3 className="text-xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">{applicant.name}</h3>
                             <div className="flex items-center gap-3 mt-1.5">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-md">{applicant.level || 'Начинающий'}</span>
                                <div className="w-1 h-1 rounded-full bg-slate-200" />
                                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{applicant.experience || 0} XP</span>
                             </div>
                          </div>
                       </div>
                       <div className="flex flex-wrap items-center gap-3">
                          <button onClick={() => navigate(`/student/${applicant.id}`)} className="px-6 py-3 bg-slate-50 text-slate-500 hover:bg-slate-900 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Портфолио</button>
                          <button onClick={() => handleChat(app.userId)} className="px-6 py-3 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Диалог</button>
                          <button onClick={() => handleAssign(applicant.id)} disabled={assigning === applicant.id} className="px-10 py-3 bg-slate-900 text-white hover:bg-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10">
                             {assigning === applicant.id ? 'Обработка...' : 'Назначить на проект'}
                          </button>
                       </div>
                    </div>

                    {/* Proposal Body */}
                    {(app.aboutMe || app.approach) && (
                      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="space-y-2">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block">Представление:</span>
                           <p className="text-xs text-slate-700 leading-relaxed italic line-clamp-4">"{app.aboutMe}"</p>
                        </div>
                        <div className="space-y-2">
                           <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block">План реализации:</span>
                           <p className="text-xs text-slate-700 leading-relaxed line-clamp-4 font-medium">{app.approach}</p>
                        </div>
                      </div>
                    )}

                    {/* Mentor Selector */}
                    <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-8">
                       <div className="flex-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Назначение куратора проекта (Mentor System)</span>
                          <div className="flex flex-wrap items-center gap-4">
                             <select className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-600 transition-all min-w-[300px]" value={selectedMentor} onChange={e => setSelectedMentor(e.target.value)}>
                                <option value="">Без менторского сопровождения</option>
                                {mentors.map(m => <option key={m.id} value={m.id}>{m.name} [Expertize in {m.expertise || 'Production'}]</option>)}
                             </select>
                             {selectedMentor && (
                                <div className="flex items-center gap-4 bg-indigo-50/50 px-5 py-2.5 rounded-xl border border-indigo-100">
                                   <input type="range" min="5" max="50" step="5" className="w-24 accent-indigo-600" value={mentorShare} onChange={e => setMentorShare(parseInt(e.target.value))} />
                                   <span className="text-[10px] font-black text-indigo-700 w-16 uppercase">{mentorShare}% Share</span>
                                </div>
                             )}
                          </div>
                       </div>
                       {selectedMentor && task.budget && (
                          <div className="bg-slate-900 p-6 rounded-2xl text-center min-w-[200px]">
                             <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Выплата ментору:</p>
                             <p className="text-lg font-black text-white">{(task.budget * mentorShare / 100).toLocaleString('ru')} ₽</p>
                          </div>
                       )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ApplyModal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        task={task}
        onSubmit={handleApplySubmit}
      />

      <ApplyModal 
        isOpen={mentorshipOpen} 
        onClose={() => setMentorshipOpen(false)} 
        title="Нанять ментора"
        submitText="Отправить предложение"
        onApply={handleHireMentor}
        customContent={(
          <div className="space-y-6">
             <div className="form-group">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 block">Выберите эксперта</label>
                <select 
                   className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 transition-all"
                   value={targetMentorId}
                   onChange={e => setTargetMentorId(e.target.value)}
                >
                   <option value="">-- Список менторов --</option>
                   {mentors.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.expertise || 'General'})</option>
                   ))}
                </select>
             </div>
             
             <div className="form-group">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 block">Доля ментора от сделки: {offerPct}%</label>
                <input 
                   type="range" min="5" max="50" step="5"
                   className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                   value={offerPct}
                   onChange={e => setOfferPct(e.target.value)}
                />
                <div className="flex justify-between mt-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                   <span>5%</span>
                   <span>50%</span>
                </div>
             </div>

             <div className="form-group">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 block">Что требуется от ментора?</label>
                <textarea 
                   className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-600 outline-none focus:border-indigo-500 transition-all min-h-[100px]"
                   placeholder="Напишите, в чем именно вам нужна помощь..."
                   value={offerDesc}
                   onChange={e => setOfferDesc(e.target.value)}
                />
             </div>
          </div>
        )}
      />

      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Оставить отзыв"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-6">
          <div className="form-group">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Кому вы оставляете отзыв?</label>
            <select 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 transition-all"
              value={reviewForm.targetId || ''}
              onChange={e => setReviewForm(f => ({ ...f, targetId: parseInt(e.target.value) }))}
              required
            >
              <option value="">Выберите участника</option>
              {isOwner && (
                <>
                  <option value={task.assignedTo}>Студент ({users.find(u => u.id === task.assignedTo)?.name})</option>
                  {currentMentorship && <option value={currentMentorship.mentor_id}>Ментор ({users.find(u => u.id === currentMentorship.mentor_id)?.name})</option>}
                </>
              )}
              {isAssigned && (
                <>
                  <option value={task.companyId}>Компания ({users.find(u => u.id === task.companyId)?.name})</option>
                  {currentMentorship && <option value={currentMentorship.mentor_id}>Ментор ({users.find(u => u.id === currentMentorship.mentor_id)?.name})</option>}
                </>
              )}
              {isMentor && (
                <option value={task.assignedTo}>Студент ({users.find(u => u.id === task.assignedTo)?.name})</option>
              )}
            </select>
          </div>

          <div className="form-group">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 block text-center">Ваша оценка</label>
            <div className="flex justify-center mb-4 scale-125">
               <StarRating 
                 value={reviewForm.rating} 
                 onChange={val => setReviewForm(f => ({ ...f, rating: val }))} 
                 size="w-8 h-8"
               />
            </div>
          </div>

          <div className="form-group">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Ваш комментарий</label>
            <textarea 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-600 outline-none focus:border-indigo-500 transition-all min-h-[120px]"
              placeholder="Расскажите о вашем опыте работы над этим проектом..."
              value={reviewForm.comment}
              onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
            />
          </div>

          <div className="flex gap-4 pt-2">
            <button 
              type="submit" 
              disabled={submittingReview} 
              className="btn-primary flex-1 py-4 text-xs font-black uppercase tracking-widest"
            >
              {submittingReview ? 'Публикация...' : 'Опубликовать'}
            </button>
            <button 
              type="button" 
              onClick={() => setReviewModalOpen(false)} 
              className="btn-secondary flex-1 py-4 text-xs font-black uppercase tracking-widest"
            >
              Отмена
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
