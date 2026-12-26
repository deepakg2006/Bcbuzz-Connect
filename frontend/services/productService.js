import { apiRequest } from './api';

export async function fetchProducts(includeInactive = false) {
  const res = await apiRequest(`/products${includeInactive ? '?include_inactive=true' : ''}`);
  return res.data || [];
}

export async function fetchProduct(identifier) {
  const res = await apiRequest(`/products/${encodeURIComponent(identifier)}`);
  return res.data;
}

export async function createProduct(data) {
  const res = await apiRequest('/products', { method: 'POST', body: data });
  return res.data;
}

export async function updateProduct(id, data) {
  const res = await apiRequest(`/products/${id}`, { method: 'PUT', body: data });
  return res.data;
}
