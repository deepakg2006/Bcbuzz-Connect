import { apiRequest } from './api';

export async function createBooking(data) {
  const res = await apiRequest('/bookings', { method: 'POST', body: data });
  return res.data;
}

export async function fetchBookings({ status, scope, page = 1, limit = 50 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  if (scope) params.set('scope', scope);
  const res = await apiRequest(`/bookings?${params.toString()}`);
  return { items: res.data || [], meta: res.meta || null };
}

export async function fetchBookingById(id) {
  const res = await apiRequest(`/bookings/${id}`);
  return res.data;
}

export async function rescheduleBooking(id, data) {
  const res = await apiRequest(`/bookings/${id}/reschedule`, {
    method: 'PATCH',
    body: data,
  });
  return res.data;
}

export async function cancelBooking(id, reason = '') {
  const res = await apiRequest(`/bookings/${id}/cancel`, {
    method: 'PATCH',
    body: { reason },
  });
  return res.data;
}
