import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http, { getErrorMessage } from '../../api/http';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

const TABS = ['Users', 'Jobs', 'Reports'];

function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [tab, setTab] = useState('Users');
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const [statsRes, usersRes, jobsRes, reportsRes] = await Promise.all([
        http.get('/admin/stats'),
        http.get('/admin/users'),
        http.get('/admin/jobs'),
        http.get('/admin/reports'),
      ]);
      setStats(statsRes.data.data);
      setUsers(usersRes.data.data);
      setJobs(jobsRes.data.data);
      setReports(reportsRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // After any change, reload everything so the numbers stay correct.
  async function runAction(request) {
    try {
      await request();
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const toggleBlock = (user) => runAction(() => http.patch(`/admin/users/${user._id}/block`));

  const deleteJob = (job) => {
    if (!window.confirm(`Delete "${job.title}" and all its applications?`)) return;
    runAction(() => http.delete(`/jobs/${job._id}`));
  };

  const updateReport = (report, status) => runAction(() => http.patch(`/admin/reports/${report._id}`, { status }));

  if (!stats) return error ? <Alert message={error} /> : <p className="muted">Loading...</p>;

  return (
    <>
      <h1>Admin dashboard</h1>
      <Alert message={error} />

      <div className="stats">
        <div className="stat"><strong>{stats.seekers}</strong><span>Job seekers</span></div>
        <div className="stat"><strong>{stats.recruiters}</strong><span>Recruiters</span></div>
        <div className="stat good"><strong>{stats.openJobs} / {stats.totalJobs}</strong><span>Open / total jobs</span></div>
        <div className="stat"><strong>{stats.totalApplications}</strong><span>Applications</span></div>
        <div className={`stat ${stats.openReports > 0 ? 'bad' : ''}`}><strong>{stats.openReports}</strong><span>Open reports</span></div>
      </div>

      <section className="card">
        <h2>Applications by status</h2>
        <div className="status-row">
          {Object.entries(stats.applicationsByStatus).map(([status, count]) => (
            <span key={status}><StatusBadge status={status} /> {count}</span>
          ))}
        </div>
      </section>

      <div className="tabs">
        {TABS.map((name) => (
          <button key={name} className={tab === name ? 'tab active' : 'tab'} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      <section className="card">
        {tab === 'Users' && (
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td className="capitalize">{user.role}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>{user.isActive ? 'Active' : <span className="text-danger">Blocked</span>}</td>
                  <td>
                    {user.role !== 'admin' && (
                      <button className={`btn btn-small ${user.isActive ? 'btn-danger' : ''}`} onClick={() => toggleBlock(user)}>
                        {user.isActive ? 'Block' : 'Unblock'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'Jobs' && (
          <table>
            <thead>
              <tr><th>Title</th><th>Company</th><th>Recruiter</th><th>Posted</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job._id}>
                  <td><Link to={`/jobs/${job._id}`}>{job.title}</Link></td>
                  <td>{job.company?.name}</td>
                  <td>{job.recruiter?.name}</td>
                  <td>{formatDate(job.createdAt)}</td>
                  <td><StatusBadge status={job.status} /></td>
                  <td><button className="btn btn-small btn-danger" onClick={() => deleteJob(job)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'Reports' &&
          (reports.length === 0 ? (
            <p className="muted">No reports. 🎉</p>
          ) : (
            <table>
              <thead>
                <tr><th>Job</th><th>Reason</th><th>Reported by</th><th>Date</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report._id}>
                    <td>{report.job ? <Link to={`/jobs/${report.job._id}`}>{report.job.title}</Link> : 'Job deleted'}</td>
                    <td>{report.reason}</td>
                    <td>{report.reportedBy?.name}</td>
                    <td>{formatDate(report.createdAt)}</td>
                    <td><StatusBadge status={report.status} /></td>
                    <td className="actions">
                      {report.status === 'Open' && (
                        <>
                          <button className="btn btn-small" onClick={() => updateReport(report, 'Resolved')}>Resolve</button>
                          <button className="btn btn-small" onClick={() => updateReport(report, 'Dismissed')}>Dismiss</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </section>
    </>
  );
}

export default AdminDashboardPage;
