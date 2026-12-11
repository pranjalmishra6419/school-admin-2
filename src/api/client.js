import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

let pendingCount = 0;
const listeners = new Set();

const notifyLoading = () => {
  const active = pendingCount > 0;
  listeners.forEach((fn) => fn(active));
};

export const subscribeGlobalLoading = (fn) => {
  listeners.add(fn);
  fn(pendingCount > 0);
  return () => listeners.delete(fn);
};

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(
  (config) => {
    pendingCount += 1;
    notifyLoading();
    const token = localStorage.getItem('erp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => {
    pendingCount = Math.max(0, pendingCount - 1);
    notifyLoading();
    return Promise.reject(err);
  }
);

api.interceptors.response.use(
  (res) => {
    pendingCount = Math.max(0, pendingCount - 1);
    notifyLoading();
    return res;
  },
  (err) => {
    pendingCount = Math.max(0, pendingCount - 1);
    notifyLoading();
    if (err.response?.status === 401) {
      localStorage.removeItem('erp_token');
      localStorage.removeItem('erp_user');
    } else if (err.response?.status === 403 && err.config?.method === 'get') {
      // Do not spam alerts on background/restricted GET lookups
    } else if (!err.config?.silentError && window.__erpToast) {
      const msg = err.response?.data?.message || err.message || 'Request failed';
      window.__erpToast.error(msg);
    }
    return Promise.reject(err);
  }
);

export const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${SERVER_URL}${url.startsWith('/') ? url : `/${url}`}`;
};

export const uploadFile = async (file, folder = 'school-erp') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);
  const { data } = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export default api;
