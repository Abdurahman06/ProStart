import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getToken, setToken, clearToken } from '../lib/api';
import { io } from 'socket.io-client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [chats, setChats] = useState([]);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typing, setTyping] = useState({});
  const [loading, setLoading] = useState(true);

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
            const myChats = await api.getChats();
            setChats(myChats);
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
        transports: ['websocket']
      });
      
      s.on('connect', () => {
        s.emit('join', currentUser.id);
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

      setSocket(s);
      return () => s.disconnect();
    } else {
      setSocket(null);
    }
  }, [currentUser, refreshChats]);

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
      socket.emit('typing', { chatId, userId: currentUser.id, isTyping });
    }
  }, [socket, currentUser]);

  const markChatAsRead = useCallback(async (chatId) => {
    try {
      await api.markAsRead(chatId);
      setChats(prev => prev.map(c => {
        if (c.id === chatId) {
          return { ...c, messages: c.messages.map(m => ({ ...m, isRead: true })) };
        }
        return c;
      }));
    } catch (err) {
      console.error('Mark as read error:', err);
    }
  }, []);

  return (
    <AppContext.Provider value={{
      currentUser, users, tasks, chats, loading,
      onlineUsers, typing, socket,
      login, register, logout, updateProfile,
      applyToTask, publishTask, updateTask, deleteTask, assignTask, completeTask, refreshTasks,
      findOrCreateChatByTask, findOrCreateDirectChat, openSupport, sendMessage, refreshChats, setChatTyping, markChatAsRead,
      refreshWallet, deposit, buyPremium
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
