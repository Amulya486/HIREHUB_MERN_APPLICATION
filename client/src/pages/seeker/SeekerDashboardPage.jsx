import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

function SeekerDashboardPage() {
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const [appsRes, savedRes] = await Promise.all([http.get('/applications/mine'), http.get('/saved-jobs')]);
      setApplications(appsRes.data.data);
      setSavedJobs(savedRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleUnsave(jobId) {
    try {
      await http.delete(`/saved-jobs/${jobId}`);
      setSavedJobs(savedJobs.filter((s) => s.job._id !== jobId));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const count = (status) => applications.filter((a) => a.status === status).length;

  return (
    <>
      <h1>My dashboard</h1>
      <Alert message={error} />

      <div className="stats">
        <div className="stat"><strong>{applications.length}</strong><span>Applied</span></div>
        <div className="stat"><strong>{count('Under Review')}</strong><span>Under review</span></div>
        <div className="stat good"><strong>{count('Shortlisted') + count('Selected')}</strong><span>Shortlisted / Selected</span></div>
        <div className="stat"><strong>{savedJobs.length}</strong><span>Saved jobs</span></div>
      </div>

      <section className="card">
        <h2>My applications</h2>
        {applications.length === 0 ? (
          <p className="muted">You have not applied for any job yet. <Link to="/">Browse jobs</Link></p>
        ) : (
          <table>
            <thead>
              <tr><th>Job</th><th>Company</th><th>Applied on</th><th>Status</th></tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app._id}>
                  <td>{app.job ? <Link to={`/jobs/${app.job._id}`}>{app.job.title}</Link> : 'Job removed'}</td>
                  <td>{app.job?.company?.name}</td>
                  <td>{formatDate(app.createdAt)}</td>
                  <td><StatusBadge status={app.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2>Saved jobs</h2>
        {savedJobs.length === 0 ? (
          <p className="muted">No saved jobs. Use "Save job" on any job page.</p>
        ) : (
          <ul className="simple-list">
            {savedJobs.map((saved) => (
              <li key={saved._id}>
                <span>
                  <Link to={`/jobs/${saved.job._id}`}>{saved.job.title}</Link>
                  <span className="muted"> · {saved.job.company?.name} · {saved.job.location}</span>
                  {saved.job.status === 'Closed' && <span className="muted"> (closed)</span>}
                </span>
                <button className="btn btn-small" onClick={() => handleUnsave(saved.job._id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default SeekerDashboardPage;
