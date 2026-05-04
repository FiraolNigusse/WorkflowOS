/**
 * src/components/Navbar.jsx
 *
 * Top navigation bar. Shows different links depending on
 * authentication state and user role.
 */
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand */}
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">⚡</span>
          <span>WorkflowOS</span>
        </Link>

        {user && (
          <>
            {/* Navigation links */}
            <div className="navbar-links">
              <NavLink to="/dashboard"
                className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                Dashboard
              </NavLink>

              {(user.role === 'Requester' || user.role === 'Admin') && (
                <NavLink to="/requests/new"
                  className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                  New Request
                </NavLink>
              )}

              {user.role === 'Admin' && (
                <NavLink to="/admin/users"
                  className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
                  Users
                </NavLink>
              )}
            </div>

            {/* User section */}
            <div className="navbar-user">
              <span className="navbar-role-badge">{user.role}</span>
              <span className="navbar-name">{user.name}</span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </>
        )}
      </div>
    </nav>
  );
}
