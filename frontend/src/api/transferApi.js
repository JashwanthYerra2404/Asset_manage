import api from './axiosInstance';

export const createRequest = (data) => api.post('/transfers', data);
export const getRequestsByCustodian = (custodianId) => api.get(`/transfers/custodian/${custodianId}`);
export const getPendingRequests = () => api.get('/transfers/pending');
export const approveRequest = (id, remarks) => api.put(`/transfers/${id}/approve`, { remarks });
export const declineRequest = (id, remarks) => api.put(`/transfers/${id}/decline`, { remarks });
