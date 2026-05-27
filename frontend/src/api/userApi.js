import api from './axiosInstance';

export const getUsersByRole = (role) => api.get(`/users/role/${role}`);
