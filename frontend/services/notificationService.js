import { apiRequest } from './api';

export async function fetchNotifications() {
  const res = await apiRequest('/notifications');
  return res.data || [];
}

export async function markNotificationRead(id) {
  const res = await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
  return res.data;
}
