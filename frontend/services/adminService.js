import { apiRequest } from './api';

export async function fetchAdminStats() {
  const res = await apiRequest('/admin/stats');
  return res.data;
}

export async function fetchAdminCustomers() {
  const res = await apiRequest('/admin/customers');
  return res.data || [];
}

export async function fetchAdminHosts() {
  const res = await apiRequest('/admin/hosts');
  return res.data || [];
}

export async function createHost(data) {
  const res = await apiRequest('/admin/hosts', { method: 'POST', body: data });
  return res.data;
}

export async function assignHostProducts(hostId, productIds) {
  const res = await apiRequest(`/admin/hosts/${hostId}/products`, {
    method: 'PUT',
    body: { product_ids: productIds },
  });
  return res.data;
}

export async function updateUserStatus(userId, isActive) {
  const res = await apiRequest(`/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: { is_active: isActive },
  });
  return res.data;
}

export async function fetchAdminBookings(status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await apiRequest(`/admin/bookings${qs}`);
  return res.data || [];
}

export async function fetchSystemSettings() {
  const res = await apiRequest('/admin/settings');
  return res.data || [];
}

export async function updateSystemSettings(settings) {
  const res = await apiRequest('/admin/settings', {
    method: 'PUT',
    body: { settings },
  });
  return res.data || [];
}
