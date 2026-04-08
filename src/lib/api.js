// src/lib/api.js — API client with JWT support

const TOKEN_KEY = 'prostart_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });

  if (res.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Ошибка сервера.');
  }

  return data;
}

// Auth
export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name, email, password, role) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role }) }),
  getMe: () => request('/auth/me'),

  // Users
  getUsers: (role) => request(`/users${role ? `?role=${role}` : ''}`),
  getUser: (id) => request(`/users/${id}`),
  updateProfile: (updates, avatarFile) => {
    if (avatarFile) {
      const formData = new FormData();
      Object.entries(updates).forEach(([k, v]) => { if (v !== undefined) formData.append(k, v); });
      formData.append('avatar', avatarFile);
      const token = getToken();
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      return fetch('/api/users/me', { method: 'PATCH', headers, body: formData })
        .then(async res => {
          if (res.status === 401) { clearToken(); window.location.href = '/login'; throw new Error('Unauthorized'); }
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Ошибка сервера.');
          return data;
        });
    }
    return request('/users/me', { method: 'PATCH', body: JSON.stringify(updates) });
  },

  // Tasks
  getTasks: () => request('/tasks'),
  getTask: (id) => request(`/tasks/${id}`),
  getCategories: () => request('/tasks/categories'),
  getDifficulties: () => request('/tasks/difficulties'),
  suggestDifficulty: (title, description) => request('/tasks/suggest-difficulty', { method: 'POST', body: JSON.stringify({ title, description }) }),
  createTask: (data) => request('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (taskId, data) => request(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTask: (taskId) => request(`/tasks/${taskId}`, { method: 'DELETE' }),
  applyToTask: (taskId, proposal) => request(`/tasks/${taskId}/apply`, { method: 'POST', body: JSON.stringify(proposal) }),
  assignTask: (taskId, studentId) => request(`/tasks/${taskId}/assign`, { method: 'PATCH', body: JSON.stringify({ studentId }) }),
  completeTask: (taskId) => request(`/tasks/${taskId}/complete`, { method: 'PATCH' }),

  // Chats
  getChats: () => request('/chats'),
  findOrCreateTaskChat: (taskId) => request(`/chats/task/${taskId}`, { method: 'POST' }),
  findOrCreateDirectChat: (userId) => request(`/chats/direct/${userId}`, { method: 'POST' }),
  sendMessage: (chatId, text) => request(`/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ text }) }),
};
