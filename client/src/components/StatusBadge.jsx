// Coloured label for an application or job status, e.g. "Shortlisted"
function StatusBadge({ status }) {
  const className = status.toLowerCase().replace(' ', '-');
  return <span className={`status status-${className}`}>{status}</span>;
}

export default StatusBadge;
