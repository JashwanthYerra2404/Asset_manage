import api from './axiosInstance';

export const requestCertificate = (data) => api.post('/certificates/request', data);
export const getAllRequests = () => api.get('/certificates/all');
export const getCustodianRequests = (custodianId) => api.get(`/certificates/custodian/${custodianId}`);
export const signCertificate = (id, signatureUrl) => api.post(`/certificates/${id}/sign`, { signatureUrl });
export const submitCertificate = (id) => api.post(`/certificates/${id}/submit`);
export const previewCertificate = (id) => api.get(`/certificates/${id}/preview`, { responseType: 'blob' });
