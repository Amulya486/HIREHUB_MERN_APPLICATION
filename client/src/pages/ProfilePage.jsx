import { useState } from 'react';
import http, { getErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import { toList } from '../utils/format';

function ProfilePage() {
  const { user, setUser } = useAuth();
  const isSeeker = user.role === 'seeker';

  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || '',
    skills: user.skills.join(', '),
    experience: user.experience,
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    const data = { name: form.name, phone: form.phone };
    if (isSeeker) {
      data.skills = toList(form.skills);
      data.experience = Number(form.experience);
    }
    try {
      const res = await http.put('/users/profile', data);
      setUser(res.data.user);
      setMessage('Profile saved');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    if (!resumeFile) {
      setError('Please choose a PDF file');
      return;
    }
    const formData = new FormData();
    formData.append('resume', resumeFile);
    try {
      const res = await http.post('/users/resume', formData);
      setUser(res.data.user);
      setMessage('Resume uploaded');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="narrow">
      <h1>My profile</h1>
      <Alert type="success" message={message} />
      <Alert message={error} />

      <form className="card" onSubmit={handleSave}>
        <h3>Basic details</h3>
        <label>
          Name
          <input name="name" value={form.name} onChange={handleChange} />
        </label>
        <label>
          Email
          <input value={user.email} disabled />
        </label>
        <label>
          Phone
          <input name="phone" value={form.phone} onChange={handleChange} placeholder="e.g. 9876543210" />
        </label>
        {isSeeker && (
          <>
            <label>
              Skills (comma separated)
              <input name="skills" value={form.skills} onChange={handleChange} placeholder="React, Node.js, SQL" />
            </label>
            <label>
              Experience (years)
              <input name="experience" type="number" min="0" max="50" value={form.experience} onChange={handleChange} />
            </label>
          </>
        )}
        <button type="submit" className="btn btn-primary">Save profile</button>
      </form>

      {isSeeker && (
        <form className="card" onSubmit={handleUpload}>
          <h3>Resume</h3>
          {user.resumeUrl ? (
            <p>
              Current resume: <a href={user.resumeUrl} target="_blank" rel="noreferrer">View PDF</a>
            </p>
          ) : (
            <p className="muted">You have not uploaded a resume yet.</p>
          )}
          <input type="file" accept="application/pdf" onChange={(e) => setResumeFile(e.target.files[0])} />
          <button type="submit" className="btn btn-primary">Upload resume</button>
        </form>
      )}
    </div>
  );
}

export default ProfilePage;
