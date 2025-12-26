// src/components/Layout.jsx
import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import zoshiaLogo from '../assets/zoshia-logo.png';

const ownerMenu = [
  { path: "/dashboard", label: "Dashboard" },
  { path: "/members", label: "Miembros" },
  { path: "/plans", label: "Planes" },
  { path: "/checkins", label: "Check-ins" },
  { path: "/scan-checkin", label: "Escanear QR" },
  { path: "/reports", label: "Reportes" },
  { path: "/staff", label: "Staff" },
  { path: "/my-gym", label: "Mi Negocio" },
];

const staffMenu = [
  { path: "/members", label: "Miembros" },
  { path: "/scan-checkin", label: "Escanear QR" },
];

function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const role = user?.role;
  const roleLabel = role === "staff" ? "Staff" : "Owner";
  const initials = user?.fullName?.[0]?.toUpperCase() ?? "C";

  const menuItems = role === "owner" ? ownerMenu : staffMenu;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        {/* Panel lateral completo (brand + menú + logout) */}
        <div className="sidebar-menu-shell">
        <div className="sidebar-panel">
          <div className="sidebar-brand">
            <div className="brand-logo">
  <img
    src={zoshiaLogo}
    alt="Zoshia"
    className="brand-logo-img"
    loading="lazy"
    draggable="false"
  />
</div>

            <div>
              <div className="brand-title">Zoshia Tech</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {menuItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                location.pathname.startsWith(item.path + "/");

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

          {/* Botón de logout al final del panel */}
          <button
            type="button"
            onClick={handleLogout}
            className="nav-link nav-link-logout"
          >
            Cerrar sesión
          </button>
        </div>
        </div>
      </aside>


      <main className="main-area">
        <header className="topbar">
          <div>
            <h1 className="page-title">
              {role === "owner" ? "" : "Panel de Recepción"}
            </h1>
            <p className="page-subtitle">
              {role === "owner"
                ? ""
                : "Escanea miembros y atiende el acceso"}
            </p>
          </div>

          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">
                {user?.fullName || "Usuario"}{" "}
                <span className="user-role-tag">({roleLabel})</span>
              </div>
              <div className="user-gym"> Zoshia - Tech </div>
            </div>
          </div>
        </header>

        <section className="page-content">{children}</section>
      </main>
    </div>
  );
}

export default Layout;
