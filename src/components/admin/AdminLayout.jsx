// src/components/admin/AdminLayout.jsx
import React from "react";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";

const adminMenu = [
  { path: "/admin/dashboard", label: "📊 Dashboard" },
  { path: "/admin/gyms", label: "🏋 Gimnasios" },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-menu-shell">
          <div className="sidebar-panel">
            {/* Brand */}
            <div className="sidebar-brand">
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "rgba(239,68,68,0.15)",
                  border: "1px solid rgba(239,68,68,0.35)",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 18,
                }}
              >
                🔐
              </div>
              <div>
                <div className="brand-title">Admin</div>
                <div className="brand-subtitle" style={{ color: "#f87171" }}>
                  Zoshia Tech
                </div>
              </div>
            </div>

            {/* Nav */}
            <nav className="sidebar-nav">
              {adminMenu.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={"nav-link" + (isActive ? " nav-link-active" : "")}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="nav-link nav-link-logout"
            >
              Cerrar sesión admin
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h1 className="page-title">Panel de Administración</h1>
            <p className="page-subtitle" style={{ color: "#f87171" }}>
              Zoshia Tech — Solo administradores
            </p>
          </div>

          <div
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              background: "rgba(239,68,68,0.12)",
              border: "1px solid rgba(239,68,68,0.25)",
              color: "#f87171",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            🔐 Admin
          </div>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}