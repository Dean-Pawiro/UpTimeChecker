import { api } from './client';

export const getEmailSettings = () => api.get('/settings/email').then((data) => data.settings);
export const saveEmailSettings = (settings) => api.put('/settings/email', settings).then((data) => data.settings);
export const sendTestEmail = (to) => api.post('/settings/email/test', { to });
