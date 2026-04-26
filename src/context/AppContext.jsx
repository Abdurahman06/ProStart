import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getToken, setToken, clearToken } from '../lib/api';
import { io } from 'socket.io-client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [chats, setChats] = useState([]);
  const [mentorshipOffers, setMentorshipOffers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typing, setTyping] = useState({});
  const [loading, setLoading] = useState(true);

  const unreadCount = chats.reduce((total, chat) => {
    return total + chat.messages.filter(m => !m.isRead && m.senderId !== currentUser?.id).length;
  }, 0);

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  // Load initial data
  const refreshTasks = useCallback(async () => {
    try {
      const allTasks = await api.getTasks();
      setTasks(allTasks);
    } catch (err) {
      console.error('Refresh tasks error:', err);
    }
  }, []);

  const refreshChats = useCallback(async () => {
    try {
      if (!getToken()) return;
      const myChats = await api.getChats();
      setChats(myChats);
    } catch (err) {
      console.error('Refresh chats error:', err);
    }
  }, []);

  const refreshMentorshipOffers = useCallback(async () => {
    try {
      if (!getToken()) return;
      const offers = await api.getMentorshipOffers();
      setMentorshipOffers(offers);
    } catch (err) {
      console.error('Refresh mentorship offers error:', err);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      if (!getToken()) return;
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('Refresh notifications error:', err);
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const [allUsers, allTasks] = await Promise.all([
          api.getUsers(),
          api.getTasks(),
        ]);
        setUsers(allUsers);
        setTasks(allTasks);

        if (getToken()) {
          try {
            const user = await api.getMe();
            setCurrentUser(user);
             const [myChats, myOffers, myNotifs] = await Promise.all([
               api.getChats(),
               api.getMentorshipOffers(),
               api.getNotifications()
             ]);
             setChats(myChats);
             setMentorshipOffers(myOffers);
             setNotifications(myNotifs);
          } catch {
            clearToken();
          }
        }
      } catch (err) {
        console.error('Init error:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Real-time Socket Setup
  useEffect(() => {
    if (currentUser) {
      const s = io(import.meta.env.VITE_API_URL || '/', {
        transports: ['websocket', 'polling'],
        auth: { token: getToken() },
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      s.on('connect', () => {
        // Server derives userId from JWT; no need to send it.
        s.emit('join');
        refreshNotifications();
      });

      s.on('connect_error', (err) => {
        console.warn('Socket connect_error:', err.message);
      });
      
      s.on('presence', ({ userId, status, lastSeen }) => {
        setOnlineUsers(prev => ({ ...prev, [userId]: { status, lastSeen } }));
      });

      s.on('typing', ({ chatId, userId, isTyping }) => {
        setTyping(prev => {
          const chatTyping = { ...(prev[chatId] || {}) };
          if (isTyping) chatTyping[userId] = true;
          else delete chatTyping[userId];
          return { ...prev, [chatId]: chatTyping };
        });
      });

      s.on('new_notification', (notification) => {
        setNotifications(prev => [notification, ...prev]);
        // Trigger a custom event for global toast
        window.dispatchEvent(new CustomEvent('app_notification', { detail: notification }));
      });

      s.on('support_ticket_created', (payload) => {
        // Lightweight in-app toast for admins. The admin support page will
        // refresh on its own when the user reloads/clicks Tabs.
        if (currentUser?.role === 'admin') {
          window.dispatchEvent(new CustomEvent('app_notification', {
            detail: {
              id: 'support-' + payload.ticketId,
              text: `Новое обращение в поддержку: ${payload.subject}`,
              isRead: false,
              link: '/admin/support',
            }
          }));
        }
      });

      s.on('new_message', ({ chatId, message }) => {
        setChats(prev => {
           const existing = prev.find(c => c.id === chatId);
           if (!existing) {
             refreshChats();
             return prev;
           }
           return prev.map(c => {
              if (c.id === chatId) {
                 if (c.messages.some(m => m.id === message.id)) return c;
                 return { ...c, messages: [...c.messages, message] };
              }
              return c;
           });
        });
      });

      s.on('messages_read', ({ chatId, readerId }) => {
        setChats(prev => prev.map(c => {
          if (c.id === chatId) {
            // If someone else read messages, then my messages in this chat are now read
            return {
              ...c,
              messages: c.messages.map(m => 
                m.senderId !== readerId ? { ...m, isRead: true } : m
              )
            };
          }
          return c;
        }));
      });

      setSocket(s);

      // Polling-страховка: если сокет упал, уведомления всё равно дойдут.
      const pollTimer = setInterval(() => {
        refreshNotifications();
      }, 30000);

      // Догнать пропущенные уведомления при возврате во вкладку.
      const onVisible = () => {
        if (document.visibilityState === 'visible') refreshNotifications();
      };
      document.addEventListener('visibilitychange', onVisible);

      return () => {
        s.disconnect();
        clearInterval(pollTimer);
        document.removeEventListener('visibilitychange', onVisible);
      };
    } else {
      setSocket(null);
    }
  }, [currentUser, refreshChats, refreshNotifications]);

  // ─── Auth ───────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    try {
      const { token, user } = await api.login(email, password);
      setToken(token);
      setCurrentUser(user);
      const myChats = await api.getChats();
      setChats(myChats);
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const register = useCallback(async (name, email, password, role, institution) => {
    try {
      const { token, user } = await api.register(name, email, password, role, institution);
      setToken(token);
      setCurrentUser(user);
      setUsers(prev => [...prev, user]);
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setCurrentUser(null);
    setChats([]);
    setNotifications([]);
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Mark notification read error:', err);
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    try {
      await api.clearAllNotifications();
      setNotifications([]);
    } catch (err) {
      console.error('Clear all notifications error:', err);
    }
  }, []);

  const refreshWallet = useCallback(async () => {
    try {
      if (!getToken()) return;
      const wallet = await api.getWallet();
      setCurrentUser(prev => prev ? { ...prev, balance: wallet.balance, frozenBalance: wallet.frozenBalance } : null);
    } catch (err) {
      console.error('Refresh wallet error:', err);
    }
  }, []);

  const deposit = useCallback(async (amount) => {
    try {
      const { balance } = await api.deposit(amount);
      setCurrentUser(prev => prev ? { ...prev, balance } : null);
      return { success: true, balance };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const buyPremium = useCallback(async () => {
    try {
      const res = await api.buyPremium();
      await refreshWallet();
      // Also refresh user data to get premium status
      const user = await api.getMe();
      setCurrentUser(user);
      return { success: true, message: res.message };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshWallet]);

  const updateProfile = useCallback(async (updates, avatarFile) => {
    try {
      const updatedUser = await api.updateProfile(updates, avatarFile);
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ─── Tasks ──────────────────────────────────────────────────
  const applyToTask = useCallback(async (taskId, proposal = {}) => {
    try {
      await api.applyToTask(taskId, proposal);
      await refreshTasks();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshTasks]);

  const publishTask = useCallback(async (data, files) => {
    try {
      const newTask = await api.createTask(data, files);
      setTasks(prev => [newTask, ...prev]);
      return { success: true, task: newTask };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateTask = useCallback(async (taskId, data, files) => {
    try {
      const updated = await api.updateTask(taskId, data, files);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      return { success: true, task: updated };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const deleteTask = useCallback(async (taskId) => {
    try {
      await api.deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const assignTask = useCallback(async (taskId, studentId, mentorId, mentorSharePct) => {
    try {
      const updated = await api.assignTask(taskId, { studentId, mentorId, mentorSharePct });
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      await refreshWallet();
      return { success: true, task: updated };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshWallet]);

  const completeTask = useCallback(async (taskId) => {
    try {
      const { task: updated, xpAwarded } = await api.completeTask(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      await refreshWallet();
      return { success: true, task: updated, xpAwarded };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshWallet]);

  const provideInstructions = useCallback(async (taskId, instructions) => {
    try {
      await api.provideInstructions(taskId, instructions);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, instructions } : t));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const startTask = useCallback(async (taskId) => {
    try {
      const { started_at } = await api.startTask(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'In Progress', startedAt: started_at } : t));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const submitWork = useCallback(async (taskId, workResult, files) => {
    try {
      const formData = new FormData();
      formData.append('workResult', workResult);
      if (files && files.length > 0) {
        files.forEach(f => formData.append('files', f));
      }
      
      const { task: updated } = await api.submitWork(taskId, formData);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const requestRevision = useCallback(async (taskId, revisionNotes) => {
    try {
      await api.requestRevision(taskId, revisionNotes);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Revision', revisionNotes } : t));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ─── Mentorship ─────────────────────────────────────────────
  const sendMentorshipOffer = useCallback(async (data) => {
    try {
      const offer = await api.sendMentorshipOffer(data);
      return { success: true, offer };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const acceptMentorshipOffer = useCallback(async (id) => {
    try {
      const { taskId } = await api.acceptMentorshipOffer(id);
      await refreshTasks();
      return { success: true, taskId };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshTasks]);

  const rejectMentorshipOffer = useCallback(async (id) => {
    try {
      await api.rejectMentorshipOffer(id);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ─── Chats ──────────────────────────────────────────────────
  const findOrCreateChatByTask = useCallback(async (taskId, targetUserId) => {
    try {
      const chat = await api.findOrCreateTaskChat(taskId, Number(targetUserId) || undefined);
      setChats(prev => {
        const exists = prev.find(c => c.id === chat.id);
        return exists ? prev : [...prev, chat];
      });
      return chat;
    } catch (err) {
      console.error('Task chat error:', err);
      return null;
    }
  }, []);

  const findOrCreateDirectChat = useCallback(async (otherUserId) => {
    try {
      const chat = await api.findOrCreateDirectChat(otherUserId);
      setChats(prev => {
        const exists = prev.find(c => c.id === chat.id);
        return exists ? prev : [...prev, chat];
      });
      return chat;
    } catch (err) {
      console.error('Direct chat error:', err);
      return null;
    }
  }, []);

  const openSupport = useCallback(async () => {
    try {
      const chat = await api.openSupport();
      setChats(prev => {
        const exists = prev.find(c => c.id === chat.id);
        return exists ? prev : [...prev, chat];
      });
      return chat;
    } catch (err) {
      console.error('Support chat error:', err);
      return null;
    }
  }, []);

  const sendMessage = useCallback(async (chatId, text, file) => {
    try {
      const msg = await api.sendMessage(chatId, text, file);
      // Socket handles UI update on 'new_message'
      return { success: true, message: msg };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const setChatTyping = useCallback((chatId, isTyping) => {
    if (socket && currentUser) {
      socket.emit('typing', { chatId, isTyping });
    }
  }, [socket, currentUser]);

  const markChatAsRead = useCallback(async (chatId) => {
    try {
      await api.markAsRead(chatId);
      setChats(prev => prev.map(c => {
        if (c.id === chatId) {
          return { 
            ...c, 
            messages: c.messages.map(m => 
              (currentUser && m.senderId !== currentUser.id) ? { ...m, isRead: true } : m
            ) 
          };
        }
        return c;
      }));
    } catch (err) {
      console.error('Mark as read error:', err);
    }
  }, [currentUser]);

  return (
    <AppContext.Provider value={{
      currentUser, users, tasks, chats, loading, unreadCount,
      onlineUsers, typing, socket,
      login, register, logout, updateProfile,
      applyToTask, publishTask, updateTask, deleteTask, assignTask, completeTask, refreshTasks,
      provideInstructions, startTask, submitWork, requestRevision,
      sendMentorshipOffer, acceptMentorshipOffer, rejectMentorshipOffer, refreshMentorshipOffers,
      findOrCreateChatByTask, findOrCreateDirectChat, openSupport, sendMessage, refreshChats, setChatTyping, markChatAsRead,
      refreshWallet, deposit, buyPremium, mentorshipOffers,
      refreshNotifications, markNotificationRead, clearAllNotifications, notifications, unreadNotificationsCount
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
