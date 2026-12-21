import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getInitials } from "../utils/format";

function getPageHeaderTitle(pathname) {
  if (pathname.startsWith("/rfqs/new")) return "Create RFQ";
  if (pathname.includes("/bid")) return "Submit Quotation";
  if (pathname.startsWith("/auctions/")) return "Auction Details";
  if (pathname.startsWith("/auctions")) return "Auctions";
  return "Dashboard";
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">BL</div>
          <div className="brand-text">
            <span className="brand-name">BidLedger</span>
            <span className="brand-sub">British Auction RFQ</span>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ marginLeft: "auto" }}
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={closeSidebar}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/auctions"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            onClick={closeSidebar}
          >
            <Gavel size={17} />
            <span>Auctions</span>
          </NavLink>

          {user?.role === "buyer" && (
            <>
              <div className="sidebar-section-label" style={{ marginTop: 12 }}>
                Procurement
              </div>
              <NavLink
                to="/rfqs/new"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                onClick={closeSidebar}
              >
                <PlusCircle size={17} />
                <span>Create RFQ</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-summary">
            <div className="user-avatar">{getInitials(user?.full_name)}</div>
            <div className="user-meta">
              <div className="user-name">{user?.full_name}</div>
              <div className="user-role">
                {user?.role}
                {user?.company_name ? ` · ${user.company_name}` : ""}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-full"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-title">{getPageHeaderTitle(location.pathname)}</span>
          </div>

          <div className="topbar-right">
            <span className="role-pill">{user?.role}</span>
            {user?.role === "buyer" && location.pathname !== "/rfqs/new" && (
              <Link to="/rfqs/new" className="btn btn-primary btn-sm">
                <PlusCircle size={15} />
                <span>New RFQ</span>
              </Link>
            )}
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
