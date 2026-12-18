import { Link } from 'react-router-dom';
import { formatDate, formatSalary } from '../utils/format';

function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job._id}`} className="card job-card">
      <div className="job-card-top">
        <div>
          <h3>{job.title}</h3>
          <p className="muted">{job.company?.name}</p>
        </div>
        <span className="tag">{job.jobType}</span>
      </div>
      <div className="job-meta">
        <span>📍 {job.location}</span>
        <span>💰 {formatSalary(job.salaryMin, job.salaryMax)}</span>
        <span>🎓 {job.experience === 0 ? 'Freshers welcome' : `${job.experience}+ years`}</span>
      </div>
      <div className="skills">
        {job.skills.map((skill) => <span key={skill} className="chip">{skill}</span>)}
      </div>
      <p className="muted small">Posted {formatDate(job.createdAt)}</p>
    </Link>
  );
}

export default JobCard;
