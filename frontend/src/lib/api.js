import axios from 'axios';

const API_BASE = process.env.REACT_APP_BACKEND_URL;
export const hasBackend = Boolean(API_BASE);
const API = `${API_BASE}/api`;

const api = axios.create({ baseURL: API });

// Keeps each guest's cart separate.
function sessionId() {
  let id = localStorage.getItem('ft_session');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('ft_session', id);
  }
  return id;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ft_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Session-Id'] = sessionId();
  return config;
});

// Auth
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

// Products
export const productApi = {
  list: (params) => api.get('/products', { params }),
  get: (id) => api.get(`/products/${id}`),
  categories: () => api.get('/products/categories/list'),
  pricing: (sku, quantity) => api.get('/b2b/pricing', { params: { sku, quantity } }),
};

// Cart
export const cartApi = {
  get: () => api.get('/cart'),
  update: (items) => api.post('/cart', { items }),
};

// Checkout
export const checkoutApi = {
  createSession: (originUrl) => api.post('/checkout/session', { origin_url: originUrl }),
  getStatus: (sessionId) => api.get(`/checkout/status/${sessionId}`),
};

// Subscriptions
export const subscriptionApi = {
  list: () => api.get('/subscriptions'),
  create: (data) => api.post('/subscriptions', data),
  update: (id, data) => api.patch(`/subscriptions/${id}`, data),
};

// Orders
export const orderApi = {
  list: () => api.get('/orders'),
  get: (id) => api.get(`/orders/${id}`),
};

// Dashboard
export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};

// Contact
export const contactApi = {
  submit: (data) => api.post('/contact', data),
};

// Intelligence
export const intelligenceApi = {
  customer: () => api.get('/intelligence/customer'),
  fleet: () => api.get('/intelligence/fleet'),
};

// Admin Sync
export const syncApi = {
  run: () => api.post('/admin/sync'),
  status: () => api.get('/admin/sync/status'),
  suppliers: () => api.get('/admin/suppliers'),
};

// Invoices
export const invoiceApi = {
  list: () => api.get('/invoices'),
  get: (id) => api.get(`/invoices/${id}`),
};

export default api;
