import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';
import { toList } from '../../utils/format';

const emptyForm = {
  title: '',
  description: '',
  skills: '',
  location: '',
  jobType: 'Full-time',
  salaryMin: '',
  salaryMax: '',
  experience: 0,
  status: 'Open',
};

// Salary is typed in LPA (lakhs per year) and stored in rupees.
const toRupees = (lpa) => Math.round(Number(lpa || 0) * 100000);
const toLpa = (rupees) => (rupees ? rupees / 100000 : '');

function validate(form) {
  const errors = {};
  if (form.title.trim().length < 3) errors.title = 'Title must be at least 3 characters';
  if (form.description.trim().length < 20) errors.description = 'Description must be at least 20 characters';
  if (!form.location.trim()) errors.location = 'Location is required';
  if (form.salaryMax !== '' && Number(form.salaryMin) > Number(form.salaryMax)) {
    errors.salaryMax = 'Maximum salary must be more than minimum salary';
  }
  return errors;
}

// Used for both "Post a job" and "Edit job".
function JobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    http
      .get(`/jobs/${id}`)
      .then((res) => {
        const job = res.data.data;
        setForm({
          title: job.title,
          description: job.description,
          skills: job.skills.join(', '),
          location: job.location,
          jobType: job.jobType,
          salaryMin: toLpa(job.salaryMin),
          salaryMax: toLpa(job.salaryMax),
          experience: job.experience,
          status: job.status,
        });
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id, isEdit]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const formErrors = validate(form);
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    const data = {
      ...form,
      skills: toList(form.skills),
      salaryMin: toRupees(form.salaryMin),
      salaryMax: toRupees(form.salaryMax),
      experience: Number(form.experience),
    };

    setSaving(true);
    try {
      if (isEdit) await http.put(`/jobs/${id}`, data);
      else await http.post('/jobs', data);
      navigate('/recruiter');
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  const fieldError = (name) => errors[name] && <span className="error-text">{errors[name]}</span>;

  return (
    <form className="card narrow" onSubmit={handleSubmit} noValidate>
      <h1>{isEdit ? 'Edit job' : 'Post a new job'}</h1>
      <Alert message={error} />

      <label>
        Job title *
        <input name="title" value={form.title} onChange={handleChange} placeholder="e.g. React Developer" />
        {fieldError('title')}
      </label>
      <label>
        Description *
        <textarea name="description" rows="6" value={form.description} onChange={handleChange} placeholder="What will the person do? What do you expect?" />
        {fieldError('description')}
      </label>
      <label>
        Skills (comma separated)
        <input name="skills" value={form.skills} onChange={handleChange} placeholder="React, JavaScript, CSS" />
      </label>

      <div className="row">
        <label>
          Location *
          <input name="location" value={form.location} onChange={handleChange} placeholder="Hyderabad or Remote" />
          {fieldError('location')}
        </label>
        <label>
          Job type
          <select name="jobType" value={form.jobType} onChange={handleChange}>
            <option>Full-time</option>
            <option>Part-time</option>
            <option>Internship</option>
            <option>Contract</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          Min salary (LPA)
          <input name="salaryMin" type="number" min="0" step="0.1" value={form.salaryMin} onChange={handleChange} />
        </label>
        <label>
          Max salary (LPA)
          <input name="salaryMax" type="number" min="0" step="0.1" value={form.salaryMax} onChange={handleChange} />
          {fieldError('salaryMax')}
        </label>
      </div>

      <div className="row">
        <label>
          Experience needed (years)
          <input name="experience" type="number" min="0" max="50" value={form.experience} onChange={handleChange} />
        </label>
        <label>
          Status
          <select name="status" value={form.status} onChange={handleChange}>
            <option>Open</option>
            <option>Closed</option>
          </select>
        </label>
      </div>

      <div className="form-buttons">
        <button type="button" className="btn" onClick={() => navigate('/recruiter')}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Post job'}
        </button>
      </div>
    </form>
  );
}

export default JobFormPage;
