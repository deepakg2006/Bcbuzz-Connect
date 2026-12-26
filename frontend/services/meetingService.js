import { apiRequest } from './api';

export async function fetchProviders() {
  const res = await apiRequest('/meetings/providers');
  return res.data || [];
}

export async function startMeeting(bookingId) {
  const res = await apiRequest(`/meetings/${bookingId}/start`, { method: 'POST' });
  return res.data;
}

export async function endMeeting(bookingId) {
  const res = await apiRequest(`/meetings/${bookingId}/end`, { method: 'POST' });
  return res.data;
}

export async function extendMeeting(bookingId, { additional_minutes, reason }) {
  const res = await apiRequest(`/meetings/${bookingId}/extend`, {
    method: 'POST',
    body: { additional_minutes: Number(additional_minutes), reason },
  });
  return res.data;
}

export async function reduceMeeting(bookingId, { new_duration_minutes, reason }) {
  const res = await apiRequest(`/meetings/${bookingId}/reduce`, {
    method: 'POST',
    body: { new_duration_minutes: Number(new_duration_minutes), reason },
  });
  return res.data;
}

export async function fetchMeetingActivity(bookingId) {
  const res = await apiRequest(`/meetings/${bookingId}/activity`);
  return res.data || [];
}
