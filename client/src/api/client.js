import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export function getErrorMessage(error) {
  const details = error?.response?.data?.error?.details;
  if (Array.isArray(details) && details.length > 0) {
    return details.map((detail) => detail.message).join('. ');
  }
  return error?.response?.data?.error?.message || 'Something went wrong. Please try again.';
}

export default api;
