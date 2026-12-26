const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const TOKEN_KEY = 'bcbuzz_auth_token';

export function getToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error(
      'Unable to reach the backend API. Make sure the backend server is running at http://localhost:5000.'
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Unexpected response from server (${response.status}).`);
  }

  if (!response.ok || payload?.success === false) {
    const err = new Error(payload?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.details = payload?.details || null;
    throw err;
  }

  return payload;
}
