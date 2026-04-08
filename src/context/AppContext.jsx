import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getToken, setToken, clearToken } from '../lib/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load initial data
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

  const register = useCallback(async (name, email, password, role) => {
    try {
      const { token, user } = await api.register(name, email, password, role);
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
  const refreshTasks = useCallback(async () => {
    try {
      const allTasks = await api.getTasks();
      setTasks(allTasks);
    } catch (err) {
      console.error('Refresh tasks error:', err);
    }
  }, []);

  const applyToTask = useCallback(async (taskId, proposal = {}) => {
    try {
      await api.applyToTask(taskId, proposal);
      await refreshTasks();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, [refreshTasks]);

  const publishTask = useCallback(async (data) => {
    try {
      const newTask = await api.createTask(data);
      setTasks(prev => [newTask, ...prev]);
      return { success: true, task: newTask };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateTask = useCallback(async (taskId, data) => {
    try {
      const updated = await api.updateTask(taskId, data);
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

  const assignTask = useCallback(async (taskId, studentId) => {
    try {
      const updated = await api.assignTask(taskId, studentId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      return { success: true, task: updated };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const completeTask = useCallback(async (taskId) => {
    try {
      const { task: updated, xpAwarded } = await api.completeTask(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      return { success: true, task: updated, xpAwarded };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  // ─── Chats ──────────────────────────────────────────────────
  const refreshChats = useCallback(async () => {
    try {
      if (!getToken()) return;
      const myChats = await api.getChats();
      setChats(myChats);
    } catch (err) {
      console.error('Refresh chats error:', err);
    }
  }, []);

  const findOrCreateChatByTask = useCallback(async (taskId) => {
    try {
      const chat = await api.findOrCreateTaskChat(taskId);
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

  const sendMessage = useCallback(async (chatId, text) => {
    try {
      const msg = await api.sendMessage(chatId, text);
      setChats(prev => prev.map(c => {
        if (c.id !== chatId) return c;
        return { ...c, messages: [...c.messages, msg] };
      }));
    } catch (err) {
      console.error('Send message error:', err);
    }
  }, []);

  return (
    <AppContext.Provider value={{
      currentUser, users, tasks, chats, loading,
      login, register, logout, updateProfile,
      applyToTask, publishTask, updateTask, deleteTask, assignTask, completeTask, refreshTasks,
      findOrCreateChatByTask, findOrCreateDirectChat, sendMessage, refreshChats,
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
