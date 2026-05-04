/**
 * src/api/userApi.js — Admin user management API calls
 */
import api from './axios';

export const getAllUsers    = (params = {}) => api.get('/users', { params });
export const updateUserRole = (id, role)   => api.patch(`/users/${id}/role`, { role });
export const deactivateUser = (id)         => api.patch(`/users/${id}/deactivate`);
