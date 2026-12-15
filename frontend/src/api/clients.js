import { api } from './client';

export const listClients = () => api.get('/clients').then((data) => data.clients);
export const getClient = (id) => api.get(`/clients/${id}`).then((data) => data.client);
export const createClient = (client) => api.post('/clients', client).then((data) => data.client);
export const updateClient = (id, client) => api.put(`/clients/${id}`, client).then((data) => data.client);
export const deleteClient = (id, { deleteMonitors }) => api.delete(`/clients/${id}?deleteMonitors=${deleteMonitors}`);
