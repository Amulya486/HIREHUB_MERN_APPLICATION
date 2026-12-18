import axios from 'axios';

const http = axios.create({ baseURL: '/api' });

// Attach the login token (if any) to every request.
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns an axios error into a message we can show to the user.
export function getErrorMessage(error) {
  if (!error.response) return 'Cannot connect to the server. Is the backend running?';
  const { message, errors } = error.response.data || {};
  if (errors && errors.length > 0) return errors.map((e) => e.message).join(', ');
  return message || 'Something went wrong';
}

export default http;
