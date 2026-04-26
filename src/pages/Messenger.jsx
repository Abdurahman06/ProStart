import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useNotify } from '../context/NotificationContext';
import { api } from '../lib/api';
import Modal from '../components/ui/Modal';

const SUPPORT_STATUS = {
  open:           { label: 'Открыт',           pill: 'bg-sky-50 text-sky-700 border-sky-200',          dot: 'bg-sky-500' },
  in_progress:    { label: 'В работе',         pill: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  awaiting_user:  { label: 'Ждёт ответа от вас', pill: 'bg-amber-50 text-amber-800 border-amber-200',  dot: 'bg-amber-500' },
  closed:         { label: 'Закрыт',           pill: 'bg-slate-100 text-slate-500 border-slate-200',   dot: 'bg-slate-400' },
};

const avatarColors = ['from-indigo-400 to-violet-500', 'from-pink-400 to-rose-500', 'from-teal-400 to-cyan-500', 'from-amber-400 to-orange-500'];

function Avatar({ name, size = 'w-9 h-9', colorIdx = 0, isOnline }) {
  return (
    <div className="relative shrink-0">
      <div className={`${size} rounded-xl bg-gradient-to-br ${avatarColors[colorIdx % avatarColors.length]} flex items-center justify-center shadow-sm`}>
        <span className="text-white font-bold text-sm">{name?.charAt(0) || '?'}</span>
      </div>
      {isOnline && (
        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full ring-2 ring-emerald-500/20" />
      )}
    </div>
  );
}

function MentorshipOfferCard({ offer, isSender, onAccept, onReject, taskTitle }) {
  const statusColors = {
    pending: 'border-amber-500 bg-amber-50/50',
    accepted: 'border-emerald-500 bg-emerald-50/50',
    rejected: 'border-slate-300 bg-slate-50 opacity-60'
  };

  return (
    <div className={`my-4 p-6 rounded-3xl border-2 shadow-xl shadow-slate-200/20 max-w-sm flex flex-col gap-4 ${statusColors[offer.status]}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Сделка на наставничество</span>
        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
          offer.status === 'accepted' ? 'bg-emerald-500 text-white' : 
          offer.status === 'rejected' ? 'bg-slate-300 text-white' : 'bg-amber-500 text-white'
        }`}>
          {offer.status === 'accepted' ? 'Принято' : offer.status === 'rejected' ? 'Отклонено' : 'Ожидание'}
        </span>
      </div>
      
      <div>
        <h4 className="font-black text-slate-900 leading-tight mb-1">{taskTitle}</h4>
        <div className="max-h-40 overflow-y-auto pr-2 custom-scrollbar">
          <p className="text-xs text-slate-500 italic">"{offer.description}"</p>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white/50 p-3 rounded-2xl border border-white">
        <span className="text-xs font-bold text-slate-600">Доля ментора</span>
        <span className="text-lg font-black text-indigo-600">{offer.share_pct}%</span>
      </div>

      {offer.status === 'pending' && !isSender && (
        <div className="flex gap-2">
          <button 
            onClick={() => onAccept(offer.offer_id)}
            className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all"
          >
            Принять
          </button>
          <button 
            onClick={() => onReject(offer.offer_id)}
            className="flex-1 py-3 bg-white text-rose-500 border border-rose-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-50 transition-all"
          >
            Отклонить
          </button>
        </div>
      )}
      
      {offer.status === 'pending' && isSender && (
        <p className="text-[10px] text-center font-bold text-slate-400 uppercase tracking-widest italic py-1">Ожидание ответа собеседника...</p>
      )}
    </div>
  );
}

export default function Messenger() {
  const { 
    currentUser, users, tasks, chats, 
    sendMessage, findOrCreateChatByTask, findOrCreateDirectChat,
    onlineUsers, typing, setChatTyping, markChatAsRead,
    mentorshipOffers, sendMentorshipOffer, acceptMentorshipOffer, rejectMentorshipOffer, refreshMentorshipOffers 
  } = useApp();

  const [mentorshipModalOpen, setMentorshipModalOpen] = useState(false);
  const [mentorshipForm, setMentorshipForm] = useState({ taskId: '', sharePct: 15, description: '' });
  const [sendingOffer, setSendingOffer] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useNotify();
  const [searchParams] = useSearchParams();
  const investigateTicketId = searchParams.get('investigate');

  // Investigation mode (admin) — extra chats fetched with ?investigate=N.
  const [investigationChats, setInvestigationChats] = useState([]);
  const [investigationTicket, setInvestigationTicket] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (currentUser?.role !== 'admin' || !investigateTicketId) {
      setInvestigationChats([]);
      setInvestigationTicket(null);
      return;
    }
    (async () => {
      try {
        const [chatsList, related, allTickets] = await Promise.all([
          api.getChats({ investigate: investigateTicketId }),
          api.getSupportRelatedChats(investigateTicketId).catch(() => []),
          api.getAdminSupportTickets({}),
        ]);
        if (cancelled) return;
        setInvestigationChats(chatsList);
        setInvestigationTicket(allTickets.find(t => String(t.id) === String(investigateTicketId)) || null);
      } catch (err) {
        if (!cancelled) notify.error(err.message || 'Не удалось загрузить переписку для расследования.');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [investigateTicketId, currentUser?.role]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const chatEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Active support ticket (when activeChat is a support chat).
  const [activeTicket, setActiveTicket] = useState(null);
  const [ticketLoading, setTicketLoading] = useState(false);

  // In investigation mode (admin opened a ticket via ?investigate=N), the
  // chat list is taken entirely from the backend response which already
  // contains the admin's own chats + task chats of the related task.
  const inInvestigation = currentUser?.role === 'admin' && !!investigationChats.length;

  const myChats = useMemo(() => {
    if (!currentUser) return [];
    if (inInvestigation) return investigationChats;
    return chats.filter(c => c.participants?.includes(currentUser.id));
  }, [chats, investigationChats, currentUser, inInvestigation]);

  // For investigation: split chats into "mine" (admin participates) and
  // "investigation" (read-only, task chats of related task).
  const investigationGroups = useMemo(() => {
    if (!inInvestigation || !currentUser) return null;
    const mine = [];
    const probe = [];
    investigationChats.forEach(c => {
      if (c.participants?.includes(currentUser.id)) mine.push(c);
      else probe.push(c);
    });
    return { mine, probe };
  }, [inInvestigation, investigationChats, currentUser]);

  // Read-only when current user is admin and is NOT a participant of the active chat.
  const isReadOnlyForAdmin = useMemo(() => {
    if (currentUser?.role !== 'admin') return false;
    const active = myChats.find(c => c.id === activeChatId);
    if (!active) return false;
    return !active.participants?.includes(currentUser.id);
  }, [activeChatId, myChats, currentUser]);

  // Handle incoming navigation state (chatId, taskId, etc.)
  useEffect(() => {
    async function handleNavState() {
      // If we don't have location state, we can't do anything specific
      if (!location.state) return;

      const { chatId, taskId, mentorId, studentId, userId } = location.state;
      console.log('Messenger handling nav state:', location.state);

      if (chatId) {
        setActiveChatId(chatId);
      } else if (taskId) {
        const chat = await findOrCreateChatByTask(parseInt(taskId));
        if (chat) setActiveChatId(chat.id);
      } else if (mentorId || studentId || userId) {
        const targetId = mentorId || studentId || userId;
        const chat = await findOrCreateDirectChat(parseInt(targetId));
        if (chat) setActiveChatId(chat.id);
      }
    }
    handleNavState();
  }, [location.key, findOrCreateChatByTask, findOrCreateDirectChat]); // Use location.key to trigger on each navigation

  // Default chat selection
  useEffect(() => {
    // Only set default chat if we don't have an active one AND no specific chat was requested in state
    if (!activeChatId && !location.state && myChats.length > 0) {
      setActiveChatId(myChats[0].id);
    }
  }, [activeChatId, myChats, location.state]);

  // Mark as read when opening chat
  useEffect(() => {
    if (activeChatId) {
      markChatAsRead(activeChatId);
    }
  }, [activeChatId, markChatAsRead]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChatId, chats]);

  // Load support ticket when active chat is a support chat
  const _activeChatForTicket = chats.find(c => c.id === activeChatId);
  useEffect(() => {
    let cancelled = false;
    setActiveTicket(null);
    if (!_activeChatForTicket || _activeChatForTicket.chatType !== 'support') return;
    setTicketLoading(true);
    (async () => {
      try {
        const list = currentUser?.role === 'admin'
          ? await api.getAdminSupportTickets({})
          : await api.getMySupportTickets();
        if (cancelled) return;
        const t = list.find(x => x.chatId === _activeChatForTicket.id);
        setActiveTicket(t || null);
      } catch { /* ignore */ }
      finally { if (!cancelled) setTicketLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [activeChatId, _activeChatForTicket?.chatType, currentUser?.role]);

  const reloadTicket = async () => {
    if (!_activeChatForTicket || _activeChatForTicket.chatType !== 'support') return;
    try {
      const list = currentUser?.role === 'admin'
        ? await api.getAdminSupportTickets({})
        : await api.getMySupportTickets();
      const t = list.find(x => x.chatId === _activeChatForTicket.id);
      setActiveTicket(t || null);
    } catch { /* ignore */ }
  };

  if (!currentUser) return null;

  const activeChat = myChats.find(c => c.id === activeChatId);
  const otherUser = activeChat ? users.find(u => u.id === activeChat.participants.find(id => id !== currentUser.id)) : null;
  const isOtherOnline = otherUser ? onlineUsers[otherUser.id]?.status === 'online' : false;
  const lastSeenStr = otherUser && onlineUsers[otherUser.id]?.lastSeen 
    ? new Date(onlineUsers[otherUser.id].lastSeen).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
    : 'недавно';

  const handleInputChange = (val) => {
    setInput(val);
    if (!activeChatId) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setChatTyping(activeChatId, true);
    
    typingTimeoutRef.current = setTimeout(() => {
      setChatTyping(activeChatId, false);
    }, 2000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!input.trim() && !file) || !activeChatId) return;
    
    const textToSend = input;
    const fileToSend = file;
    
    setInput('');
    setFile(null);
    setChatTyping(activeChatId, false);
    
    await sendMessage(activeChatId, textToSend, fileToSend);
  };

  const combinedFeed = useMemo(() => {
    if (!activeChat) return [];
    const chatMessages = activeChat.messages.filter(m => m.senderId !== 0).map(m => ({ ...m, type: 'message' }));
    
    const relevantOffers = mentorshipOffers.filter(o => 
      otherUser && (
        (o.student_id === currentUser.id && o.mentor_id === otherUser.id) ||
        (o.mentor_id === currentUser.id && o.student_id === otherUser.id)
      )
    ).map(o => ({ ...o, type: 'offer', timestamp: o.created_at }));

    return [...chatMessages, ...relevantOffers].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [activeChat, mentorshipOffers, currentUser.id, otherUser]);

  const handleHireOffer = async (e) => {
    e.preventDefault();
    if (!mentorshipForm.taskId) return;
    setSendingOffer(true);
    const res = await sendMentorshipOffer({
       ...mentorshipForm,
       mentorId: otherUser.id,
       studentId: currentUser.id
    });
    if (res.success) {
       setMentorshipModalOpen(false);
       setMentorshipForm({ taskId: '', sharePct: 15, description: '' });
       refreshMentorshipOffers();
       sendMessage(activeChatId, `📎 Отправлено предложение на наставничество`);
    }
    setSendingOffer(false);
  };

  const handleMentorOffer = async (e) => {
    e.preventDefault();
    if (!mentorshipForm.taskId) return;
    setSendingOffer(true);
    const res = await sendMentorshipOffer({
       ...mentorshipForm,
       studentId: otherUser.id,
       mentorId: currentUser.id
    });
    if (res.success) {
       setMentorshipModalOpen(false);
       setMentorshipForm({ taskId: '', sharePct: 15, description: '' });
       refreshMentorshipOffers();
       sendMessage(activeChatId, `📎 Предложено наставничество по проекту`);
    }
    setSendingOffer(false);
  };

  const handleAccept = async (id) => {
    const res = await acceptMentorshipOffer(id);
    if (res.success) refreshMentorshipOffers();
  };

  const handleReject = async (id) => {
    const res = await rejectMentorshipOffer(id);
    if (res.success) refreshMentorshipOffers();
  };

  return (
    <div className="flex h-[calc(100vh-80px)]">
      {/* Sidebar */}
      <aside className="w-80 border-r border-slate-200 bg-white flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
          <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Сообщения</h2>
          <p className="text-[10px] font-black text-slate-400 mt-0.5 uppercase tracking-widest">{myChats.length} активных диалогов</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {(() => {
            const renderChat = (chat, isProbe = false) => {
              const participants = chat.participants.map(pid => users.find(u => u.id === pid)).filter(Boolean);
              const otherParticipants = participants.filter(p => p.id !== currentUser.id);
              const mainOther = otherParticipants[0] || participants[0];
              const isActive = chat.id === activeChatId;
              const unreadCount = chat.messages.filter(m => m.senderId !== currentUser.id && !m.isRead).length;
              const lastMsg = chat.messages[chat.messages.length - 1];
              const otherIsOnline = mainOther ? onlineUsers[mainOther.id]?.status === 'online' : false;
              return (
                <button
                  key={chat.id}
                  onClick={() => setActiveChatId(chat.id)}
                  className={`w-full px-5 py-4 flex items-center gap-3 border-b border-slate-50 text-left transition-all relative ${
                    isActive ? 'bg-indigo-50/50 shadow-inner' : 'hover:bg-slate-50/80'
                  }`}
                >
                  {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500" />}
                  {isProbe && !isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400/60" />}
                  <Avatar name={mainOther?.name || '?'} colorIdx={(mainOther?.id || 0)} isOnline={otherIsOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className={`text-sm font-black truncate ${isActive ? 'text-indigo-600' : 'text-slate-800'}`}>
                        {currentUser.role === 'admin' && otherParticipants.length >= 2
                          ? otherParticipants.map(p => p.name).join(' ⟷ ')
                          : (mainOther?.name || 'Пользователь')}
                      </p>
                      {lastMsg && (
                        <span className="text-[9px] font-bold text-slate-400 uppercase">
                          {new Date(lastMsg.timestamp).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    {chat.taskId && (
                      <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-1 truncate">
                        {tasks.find(t => t.id === chat.taskId)?.title || 'Задача'}
                      </p>
                    )}
                    {chat.chatType === 'support' && (
                      <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1 truncate inline-flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                        Тикет поддержки
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                       <p className="text-xs text-slate-400 truncate flex-1">
                          {typing[chat.id] && Object.keys(typing[chat.id]).length > 0 ? (
                            <span className="text-indigo-500 font-bold animate-pulse">печатает...</span>
                          ) : (
                            lastMsg?.text || 'Начните диалог'
                          )}
                       </p>
                       {unreadCount > 0 && (
                         <span className="w-4 h-4 bg-indigo-500 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-lg shadow-indigo-200">
                           {unreadCount}
                         </span>
                       )}
                    </div>
                  </div>
                </button>
              );
            };

            if (inInvestigation && investigationGroups) {
              const { mine, probe } = investigationGroups;
              return (
                <>
                  {mine.length > 0 && (
                    <>
                      <div className="px-5 py-2.5 bg-slate-50/50 border-b border-slate-100">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Тикет с пользователем</p>
                      </div>
                      {mine.map(c => renderChat(c, false))}
                    </>
                  )}
                  {probe.length > 0 ? (
                    <>
                      <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200">
                        <p className="text-[9px] font-black text-amber-700 uppercase tracking-widest inline-flex items-center gap-1.5">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                          Переписка по задаче · только чтение
                        </p>
                      </div>
                      {probe.map(c => renderChat(c, true))}
                    </>
                  ) : (
                    <div className="p-6 text-center">
                      <p className="text-[11px] text-slate-400 font-medium">К этому тикету не привязана задача — переписка сторон не доступна.</p>
                    </div>
                  )}
                </>
              );
            }

            if (myChats.length === 0) {
              return (
                <div className="p-10 text-center text-slate-400 mt-8">
                  <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4 grayscale">💬</div>
                  <p className="text-sm font-bold">Список пуст</p>
                </div>
              );
            }
            return myChats.map(c => renderChat(c, false));
          })()}
        </div>
      </aside>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-slate-50 min-w-0 relative">
        {activeChat ? (
          <>
            {/* Header */}
            <div className={`bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-20 ${currentUser.role === 'admin' ? 'ring-1 ring-inset ring-amber-500/10 bg-amber-50/10' : ''}`}>
              <div className="flex items-center gap-4">
                <Avatar name={otherUser?.name || '?'} colorIdx={(otherUser?.id || 0)} size="w-11 h-11" isOnline={isOtherOnline} />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-black text-slate-900 text-lg leading-none mb-1.5">
                      {currentUser.role === 'admin' 
                        ? activeChat.participants.map(pid => users.find(u => u.id === pid)?.name).join(' ⟷ ')
                        : (otherUser?.name || 'Загрузка...')
                      }
                    </p>
                    {currentUser.role === 'admin' && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-[8px] font-black uppercase tracking-widest">Supervisor Mode</span>
                    )}
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-wider flex items-center gap-2">
                    {currentUser.role === 'admin' ? (
                      <span className="text-slate-400">Просмотр переписки по задаче #{activeChat.taskId}</span>
                    ) : (
                      <>
                        {isOtherOnline ? (
                          <span className="text-emerald-500">В сети</span>
                        ) : (
                          <span className="text-slate-400">Был в сети: {lastSeenStr}</span>
                        )}
                        {typing[activeChatId] && otherUser && typing[activeChatId][otherUser.id] && (
                          <span className="text-indigo-500 animate-pulse ml-2 font-bold lowercase tracking-normal">Печатает...</span>
                        )}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {currentUser.role === 'student' && otherUser?.role === 'mentor' && (
                  <button 
                    onClick={() => {
                      setMentorshipForm({ taskId: activeChat.taskId || '', sharePct: 15, description: '' });
                      setMentorshipModalOpen(true);
                    }}
                    className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:shadow-xl hover:shadow-slate-900/20 active:scale-95 transition-all"
                  >
                    Нанять ментора
                  </button>
                )}
                {currentUser.role === 'mentor' && otherUser?.role === 'student' && (
                  <button 
                    onClick={() => {
                      setMentorshipForm({ taskId: activeChat.taskId || '', sharePct: 15, description: '' });
                      setMentorshipModalOpen(true);
                    }}
                    className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:shadow-xl hover:shadow-indigo-600/20 active:scale-95 transition-all"
                  >
                    Предложить наставничество
                  </button>
                )}
              </div>
            </div>

            {/* Investigation banner (admin reading task-chat through ticket) */}
            {isReadOnlyForAdmin && (
              <div className="bg-amber-50 border-b border-amber-200 px-8 py-3 flex items-center gap-3 flex-wrap">
                <svg className="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black uppercase tracking-widest text-amber-800">
                    Режим расследования{investigationTicket ? ` · тикет #${investigationTicket.id}` : ''}
                  </p>
                  <p className="text-[11px] text-amber-700/80 font-medium mt-0.5">
                    Вы изучаете переписку сторон. Стороны не уведомлены. Отправка сообщений отключена.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/admin/support')}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-amber-700 hover:bg-amber-100 transition-colors"
                >
                  Закрыть просмотр
                </button>
              </div>
            )}

            {/* Support ticket bar */}
            {activeChat.chatType === 'support' && activeTicket && (() => {
              const sm = SUPPORT_STATUS[activeTicket.status] || SUPPORT_STATUS.open;
              const isAdmin = currentUser.role === 'admin';
              const isClosed = activeTicket.status === 'closed';
              return (
                <div className="bg-white border-b border-slate-200 px-8 py-3 flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Тикет #{activeTicket.id}</span>
                    <span className="text-sm font-bold text-slate-700 truncate">{activeTicket.subject}</span>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${sm.pill}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sm.dot}`} />
                      {sm.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && !isClosed && (
                      <>
                        {activeTicket.status !== 'awaiting_user' && (
                          <button
                            onClick={async () => {
                              try { await api.updateSupportTicketStatus(activeTicket.id, 'awaiting_user'); reloadTicket(); }
                              catch (err) { notify.error(err.message || 'Ошибка'); }
                            }}
                            className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            Ждёт пользователя
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            try { await api.updateSupportTicketStatus(activeTicket.id, 'closed'); reloadTicket(); notify.success('Тикет закрыт'); }
                            catch (err) { notify.error(err.message || 'Ошибка'); }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                        >
                          Закрыть
                        </button>
                      </>
                    )}
                    {isAdmin && isClosed && (
                      <button
                        onClick={async () => {
                          try { await api.updateSupportTicketStatus(activeTicket.id, 'in_progress'); reloadTicket(); notify.success('Тикет переоткрыт'); }
                          catch (err) { notify.error(err.message || 'Ошибка'); }
                        }}
                        className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:bg-indigo-50 transition-colors"
                      >
                        Переоткрыть
                      </button>
                    )}
                    {!isAdmin && !isClosed && (
                      <button
                        onClick={async () => {
                          if (!window.confirm('Закрыть обращение? Дальше писать в нём будет нельзя — создайте новое, если потребуется.')) return;
                          try { await api.resolveSupportTicket(activeTicket.id); reloadTicket(); notify.success('Обращение закрыто'); }
                          catch (err) { notify.error(err.message || 'Ошибка'); }
                        }}
                        className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                      >
                        Решено
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-10 space-y-6">
              {combinedFeed.map((item, idx) => {
                if (item.type === 'offer') {
                  const isSender = item.sender_id === currentUser.id;
                  const task = tasks.find(t => t.id === item.task_id);
                  return (
                    <div key={`offer-${item.offer_id}`} className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}>
                      <MentorshipOfferCard 
                        offer={item} 
                        isSender={isSender} 
                        taskTitle={task?.title || 'Проект'} 
                        onAccept={handleAccept}
                        onReject={handleReject}
                      />
                    </div>
                  );
                }

                const msg = item;
                const isSelf = msg.senderId === currentUser.id;
                const sender = users.find(u => u.id === msg.senderId);
                return (
                  <div key={`msg-${msg.id || idx}`} className={`flex items-end gap-3 ${isSelf ? 'flex-row-reverse' : ''}`}>
                    {!isSelf && (
                      <Avatar name={sender?.name || '?'} size="w-8 h-8" colorIdx={(sender?.id || 0)} />
                    )}
                    <div className={`max-w-[70%] group flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                      {msg.fileUrl && (
                        <a 
                          href={msg.fileUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className={`mb-2 p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                            isSelf ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSelf ? 'bg-white/10' : 'bg-slate-100 text-indigo-500'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black truncate">{msg.fileName || 'Файл'}</p>
                            <p className="text-[9px] opacity-60 font-bold uppercase tracking-widest mt-0.5">Скачать документ</p>
                          </div>
                        </a>
                      )}
                      
                      {msg.text && (
                        <div className={`px-5 py-3 rounded-[1.5rem] text-[13px] leading-relaxed shadow-sm ${
                          isSelf 
                            ? 'bg-slate-900 text-white rounded-br-none shadow-slate-200' 
                            : 'bg-white text-slate-800 rounded-bl-none border border-slate-100'
                        }`}>
                          {msg.text}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1.5 mt-1.5 px-1">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                          {new Date(msg.timestamp).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isSelf && (
                          <div className={`flex items-center ${msg.isRead ? 'text-indigo-500' : 'text-slate-300'}`}>
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                            {msg.isRead && (
                              <svg className="w-3.5 h-3.5 -ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Typing & Input */}
            {isReadOnlyForAdmin ? (
              <div className="bg-white border-t border-slate-200 px-6 py-5 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">
                Только для чтения · отправка сообщений недоступна в режиме расследования
              </div>
            ) : activeChat.chatType === 'support' && activeTicket?.status === 'closed' && currentUser.role !== 'admin' ? (
              <div className="bg-white border-t border-slate-200 px-6 py-5 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-sm text-slate-600 font-medium">
                  Тикет закрыт. Если возникнет новый вопрос — создайте новое обращение.
                </div>
                <button
                  onClick={() => navigate('/support')}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider transition-colors"
                >
                  Создать новое обращение
                </button>
              </div>
            ) : (
            <div className="bg-white border-t border-slate-200 px-6 py-4 flex flex-col gap-3">
              {file && (
                <div className="flex items-center justify-between bg-slate-50 p-2 pl-4 rounded-xl border border-slate-200 border-dashed">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="text-indigo-500 text-sm">📎</span>
                    <p className="text-xs font-bold text-slate-600 truncate">{file.name}</p>
                  </div>
                  <button onClick={() => setFile(null)} className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              )}
              
              <form onSubmit={handleSend} className="flex gap-4 items-center">
                <button 
                  type="button" 
                  onClick={() => document.getElementById('chat-file').click()}
                  className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                </button>
                <input id="chat-file" type="file" className="hidden" onChange={e => setFile(e.target.files[0])} />
                
                <input
                  type="text"
                  className="input-field flex-1 text-sm py-3 px-6 bg-slate-50 border-transparent focus:bg-white"
                  placeholder="Написать сообщение..."
                  value={input}
                  onChange={e => handleInputChange(e.target.value)}
                />
                
                <button
                  type="submit"
                  disabled={!input.trim() && !file}
                  className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center shadow-lg hover:shadow-slate-300 active:scale-95 transition-all disabled:opacity-30"
                >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                </button>
              </form>
            </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-10">
             <div className="w-32 h-32 bg-white rounded-[3rem] shadow-2xl shadow-indigo-100 flex items-center justify-center text-6xl mb-8 animate-float">💬</div>
             <h3 className="text-2xl font-black text-slate-900 mb-2">Мессенджер ProStart</h3>
             <p className="text-slate-400 max-w-sm text-sm font-medium">Выберите чат слева, чтобы начать обсуждение технических деталей проекта или получить консультацию.</p>
          </div>
        )}
      </div>

      {/* Mentorship Offer Modal */}
      <Modal 
        isOpen={mentorshipModalOpen} 
        onClose={() => setMentorshipModalOpen(false)}
        title={currentUser.role === 'student' ? 'Найм ментора' : 'Предложение наставничества'}
      >
        <form onSubmit={currentUser.role === 'student' ? handleHireOffer : handleMentorOffer} className="space-y-6">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Выберите проект</label>
            <select 
              required
              className="input-field w-full"
              value={mentorshipForm.taskId}
              onChange={e => setMentorshipForm({...mentorshipForm, taskId: e.target.value})}
            >
              <option value="">Выберите из списка...</option>
              {tasks.filter(t => {
                // If I am student, show my assigned tasks (strict string compare for IDs)
                if (currentUser.role === 'student') return String(t.assignedTo) === String(currentUser.id) && !t.mentorId;
                // If I am mentor, show other user's assigned tasks
                if (currentUser.role === 'mentor') return otherUser && String(t.assignedTo) === String(otherUser.id) && !t.mentorId;
                return false;
              }).map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
            {tasks.filter(t => {
              if (currentUser.role === 'student') return String(t.assignedTo) === String(currentUser.id) && !t.mentorId;
              if (currentUser.role === 'mentor') return otherUser && String(t.assignedTo) === String(otherUser.id) && !t.mentorId;
              return false;
            }).length === 0 && (
              <p className="mt-2 text-[10px] font-bold text-amber-500 uppercase">
                {currentUser.role === 'student' ? 'У вас нет активных задач без ментора' : 'У студента нет активных задач без ментора'}
              </p>
            )}
          </div>

          <div>
             <div className="flex justify-between items-center mb-2">
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Доля ментора (%)</label>
                <span className="text-xl font-black text-indigo-600">{mentorshipForm.sharePct}%</span>
             </div>
             <input 
               type="range" min="1" max="50" step="1"
               className="w-full accent-indigo-600 cursor-pointer"
               value={mentorshipForm.sharePct}
               onChange={e => setMentorshipForm({...mentorshipForm, sharePct: parseInt(e.target.value)})}
             />
             <div className="flex justify-between mt-1">
                <span className="text-[8px] font-bold text-slate-300 uppercase">1%</span>
                <span className="text-[8px] font-bold text-slate-300 uppercase">50%</span>
             </div>
          </div>

          <div>
             <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Что требуется от наставника</label>
             <textarea 
               required
               className="input-field w-full h-32 resize-none"
               placeholder="Опишите ваши ожидания и задачи для ментора..."
               value={mentorshipForm.description}
               onChange={e => setMentorshipForm({...mentorshipForm, description: e.target.value})}
             />
          </div>

          <div className="flex gap-4 pt-4 border-t border-slate-100">
             <button 
               type="submit"
               disabled={sendingOffer || !mentorshipForm.taskId}
               className="flex-1 py-4 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:shadow-2xl hover:shadow-slate-900/40 active:scale-95 transition-all disabled:opacity-50"
             >
               {sendingOffer ? 'Отправка...' : 'Отправить предложение'}
             </button>
             <button 
               type="button"
               onClick={() => setMentorshipModalOpen(false)}
               className="px-8 py-4 bg-slate-50 text-slate-400 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-100 transition-all"
             >
               Отмена
             </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
