import { api } from './client';

const path = (clientId) => `/clients/${clientId}/updates`;

// Returns { updates, defaults }: what was sent before, and the standard texts per language.
export const getUpdates = (clientId) => api.get(path(clientId));
export const getSslExpiry = (clientId) => api.get(`${path(clientId)}/ssl`);
export const getMonthUptime = (clientId, month) => api.get(`${path(clientId)}/uptime?month=${month}`).then((data) => data.uptime);
export const previewUpdate = (clientId, update) => api.post(`${path(clientId)}/preview`, update);

function toForm(update, files) {
  const form = new FormData();
  form.append('update', JSON.stringify(update));
  files.forEach((file) => form.append('files', file));
  return form;
}

export const sendUpdate = (clientId, update, files) => api.post(path(clientId), toForm(update, files));
export const sendTestUpdate = (clientId, update, files) => api.post(`${path(clientId)}/test`, toForm(update, files));
