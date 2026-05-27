import api from './axiosInstance';

export const getMyTasks = (verifierId) => api.get('/verifications/my-tasks', { params: { verifierId } });
export const getPendingTasks = (verifierId) => api.get('/verifications/my-tasks/pending', { params: { verifierId } });
export const getByCycle = (cycleId) => api.get(`/verifications/cycle/${cycleId}`);
export const getById = (id) => api.get(`/verifications/${id}`);
export const getByItemId = (itemId) => api.get(`/verifications/item/${itemId}`);
export const submit = (id, data) => api.put(`/verifications/${id}/submit`, data);
export const bulkSubmit = (taskIds) => api.put('/verifications/bulk-submit', { taskIds });
export const uploadImage = (id, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`/verifications/${id}/upload-image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
};
export const getImages = (id) => api.get(`/verifications/${id}/images`);
export const accept = (id) => api.put(`/verifications/${id}/accept`);
export const reject = (id) => api.put(`/verifications/${id}/reject`);
export const getCompletion = (cycleId) => api.get(`/verifications/cycle/${cycleId}/completion`);
export const getByCustodian = (custodianId) => api.get(`/verifications/custodian/${custodianId}`);
export const bulkAccept = (taskIds) => api.post('/verifications/bulk-accept', taskIds);
