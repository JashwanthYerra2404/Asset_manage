import api from './axiosInstance';

export const getAll = () => api.get('/inventory');
export const getById = (id) => api.get(`/inventory/${id}`);
export const getByDepartment = (dept) => api.get(`/inventory/department/${dept}`);
export const getByCustodian = (id) => api.get(`/inventory/custodian/${id}`);
export const create = (item) => api.post('/inventory', item);
export const update = (id, item) => api.put(`/inventory/${id}`, item);
export const updateLocation = (id, location) => api.put(`/inventory/${id}/location`, { location });
export const assignCustodian = (id, data) => api.put(`/inventory/${id}/assign`, data);
export const bulkUpload = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/inventory/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
};
export const remove = (id) => api.delete(`/inventory/${id}`);
export const transfer = (data) => api.post('/inventory/transfer', data);
export const getActiveDepartments = () => api.get('/inventory/active-departments');
