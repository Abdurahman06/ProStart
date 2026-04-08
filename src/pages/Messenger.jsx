import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const avatarColors = ['from-indigo-400 to-violet-500', 'from-pink-400 to-rose-500', 'from-teal-400 to-cyan-500', 'from-amber-400 to-orange-500'];

function Avatar({ name, size = 'w-9 h-9', colorIdx = 0 }) {
  return (
    <div className={`${size} rounded-xl bg-gradient-to-br ${avatarColors[colorIdx % avatarColors.length]} flex items-center justify-center shrink-0 shadow-sm`}>
      <span className="text-white font-bold text-sm">{name?.charAt(0) || '?'}</span>
    </div>
  );
}

export default function Messenger() {
  const { currentUser, users, tasks, chats, sendMessage, findOrCreateChatByTask, findOrCreateDirectChat } = useApp();
  const location = useLocation();
  const [activeChatId, setActiveChatId] = useState(null);
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  // Compute myChats BEFORE any useEffect that references it
  const myChats = useMemo(() => {
    if (!currentUser) return [];
    return chats.filter(c => c.participants.includes(currentUser.id));
  }, [chats, currentUser]);

  // Handle incoming navigation state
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

  // Auto-open first chat if none is active
  useEffect(() => {
    if (!activeChatId && myChats.length > 0) {
      setActiveChatId(myChats[0].id);
    }
  }, [activeChatId, myChats]);

  // Scroll to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChatId, chats]);

  if (!currentUser) return null;

  const activeChat = myChats.find(c => c.id === activeChatId);

  const getOtherUser = (chat) => {
    const otherId = chat.participants.find(id => id !== currentUser.id);
    return users.find(u => u.id === otherId);
  };

  const getChatLabel = (chat) => {
    if (chat.taskId) {
      const task = tasks.find(t => t.id === chat.taskId);
      return task ? `Задача: ${task.title.substring(0, 25)}...` : 'Задача';
    }
    const other = getOtherUser(chat);
    return other?.role === 'mentor' ? 'Ментор' : other?.role === 'company' ? 'Компания' : 'Студент';
  };

  const getLastMessage = (chat) => {
    const msgs = chat.messages.filter(m => m.senderId !== 0);
    if (!msgs.length) return 'Начните диалог...';
    return msgs[msgs.length - 1].text;
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeChatId) return;
    const text = input;
    setInput('');
    await sendMessage(activeChatId, text);
  };

  const otherUser = activeChat ? getOtherUser(activeChat) : null;
  const visibleMessages = activeChat ? activeChat.messages.filter(m => m.senderId !== 0) : [];
  const activeTask = activeChat?.taskId ? tasks.find(t => t.id === activeChat.taskId) : null;

  return (
    <div className="flex h-[calc(100vh-80px)]">
      {/* Sidebar */}
      <aside className="w-80 border-r border-slate-200 bg-white flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">Сообщения</h2>
          <p className="text-xs text-slate-400 mt-0.5">{myChats.length} диалогов</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {myChats.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm mt-8">
              <div className="text-4xl mb-3">💬</div>
              <p>Диалогов пока нет</p>
            </div>
          ) : (
            myChats.map(chat => {
              const other = getOtherUser(chat);
              const label = getChatLabel(chat);
              const lastMsg = getLastMessage(chat);
              const isActive = chat.id === activeChatId;
              const colorIdx = (other?.id || 0) % avatarColors.length;

              return (
                <button
                  key={chat.id}
                  onClick={() => setActiveChatId(chat.id)}
                  className={`w-full px-4 py-3.5 flex items-center gap-3 border-b border-slate-50 text-left transition-colors ${
                    isActive ? 'bg-indigo-50 border-l-4 border-l-indigo-500 pl-3' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar name={other?.name || '?'} colorIdx={colorIdx} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-semibold truncate ${isActive ? 'text-indigo-700' : 'text-slate-800'}`}>
                        {other?.name || 'Неизвестный'}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{label}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{lastMsg.substring(0, 40)}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
        {activeChat ? (
          <>
            {/* Chat header */}
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-3">
              <Avatar name={otherUser?.name || '?'} colorIdx={(otherUser?.id || 0) % avatarColors.length} size="w-10 h-10" />
              <div>
                <p className="font-bold text-slate-800">{otherUser?.name || 'Пользователь'}</p>
                {activeTask ? (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Задача: <span className="text-indigo-500 font-medium">{activeTask.title}</span>
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 capitalize">{otherUser?.role === 'mentor' ? 'Ментор' : otherUser?.role === 'company' ? 'Компания' : 'Студент'}</p>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-3">
              {visibleMessages.length === 0 ? (
                <div className="m-auto text-center text-slate-400">
                  <div className="text-4xl mb-3">👋</div>
                  <p className="text-sm">Начните общение, отправив первое сообщение</p>
                </div>
              ) : (
                visibleMessages.map((msg, i) => {
                  const isSelf = msg.senderId === currentUser.id;
                  const sender = users.find(u => u.id === msg.senderId);
                  return (
                    <div key={i} className={`flex items-end gap-2 ${isSelf ? 'flex-row-reverse' : ''}`}>
                      {!isSelf && (
                        <Avatar name={sender?.name || '?'} size="w-7 h-7" colorIdx={(sender?.id || 0) % avatarColors.length} />
                      )}
                      <div className={`max-w-[65%] ${isSelf ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          isSelf
                            ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white rounded-br-sm'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm'
                        }`}>
                          {msg.text}
                        </div>
                        <span className="text-xs text-slate-400 mt-1 px-1">
                          {new Date(msg.timestamp).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="bg-white border-t border-slate-200 px-4 py-3 flex gap-3 items-center">
              <input
                type="text"
                className="input-field flex-1 text-sm py-2.5"
                placeholder="Введите сообщение..."
                value={input}
                onChange={e => setInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="btn-primary px-4 py-2.5 text-sm disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-center text-slate-400 p-8">
            <div>
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-semibold text-slate-600 mb-2">Выберите диалог</h3>
              <p className="text-sm">Начните общение с компанией или ментором</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
