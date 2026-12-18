import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';

function CompanyPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', website: '', location: '', description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Fill the form if the company already exists.
  useEffect(() => {
    http
      .get('/companies/mine')
      .then((res) => {
        const company = res.data.data;
        if (company) {
          setForm({
            name: company.name,
            website: company.website,
            location: company.location,
            description: company.description,
          });
        }
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError('Company name must be at least 2 characters');
      return;
    }
    setSaving(true);
    try {
      await http.put('/companies/mine', form);
      navigate('/recruiter');
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form className="card narrow" onSubmit={handleSubmit} noValidate>
      <h1>Company profile</h1>
      <Alert message={error} />
      <label>
        Company name *
        <input name="name" value={form.name} onChange={handleChange} />
      </label>
      <label>
        Website
        <input name="website" value={form.website} onChange={handleChange} placeholder="https://example.com" />
      </label>
      <label>
        Location
        <input name="location" value={form.location} onChange={handleChange} placeholder="Hyderabad" />
      </label>
      <label>
        About the company
        <textarea name="description" rows="4" maxLength="1000" value={form.description} onChange={handleChange} />
      </label>
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : 'Save company'}
      </button>
    </form>
  );
}

export default CompanyPage;
