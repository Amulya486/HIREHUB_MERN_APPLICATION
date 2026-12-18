import { useEffect, useState } from 'react';
import http, { getErrorMessage } from '../api/http';
import JobCard from '../components/JobCard';
import Alert from '../components/Alert';

const emptyFilters = { keyword: '', location: '', jobType: '', minSalary: '', experience: '' };

function JobsPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [applied, setApplied] = useState(emptyFilters); // filters used for the last search
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadJobs() {
      setLoading(true);
      try {
        // Send only the filters that have a value. Salary is typed in LPA, the API expects rupees.
        const params = { page, limit: 8 };
        Object.entries(applied).forEach(([key, value]) => {
          if (value !== '') params[key] = key === 'minSalary' ? Number(value) * 100000 : value;
        });
        const res = await http.get('/jobs', { params });
        setResult(res.data);
        setError('');
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }
    loadJobs();
  }, [applied, page]);

  function handleChange(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setApplied(filters);
  }

  function handleClear() {
    setFilters(emptyFilters);
    setPage(1);
    setApplied(emptyFilters);
  }

  return (
    <>
      <section className="hero">
        <h1>Find your next job</h1>
        <p>Search jobs by skill, location, salary and experience.</p>
      </section>

      <form className="card search-form" onSubmit={handleSearch}>
        <input name="keyword" value={filters.keyword} onChange={handleChange} placeholder="Skill or job title" />
        <input name="location" value={filters.location} onChange={handleChange} placeholder="Location" />
        <select name="jobType" value={filters.jobType} onChange={handleChange}>
          <option value="">Any job type</option>
          <option>Full-time</option>
          <option>Part-time</option>
          <option>Internship</option>
          <option>Contract</option>
        </select>
        <input name="minSalary" type="number" min="0" value={filters.minSalary} onChange={handleChange} placeholder="Min salary (LPA)" />
        <input name="experience" type="number" min="0" max="50" value={filters.experience} onChange={handleChange} placeholder="My experience (yrs)" />
        <button type="submit" className="btn btn-primary">Search</button>
        <button type="button" className="btn" onClick={handleClear}>Clear</button>
      </form>

      <Alert message={error} />

      {loading ? (
        <p className="muted center">Loading jobs...</p>
      ) : result.data.length === 0 ? (
        <p className="muted center">No jobs found. Try different filters.</p>
      ) : (
        <>
          <p className="muted">{result.total} job(s) found</p>
          <div className="job-grid">
            {result.data.map((job) => <JobCard key={job._id} job={job} />)}
          </div>
        </>
      )}

      {result.totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-small" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {result.totalPages}</span>
          <button className="btn btn-small" disabled={page === result.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}

export default JobsPage;
