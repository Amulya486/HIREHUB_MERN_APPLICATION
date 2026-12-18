import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import http, { getErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import { formatDate, formatSalary } from '../utils/format';

function JobDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Apply form
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [applying, setApplying] = useState(false);

  // Report form
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    http
      .get(`/jobs/${id}`)
      .then((res) => setJob(res.data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  async function handleApply(e) {
    e.preventDefault();
    setError('');
    if (!resumeFile && !user.resumeUrl) {
      setError('Please choose a PDF resume, or upload one on your Profile page first.');
      return;
    }

    // FormData is needed because we may send a file.
    const formData = new FormData();
    formData.append('coverLetter', coverLetter);
    if (resumeFile) formData.append('resume', resumeFile);

    setApplying(true);
    try {
      await http.post(`/jobs/${id}/apply`, formData);
      setMessage('Application sent! You can track it on your dashboard.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setApplying(false);
    }
  }

  async function handleSave() {
    try {
      await http.post(`/saved-jobs/${id}`);
      setMessage('Job saved. You can find it on your dashboard.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleReport(e) {
    e.preventDefault();
    try {
      await http.post(`/jobs/${id}/report`, { reason });
      setMessage('Thank you. The admin will review this job.');
      setShowReport(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (!job) return error ? <Alert message={error} /> : <p className="muted">Loading...</p>;

  const isSeeker = user && user.role === 'seeker';

  return (
    <div className="details-layout">
      <section className="card">
        <Link to="/" className="muted small">← Back to jobs</Link>
        <h1>{job.title}</h1>
        <p className="company-name">{job.company?.name}</p>

        <div className="job-meta">
          <span>📍 {job.location}</span>
          <span>💼 {job.jobType}</span>
          <span>💰 {formatSalary(job.salaryMin, job.salaryMax)}</span>
          <span>🎓 {job.experience === 0 ? 'Freshers welcome' : `${job.experience}+ years`}</span>
        </div>
        {job.status === 'Closed' && <p className="alert alert-error">This job is closed.</p>}

        <h3>Skills</h3>
        <div className="skills">
          {job.skills.map((skill) => <span key={skill} className="chip">{skill}</span>)}
        </div>

        <h3>Job description</h3>
        <p className="pre-line">{job.description}</p>

        {job.company?.description && (
          <>
            <h3>About {job.company.name}</h3>
            <p>{job.company.description}</p>
            {job.company.website && <a href={job.company.website} target="_blank" rel="noreferrer">{job.company.website}</a>}
          </>
        )}
        <p className="muted small">Posted {formatDate(job.createdAt)}</p>
      </section>

      <aside className="card">
        <Alert type="success" message={message} />
        <Alert message={error} />

        {!user && (
          <p>
            <Link to="/login">Log in</Link> as a job seeker to apply for this job.
          </p>
        )}

        {user && !isSeeker && <p className="muted">Only job seekers can apply for jobs.</p>}

        {isSeeker && job.status === 'Open' && (
          <form onSubmit={handleApply}>
            <h3>Apply for this job</h3>
            <label>
              Cover letter (optional)
              <textarea rows="4" maxLength="1000" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} />
            </label>
            <label>
              Resume (PDF, max 2 MB)
              <input type="file" accept="application/pdf" onChange={(e) => setResumeFile(e.target.files[0])} />
              <span className="muted small">
                {user.resumeUrl ? 'Leave empty to use the resume from your profile.' : 'No resume in your profile yet.'}
              </span>
            </label>
            <button type="submit" className="btn btn-primary full" disabled={applying}>
              {applying ? 'Sending...' : 'Apply now'}
            </button>
          </form>
        )}

        {isSeeker && (
          <div className="side-actions">
            <button className="btn full" onClick={handleSave}>☆ Save job</button>
            <button className="btn btn-link" onClick={() => setShowReport(!showReport)}>Report this job</button>
            {showReport && (
              <form onSubmit={handleReport}>
                <textarea rows="3" placeholder="Why is this job suspicious?" value={reason} onChange={(e) => setReason(e.target.value)} />
                <button type="submit" className="btn btn-danger full">Send report</button>
              </form>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

export default JobDetailsPage;
