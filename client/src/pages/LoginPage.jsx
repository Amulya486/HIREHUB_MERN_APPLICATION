import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/http';
import Alert from '../components/Alert';

const DASHBOARD = { seeker: '/seeker', recruiter: '/recruiter', admin: '/admin' };

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Please enter your email and password');
      return;
    }
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(DASHBOARD[user.role]);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form className="card auth-form" onSubmit={handleSubmit} noValidate>
      <h1>Login</h1>
      <Alert message={error} />
      <label>
        Email
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label>
        Password
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </label>
      <button type="submit" className="btn btn-primary full" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
      <p className="center">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}

export default LoginPage;
