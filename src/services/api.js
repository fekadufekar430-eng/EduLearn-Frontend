import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Authorization: Bearer <session-token> በራሱ እንዲጨምር
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('edulearn_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Backend / Validation error መልዕክትን በንጽህና ለማውጣት
export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors[0].msg || data.errors[0].message || data.message || fallback;
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (error?.message === 'Network Error') {
    return 'Cannot connect to the backend server. Make sure the Server is running on port 5000.';
  }
  return fallback;
}

export default api;