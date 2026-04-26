// src/lib/api.js — API client with JWT support

const TOKEN_KEY = 'prostart_token';

// Decode JWT payload without verifying the signature (signature is verified server-side).
// Returns null for malformed tokens.
function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    // base64url -> base64
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return true;
  // Add a 5s clock-skew margin so we don't send a token that's about to expire.
  return payload.exp * 1000 <= Date.now() + 5000;
}

export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isTokenExpired(token)) {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return token;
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
  register: (name, email, password, role, institution) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role, institution }) }),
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
  suggestDifficulty: (title, description, budget, deadline) => request('/tasks/suggest-difficulty', { method: 'POST', body: JSON.stringify({ title, description, budget, deadline }) }),
  createTask: (data, files) => {
    if (files && files.length > 0) {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) formData.append(k, v); });
      files.forEach(f => formData.append('files', f));
      const token = getToken();
      const headers = { 'Authorization': `Bearer ${token}` };
      return fetch('/api/tasks', { method: 'POST', headers, body: formData })
        .then(async res => {
          if (res.status === 401) { clearToken(); window.location.href = '/login'; throw new Error('Unauthorized'); }
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Ошибка сервера.');
          return resData;
        });
    }
    return request('/tasks', { method: 'POST', body: JSON.stringify(data) });
  },
  updateTask: (taskId, data, files) => {
    if (files && files.length > 0) {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) formData.append(k, v); });
      files.forEach(f => formData.append('files', f));
      const token = getToken();
      const headers = { 'Authorization': `Bearer ${token}` };
      return fetch(`/api/tasks/${taskId}`, { method: 'PATCH', headers, body: formData })
        .then(async res => {
          if (res.status === 401) { clearToken(); window.location.href = '/login'; throw new Error('Unauthorized'); }
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Ошибка сервера.');
          return resData;
        });
    }
    return request(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) });
  },
  deleteTask: (taskId) => request(`/tasks/${taskId}`, { method: 'DELETE' }),
  applyToTask: (taskId, proposal) => request(`/tasks/${taskId}/apply`, { method: 'POST', body: JSON.stringify(proposal) }),
  getMyApplications: () => request('/users/me/applications'),
  markApplicationsViewed: (taskId, studentIds) => request('/users/me/applications/mark-viewed', {
    method: 'POST', body: JSON.stringify({ taskId, studentIds })
  }),
  assignTask: (taskId, data) => request(`/tasks/${taskId}/assign`, { method: 'PATCH', body: JSON.stringify(data) }),
  completeTask: (taskId) => request(`/tasks/${taskId}/complete`, { method: 'PATCH' }),
  provideInstructions: (taskId, instructions) => request(`/tasks/${taskId}/provide-instructions`, { method: 'POST', body: JSON.stringify({ instructions }) }),
  startTask: (taskId) => request(`/tasks/${taskId}/start`, { method: 'POST' }),
  submitWork: (taskId, payload) => {
    if (payload instanceof FormData) {
      const token = getToken();
      const headers = { 'Authorization': `Bearer ${token}` };
      return fetch(`/api/tasks/${taskId}/submit-work`, { method: 'POST', headers, body: payload })
        .then(async res => {
          if (res.status === 401) { clearToken(); window.location.href = '/login'; throw new Error('Unauthorized'); }
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Ошибка сервера.');
          return resData;
        });
    }
    return request(`/tasks/${taskId}/submit-work`, { method: 'POST', body: JSON.stringify({ workResult: payload }) });
  },
  requestRevision: (taskId, revisionNotes) => request(`/tasks/${taskId}/request-revision`, { method: 'POST', body: JSON.stringify({ revisionNotes }) }),
  
  // Mentorship
  getMentorshipOffers: () => request('/mentorship/offers'),
  sendMentorshipOffer: (data) => request('/mentorship/offers', { method: 'POST', body: JSON.stringify(data) }),
  acceptMentorshipOffer: (id) => request(`/mentorship/offers/${id}/accept`, { method: 'PATCH' }),
  rejectMentorshipOffer: (id) => request(`/mentorship/offers/${id}/reject`, { method: 'PATCH' }),

  // Chats
  getChats: (params) => {
    if (params && typeof params === 'object') {
      const q = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => { if (v != null && v !== '') q.set(k, String(v)); });
      const qs = q.toString();
      return request('/chats' + (qs ? `?${qs}` : ''));
    }
    return request('/chats');
  },
  findOrCreateTaskChat: (taskId, targetUserId) => request(`/chats/task/${taskId}`, { method: 'POST', body: JSON.stringify({ targetUserId }) }),
  findOrCreateDirectChat: (userId) => request(`/chats/direct/${userId}`, { method: 'POST' }),
  openSupport: () => request('/chats/support', { method: 'POST' }),
  sendMessage: (chatId, text, file) => {
    if (file) {
      const formData = new FormData();
      if (text) formData.append('text', text);
      formData.append('file', file);
      const token = getToken();
      const headers = { 'Authorization': `Bearer ${token}` };
      return fetch(`/api/chats/${chatId}/messages`, { method: 'POST', headers, body: formData })
        .then(async res => {
          if (res.status === 401) { clearToken(); window.location.href = '/login'; throw new Error('Unauthorized'); }
          const resData = await res.json();
          if (!res.ok) throw new Error(resData.error || 'Ошибка сервера.');
          return resData;
        });
    }
    return request(`/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ text }) });
  },
  markAsRead: (chatId) => request(`/chats/${chatId}/read`, { method: 'POST' }),

  // Portfolio
  addPortfolio: (data, coverFile, galleryFiles) => {
    const formData = new FormData();
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined) formData.append(k, v); });
    if (coverFile) formData.append('cover', coverFile);
    if (galleryFiles?.length) {
      Array.from(galleryFiles).forEach(f => formData.append('gallery', f));
    }
    const token = getToken();
    const headers = { 'Authorization': `Bearer ${token}` };
    return fetch('/api/users/me/portfolio', { method: 'POST', headers, body: formData })
      .then(async res => {
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Ошибка');
        }
        return res.json();
      });
  },
  updatePortfolio: (id, data, coverFile, galleryFiles) => {
    const formData = new FormData();
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined) formData.append(k, v); });
    if (coverFile) formData.append('cover', coverFile);
    if (galleryFiles?.length) {
      Array.from(galleryFiles).forEach(f => formData.append('gallery', f));
    }
    const token = getToken();
    const headers = { 'Authorization': `Bearer ${token}` };
    return fetch(`/api/users/me/portfolio/${id}`, { method: 'PATCH', headers, body: formData })
      .then(async res => {
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Ошибка');
        }
        return res.json();
      });
  },
  deletePortfolio: (id) => request(`/users/me/portfolio/${id}`, { method: 'DELETE' }),

  // Reviews
  getReviews: (userId) => request(`/reviews/user/${userId}`),
  getReviewStats: (userId) => request(`/reviews/stats/${userId}`),
  createReview: (data) => request('/reviews', { method: 'POST', body: JSON.stringify(data) }),
  
  // AI helper
  generateApplication: (taskId) => request('/tasks/generate-application', { method: 'POST', body: JSON.stringify({ taskId }) }),
  generatePortfolio: (data) => request('/users/generate-portfolio', { method: 'POST', body: JSON.stringify(data) }),
  
  // Payments
  getWallet: () => request('/payments/me'),
  deposit: (amount) => request('/payments/deposit', { method: 'POST', body: JSON.stringify({ amount }) }),
  buyPremium: () => request('/payments/buy-premium', { method: 'POST' }),

  // Admin
  getAdminStats: () => request('/admin/stats'),
  getAdminUsers: (role) => request(`/admin/users${role ? `?role=${role}` : ''}`),
  deleteAdminUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  changeUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  blockUser: (id, isBlocked) => request(`/admin/users/${id}/block`, { method: 'PATCH', body: JSON.stringify({ isBlocked }) }),
  getAdminCategories: () => request('/admin/categories'),
  createAdminCategory: (name) => request('/admin/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteAdminCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),

  // ── Support tickets ──────────────────────────────────────────
  createSupportTicket: ({ subject, category, priority, message, relatedTaskId }) =>
    request('/support', { method: 'POST', body: JSON.stringify({ subject, category, priority, message, relatedTaskId }) }),
  getMySupportTickets: () => request('/support/me'),
  getAdminSupportTickets: ({ status, mine } = {}) => {
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    if (mine) q.set('mine', '1');
    const qs = q.toString();
    return request('/support' + (qs ? `?${qs}` : ''));
  },
  updateSupportTicketStatus: (id, status) =>
    request(`/support/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  assignSupportTicket: (id) => request(`/support/${id}/assign`, { method: 'PATCH' }),
  resolveSupportTicket: (id) => request(`/support/${id}/resolve`, { method: 'PATCH' }),
  getSupportRelatedChats: (ticketId) => request(`/support/${ticketId}/related-chats`),
  getSupportCandidateTasks: (ticketId) => request(`/support/${ticketId}/candidate-tasks`),
  attachSupportRelatedTask: (ticketId, relatedTaskId) =>
    request(`/support/${ticketId}/related-task`, { method: 'PATCH', body: JSON.stringify({ relatedTaskId }) }),
  getAdminTasks: () => request('/admin/tasks'),
  deleteAdminTask: (id) => request(`/admin/tasks/${id}`, { method: 'DELETE' }),
  
  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  clearAllNotifications: () => request('/notifications/all', { method: 'DELETE' }),
};
