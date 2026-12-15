import { api } from './client';

export const listMonitors = () => api.get('/monitors').then((data) => data.monitors);
export const createMonitor = (monitor) => api.post('/monitors', monitor).then((data) => data.monitor);
export const updateMonitor = (id, monitor) => api.put(`/monitors/${id}`, monitor).then((data) => data.monitor);
export const deleteMonitor = (id) => api.delete(`/monitors/${id}`);

// `params` is a period: hours, fromDate and toDate, or barBucketIndex.
export const getMonitorLogs = (id, params) => api.get(`/monitors/${id}/logs?${new URLSearchParams(params)}`);
export const clearMonitorLogs = (id) => api.delete(`/monitors/${id}/logs`);

export const listAlerts = (id) => api.get(`/monitors/${id}/alerts`).then((data) => data.alerts);
export const setAlertRecipients = (id, userIds) => (
  api.put(`/monitors/${id}/alert-recipient`, { userIds }).then((data) => data.monitor)
);

export const listShares = (id) => api.get(`/monitors/${id}/shares`);
export const addShare = (id, email, role) => api.post(`/monitors/${id}/shares`, { email, role });
export const updateShare = (id, shareId, role) => api.put(`/monitors/${id}/shares/${shareId}`, { role });
export const removeShare = (id, shareId) => api.delete(`/monitors/${id}/shares/${shareId}`);

// Resolves to null when the monitor has no contact yet.
export const getContact = (id) => api.get(`/contact-info/${id}`).catch((err) => {
  if (err.status === 404) return null;
  throw err;
});
export const saveContact = (id, contact) => api.post(`/contact-info/${id}`, contact);
