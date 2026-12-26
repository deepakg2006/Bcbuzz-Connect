import { apiRequest } from './api';

export async function fetchHosts(productId = null) {
  const qs = productId ? `?product_id=${encodeURIComponent(productId)}` : '';
  const res = await apiRequest(`/hosts${qs}`);
  return res.data || [];
}

export async function fetchHostOverview() {
  const res = await apiRequest('/hosts/overview');
  return res.data;
}

export async function fetchHostCustomers() {
  const res = await apiRequest('/hosts/customers');
  return res.data || [];
}
