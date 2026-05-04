/**
 * src/api/axios.js — Configured Axios instance
 *
 * - Automatically attaches Bearer token from localStorage
 * - Intercepts 401 responses and redirects to /login
 */
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ─────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 globally ───────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('wf_token');
      localStorage.removeItem('wf_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
