import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();

  const initials = (user?.name || '?')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span className="logo-mark" aria-hidden="true">
            IT
          </span>
          <span>
            InternTrack
            <span className="brand-tagline">Job application tracker</span>
          </span>
        </div>
        <div className="navbar-user">
          <span className="user-chip">
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="user-name">{user?.name}</span>
          </span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
