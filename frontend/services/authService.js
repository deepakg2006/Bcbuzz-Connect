import { apiRequest, setToken } from './api';

export async function registerUser(data) {
  const res = await apiRequest('/auth/register', { method: 'POST', body: data });
  if (res.data?.token) setToken(res.data.token);
  return res.data;
}

export async function loginUser(credentials) {
  const res = await apiRequest('/auth/login', { method: 'POST', body: credentials });
  if (res.data?.token) setToken(res.data.token);
  return res.data;
}

export async function logoutUser() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    setToken(null);
  }
}

export async function fetchCurrentUser() {
  const res = await apiRequest('/auth/me');
  return res.data?.user;
}

export async function updateProfile(data) {
  const res = await apiRequest('/users/profile', { method: 'PUT', body: data });
  return res.data?.user;
}
