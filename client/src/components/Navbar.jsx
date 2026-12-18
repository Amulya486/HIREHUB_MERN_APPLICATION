import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Dashboard link for each role
const DASHBOARD = { seeker: '/seeker', recruiter: '/recruiter', admin: '/admin' };

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">💼 HireHub</Link>
      <nav>
        <NavLink to="/" end>Jobs</NavLink>
        {user && <NavLink to={DASHBOARD[user.role]}>Dashboard</NavLink>}
        {user && user.role !== 'admin' && <NavLink to="/profile">Profile</NavLink>}
        {user ? (
          <>
            <span className="nav-user">{user.name} ({user.role})</span>
            <button className="btn btn-small" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <Link to="/register" className="btn btn-small btn-primary">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
