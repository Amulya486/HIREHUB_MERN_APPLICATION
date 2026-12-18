import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/http';
import Alert from '../components/Alert';

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter a valid email';
  if (form.password.length < 6) errors.password = 'Password must be at least 6 characters';
  if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'seeker' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const formErrors = validate(form);
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    setLoading(true);
    try {
      const { name, email, password, role } = form;
      const user = await register({ name, email, password, role });
      // Recruiters first need a company profile; seekers go to their profile to add skills and resume.
      navigate(user.role === 'recruiter' ? '/recruiter/company' : '/profile');
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form className="card auth-form" onSubmit={handleSubmit} noValidate>
      <h1>Create an account</h1>
      <Alert message={error} />

      <div className="role-picker">
        <label className={form.role === 'seeker' ? 'selected' : ''}>
          <input type="radio" name="role" value="seeker" checked={form.role === 'seeker'} onChange={handleChange} />
          I am looking for a job
        </label>
        <label className={form.role === 'recruiter' ? 'selected' : ''}>
          <input type="radio" name="role" value="recruiter" checked={form.role === 'recruiter'} onChange={handleChange} />
          I am hiring
        </label>
      </div>

      <label>
        Full name
        <input name="name" value={form.name} onChange={handleChange} />
        {errors.name && <span className="error-text">{errors.name}</span>}
      </label>
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={handleChange} />
        {errors.email && <span className="error-text">{errors.email}</span>}
      </label>
      <label>
        Password
        <input name="password" type="password" value={form.password} onChange={handleChange} />
        {errors.password && <span className="error-text">{errors.password}</span>}
      </label>
      <label>
        Confirm password
        <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} />
        {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
      </label>

      <button type="submit" className="btn btn-primary full" disabled={loading}>
        {loading ? 'Creating account...' : 'Register'}
      </button>
      <p className="center">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </form>
  );
}

export default RegisterPage;
