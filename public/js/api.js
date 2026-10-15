'use strict';
// Shared API client — included in every page

const api = {
  // ── Storage helpers ─────────────────────────────────────────
  getToken: () => localStorage.getItem('cm_token'),
  getUser:  () => JSON.parse(localStorage.getItem('cm_user') || 'null'),

  setAuth(token, user) {
    localStorage.setItem('cm_token', token);
    localStorage.setItem('cm_user', JSON.stringify(user));
  },

  clearAuth() {
    localStorage.removeItem('cm_token');
    localStorage.removeItem('cm_user');
  },

  // Redirect to login if not authenticated; returns false if redirected
  requireAuth() {
    if (!this.getToken()) {
      window.location.href = '/login.html';
      return false;
    }
    return true;
  },

  // Redirect to dashboard if already authenticated (for login page)
  redirectIfAuthed() {
    if (this.getToken()) {
      window.location.href = '/dashboard.html';
      return true;
    }
    return false;
  },

  // ── Generic fetch wrapper ────────────────────────────────────
  async fetch(path, options = {}) {
    const token = this.getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch('/api' + path, { ...options, headers });
      if (res.status === 401) {
        this.clearAuth();
        window.location.href = '/login.html';
        return null;
      }
      return await res.json();
    } catch {
      return { error: 'Network error' };
    }
  },

  // ── Auth endpoints ───────────────────────────────────────────
  auth: {
    register: (username, password) =>
      api.fetch('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
    login: (username, password) =>
      api.fetch('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  },

  // ── Score endpoints ──────────────────────────────────────────
  scores: {
    submit: data =>
      api.fetch('/scores', { method: 'POST', body: JSON.stringify(data) }),
    leaderboard: (levelId, difficulty) =>
      api.fetch(`/scores/leaderboard/${levelId}${difficulty ? '?difficulty=' + difficulty : ''}`),
    my: () => api.fetch('/scores/my'),
  },

  journey: {
    get: () => api.fetch('/journey'),
  },

  lab: {
    creatures: () => api.fetch('/lab/creatures'),
  },

  // ── Profile endpoints ────────────────────────────────────────
  profile: {
    get: () => api.fetch('/profile'),
    update: data => api.fetch('/profile', { method: 'PUT', body: JSON.stringify(data) }),
    achievements: () => api.fetch('/profile/achievements'),
  },
};

// ── Toast utility (available on all pages) ───────────────────
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✓', error: '✗', info: 'ℹ' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}
