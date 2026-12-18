import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Shows the page only to logged-in users with one of the given roles.
function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) return <p className="muted">Loading...</p>;
  if (!user) return <Navigate to="/login" />;
  if (!roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}

export default ProtectedRoute;
