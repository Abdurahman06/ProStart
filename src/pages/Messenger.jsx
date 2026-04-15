import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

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

export default function Messenger() {
  const { 
    currentUser, users, tasks, chats, 
    sendMessage, findOrCreateChatByTask, findOrCreateDirectChat,
    onlineUsers, typing, setChatTyping, markChatAsRead 
  } = useApp();
  
  const location = useLocation();
  const [activeChatId, setActiveChatId] = useState(null);
  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const chatEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const myChats = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return chats;
    return chats.filter(c => c.participants.includes(currentUser.id));
  }, [chats, currentUser]);

  useEffect(() => {
    async function handleNavState() {
      if (location.state?.chatId) {
        setActiveChatId(location.state.chatId);
      } else if (location.state?.taskId) {
        const chat = await findOrCreateChatByTask(parseInt(location.state.taskId));
        if (chat) setActiveChatId(chat.id);
      } else if (location.state?.mentorId) {
        const chat = await findOrCreateDirectChat(parseInt(location.state.mentorId));
        if (chat) setActiveChatId(chat.id);
      } else if (location.state?.studentId) {
        const chat = await findOrCreateDirectChat(parseInt(location.state.studentId));
        if (chat) setActiveChatId(chat.id);
      }
    }
    handleNavState();
  }, [location.state, findOrCreateChatByTask, findOrCreateDirectChat]);

  useEffect(() => {
    if (!activeChatId && myChats.length > 0) {
      setActiveChatId(myChats[0].id);
    }
  }, [activeChatId, myChats]);

  // Mark as read when opening chat
  useEffect(() => {
    if (activeChatId) {
      markChatAsRead(activeChatId);
    }
  }, [activeChatId, markChatAsRead]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChatId, chats]);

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

  const chatTyping = activeChatId ? typing[activeChatId] || {} : {};
  const isOtherTyping = otherUser && chatTyping[otherUser.id];

  return (
    <div className="flex h-[calc(100vh-80px)]">
      {/* Sidebar */}
      <aside className="w-80 border-r border-slate-200 bg-white flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
          <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Сообщения</h2>
          <p className="text-[10px] font-black text-slate-400 mt-0.5 uppercase tracking-widest">{myChats.length} активных диалогов</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {myChats.length === 0 ? (
            <div className="p-10 text-center text-slate-400 mt-8">
              <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-4 grayscale">💬</div>
              <p className="text-sm font-bold">Список пуст</p>
            </div>
          ) : (
            myChats.map(chat => {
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
                  <Avatar name={mainOther?.name || '?'} colorIdx={(mainOther?.id || 0)} isOnline={otherIsOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className={`text-sm font-black truncate ${isActive ? 'text-indigo-600' : 'text-slate-800'}`}>
                        {mainOther?.name || 'Пользователь'}
                        {currentUser.role === 'admin' && otherParticipants[1] && (
                          <span className="text-slate-400 font-medium"> & {otherParticipants[1].name}</span>
                        )}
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
            })
          )}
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
                        {isOtherTyping && <span className="text-indigo-500 animate-pulse ml-2 font-bold lowercase tracking-normal">Печатает...</span>}
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-10 space-y-6">
              {activeChat.messages.filter(m => m.senderId !== 0).map((msg, idx) => {
                const isSelf = msg.senderId === currentUser.id;
                const sender = users.find(u => u.id === msg.senderId);
                return (
                  <div key={msg.id || idx} className={`flex items-end gap-3 ${isSelf ? 'flex-row-reverse' : ''}`}>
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
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-10">
             <div className="w-32 h-32 bg-white rounded-[3rem] shadow-2xl shadow-indigo-100 flex items-center justify-center text-6xl mb-8 animate-float">💬</div>
             <h3 className="text-2xl font-black text-slate-900 mb-2">Мессенджер ProStart</h3>
             <p className="text-slate-400 max-w-sm text-sm font-medium">Выберите чат слева, чтобы начать обсуждение технических деталей проекта или получить консультацию.</p>
          </div>
        )}
      </div>
    </div>
  );
}
