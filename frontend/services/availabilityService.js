import { apiRequest } from './api';

export async function fetchAvailableSlots({ hostId, productId, date, durationMinutes }) {
  const params = new URLSearchParams({ host_id: hostId, date });
  if (productId) params.set('product_id', productId);
  if (durationMinutes) params.set('duration_minutes', String(durationMinutes));
  const res = await apiRequest(`/availability/slots?${params.toString()}`);
  return res.data;
}

export async function fetchMyAvailability() {
  const res = await apiRequest('/availability/me');
  return res.data;
}

export async function updateMyAvailability(windows) {
  const res = await apiRequest('/availability/me', {
    method: 'PUT',
    body: { windows },
  });
  return res.data;
}

export async function createAvailabilityException(data) {
  const res = await apiRequest('/availability/exceptions', {
    method: 'POST',
    body: data,
  });
  return res.data;
}

export async function deleteAvailabilityException(id) {
  await apiRequest(`/availability/exceptions/${id}`, { method: 'DELETE' });
}
