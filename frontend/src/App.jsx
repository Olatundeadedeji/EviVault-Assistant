import { useState, useEffect, useRef } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";
import { getMe } from "./api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Documents from "./pages/Documents";
import Chat from "./pages/Chat";
import Evaluations from "./pages/Evaluations";
import Analytics from "./pages/Analytics";
import UserManager from "./pages/UserManager";
import "./App.css";

/**
 * Extract up to two uppercase initials from a full name.
 *
 * @param {string} name - The user's display name.
 * @returns {string} One or two uppercase initials (e.g. "OA").
 */
function getInitials(name) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Dropdown menu displaying the user's profile with navigation and sign-out.
 *
 * @param {Object} props
 * @param {Object} props.user - The authenticated user object.
 * @param {Function} props.onLogout - Callback invoked when the user signs out.
 */
function ProfileDropdown({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const displayName = user.name || "Olatunde Adedeji";

  return (
    <div className="profile-dropdown" ref={ref}>
      <button className="profile-trigger" onClick={() => setOpen(!open)}>
        <span className="profile-avatar">{getInitials(displayName)}</span>
        <span className="profile-name">{displayName}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`profile-chevron ${open ? "open" : ""}`}>
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="profile-menu">
          <div className="profile-menu-header">
            <span className="profile-menu-avatar">{getInitials(displayName)}</span>
            <div>
              <div className="profile-menu-name">{displayName}</div>
              <div className="profile-menu-email">{user.email || "olatunde@ola.ai"}</div>
            </div>
          </div>
          <div className="profile-menu-divider" />
          <Link to="/documents" className="profile-menu-item" onClick={() => setOpen(false)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 2h5.5L13 5.5V13a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.2"/><path d="M9 2v4h4" stroke="currentColor" strokeWidth="1.2"/></svg>
            Documents
          </Link>
          <Link to="/chat" className="profile-menu-item" onClick={() => setOpen(false)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 3h12v8H4l-2 2V3z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>
            Ask Questions
          </Link>
          <div className="profile-menu-divider" />
          <button className="profile-menu-item logout" onClick={() => { setOpen(false); onLogout(); }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 14H3a1 1 0 01-1-1V3a1 1 0 011-1h3M11 11l3-3-3-3M5 8h9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Application sidebar with navigation links and branding.
 *
 * @param {Object} props
 * @param {Object} props.user - The authenticated user object.
 * @param {Function} props.onLogout - Callback invoked when the user signs out.
 */
function Sidebar({ user, onLogout }) {
  const displayName = user?.name || "Olatunde Adedeji";

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
          <rect width="36" height="36" rx="8" fill="#64ffda" />
          <path d="M10 18L16 12L22 18L16 24Z" fill="#1a1a2e" />
          <path d="M18 14L24 8L30 14L24 20Z" fill="#1a1a2e" opacity="0.5" />
        </svg>
        <span>EviVault</span>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Main</div>
        <NavLink to="/chat" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 3h14v9H5l-3 3V3z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><circle cx="6.5" cy="7.5" r="0.8" fill="currentColor"/><circle cx="9" cy="7.5" r="0.8" fill="currentColor"/><circle cx="11.5" cy="7.5" r="0.8" fill="currentColor"/></svg>
          Ask
        </NavLink>
        <NavLink to="/documents" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2h6.5L15 5.5V15a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 013 15V3.5A1.5 1.5 0 014.5 2z" stroke="currentColor" strokeWidth="1.4"/><path d="M11 2v4h4" stroke="currentColor" strokeWidth="1.4"/><line x1="6" y1="9" x2="12" y2="9" stroke="currentColor" strokeWidth="1.2"/><line x1="6" y1="12" x2="10" y2="12" stroke="currentColor" strokeWidth="1.2"/></svg>
          Documents
        </NavLink>
        <NavLink to="/evaluations" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 13l4-4 3 3 5-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.4"/></svg>
          Evaluations
        </NavLink>

        <div className="sidebar-section-label">Insights</div>
        <NavLink to="/analytics" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="10" width="3" height="6" rx="0.5" stroke="currentColor" strokeWidth="1.4"/><rect x="7.5" y="6" width="3" height="10" rx="0.5" stroke="currentColor" strokeWidth="1.4"/><rect x="13" y="2" width="3" height="14" rx="0.5" stroke="currentColor" strokeWidth="1.4"/></svg>
          Analytics
        </NavLink>
        <NavLink to="/users" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="6" r="3" stroke="currentColor" strokeWidth="1.4"/><path d="M3 16c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
          User Manager
        </NavLink>
      </nav>

    </aside>
  );
}

/**
 * Notification bell icon with a dropdown panel showing recent notifications.
 * Displays an unread count badge when there are new notifications.
 */
function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const notifications = [
    { id: 1, text: "Document 'ai_safety_guidelines.txt' indexed successfully", time: "2m ago", read: false },
    { id: 2, text: "Evaluation run completed: 94% accuracy", time: "1h ago", read: false },
    { id: 3, text: "New user Chen Wei registered", time: "3h ago", read: true },
  ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="notif-dropdown" ref={ref}>
      <button className="notif-trigger" onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M10 2a5 5 0 00-5 5v3l-1.5 2.5h13L15 10V7a5 5 0 00-5-5z" stroke="#555" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8 16a2 2 0 004 0" stroke="#555" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
      </button>
      {open && (
        <div className="notif-menu">
          <div className="notif-menu-header">
            <span>Notifications</span>
            <span className="notif-count">{unreadCount} new</span>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className={`notif-item${n.read ? "" : " unread"}`}>
              <div className="notif-text">{n.text}</div>
              <div className="notif-time">{n.time}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Topbar({ user, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title" />
      </div>
      <div className="topbar-right">
        <NotificationBell />
        <ProfileDropdown user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}

/**
 * Route guard that redirects unauthenticated users to the login page.
 *
 * @param {Object} props
 * @param {Object|null} props.user - The authenticated user, or null.
 * @param {React.ReactNode} props.children - The protected content to render.
 */
function ProtectedRoute({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/**
 * Main layout component that renders the sidebar, topbar, and routed content
 * for authenticated users, or the login/register pages for guests.
 *
 * @param {Object} props
 * @param {Object|null} props.user - The authenticated user, or null.
 * @param {Function} props.onAuth - Callback for successful authentication.
 * @param {Function} props.onLogout - Callback for signing out.
 */
function AppLayout({ user, onAuth, onLogout }) {
  const location = useLocation();
  const isFullPage = location.pathname === "/login" || location.pathname === "/register";

  if (isFullPage && !user) {
    return (
      <Routes>
        <Route path="/login" element={<Login onAuth={onAuth} />} />
        <Route path="/register" element={<Register onAuth={onAuth} />} />
      </Routes>
    );
  }

  if (user) {
    return (
      <div className="app-shell">
        <Sidebar user={user} onLogout={onLogout} />
        <div className="app-main">
          <Topbar user={user} onLogout={onLogout} />
          <main className="main-content">
            <Routes>
              <Route path="/chat" element={<Chat />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/evaluations" element={<Evaluations />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/users" element={<UserManager />} />
              <Route path="/login" element={<Navigate to="/chat" replace />} />
              <Route path="/register" element={<Navigate to="/chat" replace />} />
              <Route path="/" element={<Navigate to="/chat" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

/**
 * Root application component.
 *
 * Restores the user session from localStorage on mount, manages global
 * auth state, and renders the BrowserRouter with AppLayout.
 */
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      getMe()
        .then((u) => setUser(u))
        .catch(() => localStorage.removeItem("token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  /**
   * Store the JWT token and set the authenticated user.
   *
   * @param {Object} data - Auth response with access_token and user.
   */
  function handleAuth(data) {
    localStorage.setItem("token", data.access_token);
    setUser(data.user);
  }

  /** Clear the stored token and reset the user state to log out. */
  function handleLogout() {
    localStorage.removeItem("token");
    setUser(null);
  }

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <BrowserRouter>
      <AppLayout user={user} onAuth={handleAuth} onLogout={handleLogout} />
    </BrowserRouter>
  );
}
