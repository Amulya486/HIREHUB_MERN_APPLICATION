import { createContext, useContext, useEffect, useState } from 'react';
import http from '../api/http';

const AuthContext = createContext(null);

// Keeps the logged-in user available to every page.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page load, if a token is saved, fetch the user it belongs to.
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setLoading(false);
      return;
    }
    http
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token')) // token expired or user blocked
      .finally(() => setLoading(false));
  }, []);

  function saveSession(data) {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function login(email, password) {
    const res = await http.post('/auth/login', { email, password });
    return saveSession(res.data);
  }

  async function register(form) {
    const res = await http.post('/auth/register', form);
    return saveSession(res.data);
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
