import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

const STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected'];

function ApplicantsPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    http
      .get(`/jobs/${id}/applications`)
      .then((res) => {
        setJob(res.data.job);
        setApplications(res.data.data);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  async function handleStatusChange(application, status) {
    try {
      await http.patch(`/applications/${application._id}/status`, { status });
      setApplications(applications.map((a) => (a._id === application._id ? { ...a, status } : a)));
      setMessage(`${application.applicant.name} is now "${status}"`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <>
      <Link to="/recruiter" className="muted small">← Back to dashboard</Link>
      <h1>Applicants {job && `for ${job.title}`}</h1>
      <Alert type="success" message={message} />
      <Alert message={error} />

      {applications.length === 0 ? (
        <p className="muted">No one has applied yet.</p>
      ) : (
        <div className="applicant-list">
          {applications.map((app) => (
            <div key={app._id} className="card applicant">
              <div className="applicant-top">
                <div>
                  <h3>{app.applicant.name}</h3>
                  <p className="muted">
                    {app.applicant.email}
                    {app.applicant.phone && ` · ${app.applicant.phone}`} · {app.applicant.experience} year(s) experience
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              <div className="skills">
                {app.applicant.skills.map((skill) => <span key={skill} className="chip">{skill}</span>)}
              </div>
              {app.coverLetter && <p className="cover-letter">"{app.coverLetter}"</p>}

              <div className="applicant-actions">
                <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-small">📄 View resume</a>
                <span className="muted small">Applied {formatDate(app.createdAt)}</span>
                <label className="inline">
                  Change status:
                  <select value={app.status} onChange={(e) => handleStatusChange(app, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default ApplicantsPage;
