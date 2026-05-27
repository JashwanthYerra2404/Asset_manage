import api from './axiosInstance';

export const downloadPdf = (cycleId) =>
  api.get(`/reports/cycle/${cycleId}/pdf`, { responseType: 'blob' });
