import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const NAV_LINKS = {
  ADMIN: [
    { to: '/admin',                   label: 'Dashboard',  icon: '▦' },
    { to: '/admin/upload-inventory',  label: 'Upload',     icon: '⬆' },
    { to: '/admin/manage-inventory',  label: 'Inventory',  icon: '📋' },
    { to: '/admin/assign-roles',      label: 'Roles',      icon: '👥' },
    { to: '/admin/transfer-requests', label: 'Transfers',  icon: '⇄' },
    { to: '/admin/certificates',      label: 'Certificates',icon: '📜' },
  ],
  COORDINATOR: [
    { to: '/coordinator',              label: 'Dashboard', icon: '▦' },
    { to: '/coordinator/create-cycle', label: 'New Cycle', icon: '＋' },
  ],
  VERIFIER: [
    { to: '/verifier', label: 'Dashboard', icon: '▦' },
  ],
  CUSTODIAN: [
    { to: '/custodian', label: 'Dashboard', icon: '▦' },
  ],
  HOD: [
    { to: '/hod', label: 'Dashboard', icon: '▦' },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = NAV_LINKS[user.role] || [];
  const roleName = user.role
    ? user.role.charAt(0) + user.role.slice(1).toLowerCase()
    : '';

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      {/* Overlay – only rendered when sidebar is open on mobile */}
      {open && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar${open ? ' open' : ''}`}>
        {/* ── Brand ── */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">
            <div className="sidebar-brand-icon">✓</div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">AssetVerify</span>
              <span className="sidebar-brand-sub">Management System</span>
            </div>
          </div>

          {/* User pill */}
          <div className="sidebar-user-pill">
            <span className="sidebar-user-dot" />
            <span style={{
              fontSize: 13, fontWeight: 600,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              color: 'var(--text-primary)',
            }}>
              {user.fullName || user.username}
            </span>
            <span className={`sidebar-user-role role-${user.role?.toLowerCase()}`}>
              {roleName}
            </span>
          </div>
        </div>

        {/* ── Nav links ── */}
        <p className="sidebar-section-label">Main Menu</p>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* ── Logout ── */}
        <div className="sidebar-footer">
          <button className="sidebar-logout" onClick={handleLogout}>
            <span style={{ fontSize: 15 }}>⎋</span> Logout
          </button>
        </div>
      </aside>
    </>
  );
}
