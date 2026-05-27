import api from './axiosInstance';

export const getAll = () => api.get('/cycles');
export const getById = (id) => api.get(`/cycles/${id}`);
export const getByDepartment = (dept) => api.get(`/cycles/department/${dept}`);
export const create = (cycle) => api.post('/cycles', cycle);
export const assignAndStart = (id, verifierIds) => api.put(`/cycles/${id}/assign-and-start`, { verifierIds });
export const start = (id) => api.put(`/cycles/${id}/start`);
export const submitToHod = (id) => api.put(`/cycles/${id}/submit-to-hod`);
export const verifierSubmit = (id, verifierId, signature) => api.put(`/cycles/${id}/verifier-submit`, { verifierId, signature });
export const complete = (id, signature) => api.put(`/cycles/${id}/complete`, { signature });
export const recheck = (id) => api.put(`/cycles/${id}/recheck`);
export const finalize = (id) => api.put(`/cycles/${id}/finalize`);
export const remove = (id) => api.delete(`/cycles/${id}`);
export const checkHod = (department) => api.get(`/cycles/check-hod/${encodeURIComponent(department)}`);
