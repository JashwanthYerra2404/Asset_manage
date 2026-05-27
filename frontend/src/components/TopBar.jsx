import { useTheme } from '../contexts/ThemeContext';

export default function TopBar({ onMenuToggle }) {
  const { dark, toggle } = useTheme();

  return (
    <div className="top-bar">
      <div className="top-bar-left">
        {/* Hamburger – visible only on mobile via CSS */}
        <button
          className="top-bar-menu-btn"
          onClick={onMenuToggle}
          aria-label="Open menu"
        >
          ☰
        </button>
        {/* Brand shown on mobile next to hamburger */}
        <span className="top-bar-brand">AssetVerify</span>
      </div>

      <div className="top-bar-right">
        <button className="theme-toggle" onClick={toggle} aria-label="Toggle theme">
          {dark ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>
    </div>
  );
}
