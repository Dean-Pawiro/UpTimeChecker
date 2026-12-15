import { api } from './client';

export const getSetupStatus = () => api.get('/auth/setup');
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (email, password, name) => api.post('/auth/register', { email, password, name });
export const getCurrentUser = () => api.get('/auth/me').then((data) => data.user);

export const listUsers = () => api.get('/auth/users').then((data) => data.users);
export const addUser = (user) => api.post('/auth/users', user);
export const updateUserRole = (id, role) => api.put(`/auth/users/${id}/role`, { role });
export const deleteUser = (id) => api.delete(`/auth/users/${id}`);
