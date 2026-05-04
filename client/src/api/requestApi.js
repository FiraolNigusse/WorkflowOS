/**
 * src/api/requestApi.js — Workflow request API calls
 */
import api from './axios';

export const createRequest     = (data)         => api.post('/requests', data);
export const getAllRequests     = (params = {})  => api.get('/requests', { params });
export const getRequestById    = (id)            => api.get(`/requests/${id}`);
export const updateRequest     = (id, data)      => api.patch(`/requests/${id}`, data);
export const transitionRequest = (id, data)      => api.patch(`/requests/${id}/transition`, data);
export const deleteRequest     = (id)            => api.delete(`/requests/${id}`);
