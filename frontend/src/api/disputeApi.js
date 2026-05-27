import api from './axiosInstance';

export const getAll = () => api.get('/disputes');
export const getById = (id) => api.get(`/disputes/${id}`);
export const getByTask = (taskId) => api.get(`/disputes/task/${taskId}`);
export const getByCycle = (cycleId) => api.get(`/disputes/cycle/${cycleId}`);
export const getOpen = () => api.get('/disputes/open');
export const raise = (data) => api.post('/disputes', data);
export const resolve = (id, data) => api.put(`/disputes/${id}/resolve`, data);
export const rejectDispute = (id, data) => api.put(`/disputes/${id}/reject`, data);
