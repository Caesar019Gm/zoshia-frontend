  // src/components/Layout.jsx
  import React, { useCallback, useEffect, useRef, useState } from "react";
  import { useAuth } from "../context/AuthContext";
  import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";
  import { postCheckin } from "../services/checkinService";
  import zoshiaLogo from "../assets/zoshia-logo.png";
  import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
  import WhatsAppButton from "./WhatsAppButton";

  const ownerMenu = [
  { path: "/dashboard", label: "Dashboard", icon: "📊" },
  { path: "/members", label: "Miembros", icon: "👥" },
  { path: "/plans", label: "Planes", icon: "📋" },
  { path: "/checkins", label: "Check-ins", icon: "✅" },
  { path: "/scan-checkin", label: "Escanear QR", icon: "📷" },
  { path: "/reports", label: "Reportes", icon: "📈" },
  { path: "/staff", label: "Staff", icon: "👤" },
  { path: "/my-gym", label: "Mi Negocio", icon: "⚙️" },
];

  const staffMenu = [
    { path: "/members", label: "Miembros", icon: "👥" },
    { path: "/scan-checkin", label: "Escanear QR", icon: "📷" },
    { path: "/checkins", label: "Check-ins", icon: "✅" },
    { path: "/my-qr", label: "Mi QR", icon: "🔲" },
  ];

  function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const role = user?.role;
    const roleLabel = role === "staff" ? "Staff" : "Owner";
    const initials = user?.fullName?.[0]?.toUpperCase() ?? "C";
    const menuItems = role === "owner" ? ownerMenu : staffMenu;
    const isScanPage = location.pathname === "/scan-checkin" || location.pathname.startsWith("/scan-checkin/");

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [scanStatus, setScanStatus] = useState(null);
    const hideTimerRef = useRef(null);
    const lastTokenRef = useRef("");
    const lastTsRef = useRef(0);

    // Cerrar drawer al cambiar de página
    useEffect(() => {
      setDrawerOpen(false);
    }, [location.pathname]);

    // Bloquear scroll cuando drawer está abierto
    useEffect(() => {
      if (drawerOpen) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
      return () => { document.body.style.overflow = ""; };
    }, [drawerOpen]);

    useEffect(() => {
      return () => {
        if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      };
    }, []);

    const setScanAuto = useCallback((payload, ms = 4500) => {
      setScanStatus(payload);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setScanStatus(null), ms);
    }, []);

    const onScannedToken = useCallback(async (token) => {
      const value = String(token || "").trim();
      if (!value) return;
      const now = Date.now();
      if (value === lastTokenRef.current && now - lastTsRef.current < 2000) return;
      lastTokenRef.current = value;
      lastTsRef.current = now;

      try {
        const data = await postCheckin(value);
        const daysLeftRaw = data?.daysLeft;
        const daysLeft = daysLeftRaw === null || daysLeftRaw === undefined ? null : Number(daysLeftRaw);
        const expiringSoon = daysLeft !== null && !Number.isNaN(daysLeft) && daysLeft >= 0 && daysLeft <= 3;
        setScanAuto({
          type: expiringSoon ? "warning" : "ok",
          title: expiringSoon ? "ACCESO PERMITIDO (POR VENCER)" : "ACCESO PERMITIDO",
          member: data.member || null,
          info: { membership: data.membership, endDate: data.membershipEndDate, daysLeft },
        }, expiringSoon ? 6500 : 4500);
        window.dispatchEvent(new CustomEvent("zoshia:checkin_created", { detail: data }));
      } catch (err) {
        const code = err?.response?.data?.error || err?.code;
        const errorMap = {
          already_checked_in_today: { title: "YA REGISTRADO HOY", message: "Este miembro ya registró entrada hoy." },
          no_active_membership: { title: "SIN MEMBRESÍA ACTIVA", message: "El miembro no tiene una membresía activa." },
          no_remaining_sessions: { title: "SIN SESIONES", message: "Esta membresía ya no tiene sesiones disponibles." },
          member_not_found_or_inactive: { title: "MIEMBRO NO VÁLIDO", message: "Miembro no encontrado o inactivo." },
        };
        const errData = errorMap[code] || { title: "ERROR", message: "No se pudo registrar el check-in." };
        setScanAuto({ type: code === "already_checked_in_today" ? "warning" : "error", ...errData }, 5500);
      }
    }, [setScanAuto]);

    useHardwareQrKeyboard({
      enabled: (role === "staff" || role === "owner") && !isScanPage,
      onToken: onScannedToken,
    });

    const handleLogout = () => {
      logout();
      navigate("/login");
    };

    // ─── Nav items (compartido entre sidebar desktop y drawer móvil)
    const NavItems = ({ onItemClick }) => (
      <>
        <nav style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onItemClick}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "10px 14px", borderRadius: 10,
                  textDecoration: "none", fontSize: 14, fontWeight: isActive ? 700 : 500,
                  background: isActive ? "rgba(34,197,94,0.14)" : "transparent",
                  color: isActive ? "#86efac" : "#9ca3af",
                  border: isActive ? "1px solid rgba(34,197,94,0.25)" : "1px solid transparent",
                  transition: "all 0.15s ease",
                }}
              >
                <span style={{ fontSize: 16, width: 20, textAlign: "center" }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => { onItemClick?.(); handleLogout(); }}
          style={{
            marginTop: 12, padding: "10px 14px", borderRadius: 10,
            border: "1px solid rgba(239,68,68,0.25)",
            background: "rgba(239,68,68,0.08)", color: "#fca5a5",
            fontSize: 14, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 10,
            transition: "all 0.15s ease",
          }}
        >
          <span>🚪</span> Cerrar sesión
        </button>
      </>
    );

    return (
      <div className="app-layout">

        {/* ─── DRAWER MÓVIL ─── */}
        {drawerOpen && (
          <div
            onClick={() => setDrawerOpen(false)}
            style={{
              position: "fixed", inset: 0, zIndex: 150,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
            }}
          />
        )}

        <div style={{
          position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 160,
          width: 280, background: "#0b1120",
          borderRight: "1px solid rgba(148,163,184,0.15)",
          display: "flex", flexDirection: "column",
          padding: "20px 16px",
          transform: drawerOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s ease",
          overflowY: "auto",
        }}>
          {/* Header del drawer */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src={zoshiaLogo} alt="Zoshia" style={{ width: 32, height: 32, objectFit: "contain" }} />
              <span style={{ fontSize: 16, fontWeight: 800, color: "#e5e7eb" }}>Zoshia Tech</span>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#9ca3af", cursor: "pointer", padding: "6px 10px", fontSize: 16 }}
            >
              ✕
            </button>
          </div>

          {/* User info */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(15,23,42,0.6)", border: "1px solid rgba(148,163,184,0.12)", marginBottom: 16 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#22c55e", display: "grid", placeItems: "center", fontWeight: 800, color: "#022c22", fontSize: 14, flexShrink: 0 }}>
              {initials}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e5e7eb" }}>{user?.fullName || "Usuario"}</div>
              <div style={{ fontSize: 11, color: "#22c55e" }}>{roleLabel}</div>
            </div>
          </div>

          <NavItems onItemClick={() => setDrawerOpen(false)} />
        </div>

        {/* ─── SIDEBAR DESKTOP (oculto en móvil) ─── */}
        <aside className="sidebar">
          <div className="sidebar-menu-shell">
            <div className="sidebar-panel">
              <div className="sidebar-brand">
                <div className="brand-logo">
                  <img src={zoshiaLogo} alt="Zoshia" className="brand-logo-img" loading="lazy" draggable="false" />
                </div>
                <div>
                  <div className="brand-title">Zoshia Tech</div>
                </div>
              </div>

              <nav className="sidebar-nav">
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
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

              <button type="button" onClick={handleLogout} className="nav-link nav-link-logout">
                Cerrar sesión
              </button>
            </div>
          </div>
        </aside>

        {/* ─── MAIN ─── */}
      <main className="main-area">
        <header className="topbar">
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "1fr auto 1fr", 
            alignItems: "center", 
            width: "100%", 
            gap: 12 
          }}>

            {/* Columna izquierda — hamburguesa */}
            <div style={{ display: "flex", justifyContent: "flex-start" }}>
              <button
                onClick={() => setDrawerOpen(true)}
                className="hamburger-btn"
                aria-label="Abrir menú"
                style={{
                  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 10, color: "#e5e7eb", cursor: "pointer",
                  padding: "8px 12px", fontSize: 18,
                  display: "none", alignItems: "center", justifyContent: "center",
                }}
              >
                ☰
              </button>
            </div>

            {/* Columna central — greeting */}
            <div style={{ textAlign: "center" }}>
              <p className="page-subtitle" style={{ margin: 0 }}>
                {role === "owner" ? (() => {
                  const hour = new Date().getHours();
                  const greeting = hour < 12 ? "Buenos días" : hour < 18 ? "Buenas tardes" : "Buenas noches";
                  return `${greeting}, ${user?.fullName?.split(" ")[0] || ""} 👋`;
                })() : "Panel de Recepción"}
              </p>
            </div>

            {/* Columna derecha — user chip */}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div className="user-chip">
                <div className="user-avatar">{initials}</div>
                <div className="user-info">
                  <div className="user-name">
                    {user?.fullName || "Usuario"}{" "}
                    <span className="user-role-tag">({roleLabel})</span>
                  </div>
                  <div className="user-gym">Zoshia - Tech</div>
                </div>
              </div>
            </div>
          </div>

          {scanStatus && (
            <div style={{
              marginTop: 10, padding: "10px 12px", borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.10)",
              background: scanStatus.type === "ok" ? "rgba(16,185,129,0.12)" : scanStatus.type === "warning" ? "rgba(245,158,11,0.14)" : "rgba(239,68,68,0.12)",
              color: scanStatus.type === "ok" ? "#bbf7d0" : scanStatus.type === "warning" ? "#fde68a" : "#fecaca",
              width: "100%",
            }}>
              <div style={{ fontWeight: 900 }}>{scanStatus.title}</div>
              {scanStatus.message && <div style={{ marginTop: 4 }}>{scanStatus.message}</div>}
              {scanStatus.info && (
                <div style={{ marginTop: 6, fontSize: 13, color: "rgba(255,255,255,0.85)" }}>
                  <b>Plan:</b> {scanStatus.info.membership || "—"}
                  {scanStatus.info.daysLeft !== null && scanStatus.info.daysLeft !== undefined && (
                    <> · <b>Faltan:</b> {scanStatus.info.daysLeft} día(s)</>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>

        <WhatsAppButton />
      </div>
    );
  }

  export default Layout;