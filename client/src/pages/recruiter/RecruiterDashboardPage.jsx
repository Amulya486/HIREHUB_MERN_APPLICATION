import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

function RecruiterDashboardPage() {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const [companyRes, jobsRes] = await Promise.all([http.get('/companies/mine'), http.get('/jobs/mine')]);
      setCompany(companyRes.data.data);
      setJobs(jobsRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleDelete(job) {
    if (!window.confirm(`Delete "${job.title}"? All its applications will also be deleted.`)) return;
    try {
      await http.delete(`/jobs/${job._id}`);
      setJobs(jobs.filter((j) => j._id !== job._id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleToggleStatus(job) {
    const status = job.status === 'Open' ? 'Closed' : 'Open';
    try {
      await http.put(`/jobs/${job._id}`, { status });
      setJobs(jobs.map((j) => (j._id === job._id ? { ...j, status } : j)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (loading) return <p className="muted">Loading...</p>;

  const totalApplicants = jobs.reduce((sum, job) => sum + job.applicantCount, 0);

  return (
    <>
      <div className="page-header">
        <h1>Recruiter dashboard</h1>
        {company && <Link to="/recruiter/jobs/new" className="btn btn-primary">+ Post a job</Link>}
      </div>
      <Alert message={error} />

      {!company ? (
        <div className="card">
          <h2>Welcome! First, add your company</h2>
          <p>You need a company profile before you can post jobs.</p>
          <Link to="/recruiter/company" className="btn btn-primary">Create company profile</Link>
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><strong>{jobs.length}</strong><span>Jobs posted</span></div>
            <div className="stat good"><strong>{jobs.filter((j) => j.status === 'Open').length}</strong><span>Open jobs</span></div>
            <div className="stat"><strong>{totalApplicants}</strong><span>Total applicants</span></div>
            <div className="stat">
              <strong className="small-text">{company.name}</strong>
              <Link to="/recruiter/company">Edit company</Link>
            </div>
          </div>

          <section className="card">
            <h2>My job posts</h2>
            {jobs.length === 0 ? (
              <p className="muted">No jobs yet. Click "Post a job" to add your first one.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Title</th><th>Posted</th><th>Applicants</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <tr key={job._id}>
                      <td><Link to={`/jobs/${job._id}`}>{job.title}</Link></td>
                      <td>{formatDate(job.createdAt)}</td>
                      <td>
                        <Link to={`/recruiter/jobs/${job._id}/applicants`}>{job.applicantCount} applicant(s)</Link>
                      </td>
                      <td><StatusBadge status={job.status} /></td>
                      <td className="actions">
                        <button className="btn btn-small" onClick={() => handleToggleStatus(job)}>
                          {job.status === 'Open' ? 'Close' : 'Reopen'}
                        </button>
                        <Link to={`/recruiter/jobs/${job._id}/edit`} className="btn btn-small">Edit</Link>
                        <button className="btn btn-small btn-danger" onClick={() => handleDelete(job)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </>
  );
}

export default RecruiterDashboardPage;
