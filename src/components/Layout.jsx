// src/components/Layout.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";
import { postCheckin } from "../services/checkinService";
import zoshiaLogo from "../assets/zoshia-logo.png";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import WhatsAppButton from "./WhatsAppButton";


const ownerMenu = [
  { path: "/dashboard", label: "Dashboard" },
  { path: "/members", label: "Miembros" },
  { path: "/plans", label: "Planes" },
  { path: "/checkins", label: "Check-ins" },
  { path: "/scan-checkin", label: "Escanear QR" },
  { path: "/reports", label: "Reportes" },
  { path: "/staff", label: "Staff" },
  { path: "/staff-attendance", label: "Asistencia Staff" },
  { path: "/my-gym", label: "Mi Negocio" },
];

const staffMenu = [
  { path: "/members", label: "Miembros" },
  { path: "/scan-checkin", label: "Escanear QR" },
  { path: "/checkins", label: "Check-ins" },
  { path: "/my-qr", label: "Mi QR" },
];

function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const role = user?.role;
  const roleLabel = role === "staff" ? "Staff" : "Owner";
  const initials = user?.fullName?.[0]?.toUpperCase() ?? "C";
  const menuItems = role === "owner" ? ownerMenu : staffMenu;
  const isScanPage =
  location.pathname === "/scan-checkin" ||
  location.pathname.startsWith("/scan-checkin/");


  // ✅ TODO lo de hooks va AQUÍ dentro del componente
  const [scanStatus, setScanStatus] = useState(null);
  const hideTimerRef = useRef(null);

  const lastTokenRef = useRef("");
  const lastTsRef = useRef(0);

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

  const onScannedToken = useCallback(
    async (token) => {
      console.log("[SCAN TOKEN]", token);
      const value = String(token || "").trim();
      if (!value) return;

      // anti-repetición 2s
      const now = Date.now();
      if (value === lastTokenRef.current && now - lastTsRef.current < 2000) return;
      lastTokenRef.current = value;
      lastTsRef.current = now;

      try {
        const data = await postCheckin(value);

        const daysLeftRaw = data?.daysLeft;
        const daysLeft =
          daysLeftRaw === null || daysLeftRaw === undefined
            ? null
            : Number(daysLeftRaw);

        const expiringSoon =
          daysLeft !== null && !Number.isNaN(daysLeft) && daysLeft >= 0 && daysLeft <= 3;

        setScanAuto(
          {
            type: expiringSoon ? "warning" : "ok",
            title: expiringSoon
              ? "ACCESO PERMITIDO (POR VENCER)"
              : "ACCESO PERMITIDO",
            member: data.member || null,
            info: {
              membership: data.membership,
              endDate: data.membershipEndDate,
              daysLeft, // <- usa el número ya normalizado
            },
          },
          expiringSoon ? 6500 : 4500
        );

        // 🔁 Notificar a CheckinsPage para refresh
        window.dispatchEvent(
          new CustomEvent("zoshia:checkin_created", { detail: data })
        );
      } catch (err) {
        const code = err?.response?.data?.error || err?.code;

        if (code === "already_checked_in_today") {
          setScanAuto(
            {
              type: "warning",
              title: "YA REGISTRADO HOY",
              message: "Este miembro ya registró entrada hoy.",
            },
            4500
          );
        } else if (code === "no_active_membership") {
          setScanAuto(
            {
              type: "error",
              title: "SIN MEMBRESÍA ACTIVA",
              message: "El miembro no tiene una membresía activa.",
            },
            5500
          );
        } else if (code === "no_remaining_sessions") {
          setScanAuto(
            {
              type: "error",
              title: "SIN SESIONES",
              message: "Esta membresía ya no tiene sesiones disponibles.",
            },
            5500
          );
        } else if (code === "member_not_found_or_inactive") {
          setScanAuto(
            {
              type: "error",
              title: "MIEMBRO NO VÁLIDO",
              message: "Miembro no encontrado o inactivo.",
            },
            5500
          );
        } else {
          setScanAuto(
            {
              type: "error",
              title: "ERROR",
              message: "No se pudo registrar el check-in.",
            },
            5500
          );
        }
      }
    },
    [setScanAuto]
  );

  // ✅ Listener global del lector HID
 useHardwareQrKeyboard({
  enabled: (role === "staff" || role === "owner") && !isScanPage,
  onToken: onScannedToken,
});


  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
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
              ? (() => {
                  const hour = new Date().getHours();
                  const greeting =
                    hour < 12 ? "Buenos días" :
                    hour < 18 ? "Buenas tardes" :
                    "Buenas noches";
                  return `${greeting}, ${user?.fullName?.split(" ")[0] || ""}  👋`;
                })()
              : "Escanea miembros y atiende el acceso"}
          </p>

            {/* ✅ Banner global (verde/amarillo/rojo) */}
            {scanStatus && (
              <div
                style={{
                  marginTop: 10,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.10)",
                  background:
                    scanStatus.type === "ok"
                      ? "rgba(16, 185, 129, 0.12)"
                      : scanStatus.type === "warning"
                      ? "rgba(245, 158, 11, 0.14)"
                      : "rgba(239, 68, 68, 0.12)",
                  color:
                    scanStatus.type === "ok"
                      ? "#bbf7d0"
                      : scanStatus.type === "warning"
                      ? "#fde68a"
                      : "#fecaca",
                  maxWidth: 720,
                }}
              >
                <div style={{ fontWeight: 900, letterSpacing: 0.4 }}>
                  {scanStatus.title}
                </div>

                {scanStatus.message && (
                  <div style={{ marginTop: 4 }}>{scanStatus.message}</div>
                )}

                {scanStatus.info && (
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 13,
                      color: "rgba(255,255,255,0.85)",
                    }}
                  >
                    <b>Plan:</b> {scanStatus.info.membership || "—"}
                    {scanStatus.info.daysLeft !== null &&
                      scanStatus.info.daysLeft !== undefined && (
                        <>
                          {" · "}
                          <b>Faltan:</b> {scanStatus.info.daysLeft} día(s)
                        </>
                      )}
                  </div>
                )}
              </div>
            )}
          </div>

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
