// src/pages/LandingPage.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../assets/zoshia-logo.png";

const PLANS = [
  {
    key: "basic",
    name: "Basic",
    price: 249,
    color: "#94a3b8",
    features: [
      "Hasta 150 miembros",
      "1 usuario staff",
      "Control de acceso QR",
      "Check-ins ilimitados",
      "Dashboard con métricas",
      "Gestión de membresías",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    price: 499,
    color: "#22c55e",
    popular: true,
    features: [
      "Hasta 500 miembros",
      "5 usuarios staff",
      "Todo lo de Basic",
      "Exportar reportes Excel",
      "Exportar asistencias Excel",
      "Ticket personalizado",
    ],
  },
  {
    key: "premium",
    name: "Premium",
    price: 699,
    color: "#3b82f6",
    features: [
      "Miembros ilimitados",
      "Staff ilimitado",
      "Todo lo de Pro",
      "Foto de miembros",
      "Soporte prioritario",
      "Acceso anticipado a features",
    ],
  },
];

const FEATURES = [
  {
    icon: "📱",
    title: "Control de acceso con QR",
    desc: "Escanea el código QR de cada miembro con cualquier cámara o lector físico. Sin papeles, sin errores.",
  },
  {
    icon: "📊",
    title: "Dashboard con métricas reales",
    desc: "Ve tus ingresos, asistencia, miembros nuevos y membresías por vencer en tiempo real.",
  },
  {
    icon: "💳",
    title: "Gestión de cobros y tickets",
    desc: "Registra pagos en efectivo, transferencia o tarjeta. Genera tickets para impresora térmica.",
  },
  {
    icon: "📈",
    title: "Reportes exportables",
    desc: "Exporta ventas y asistencias a Excel con un click. Compatible con cualquier contabilidad.",
  },
  {
    icon: "⚠️",
    title: "Alertas de vencimiento",
    desc: "Nunca pierdas un cobro. Ve exactamente qué miembros vencen esta semana.",
  },
  {
    icon: "🔒",
    title: "Multi-usuario con roles",
    desc: "El dueño ve todo. El staff solo registra entradas. Control total de permisos.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [billingPeriod, setBillingPeriod] = useState("monthly");

  return (
    <div style={{
      background: "#020617",
      color: "#e5e7eb",
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      minHeight: "100vh",
    }}>

      {/* ===== NAVBAR ===== */}
      <nav style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        borderBottom: "1px solid rgba(148,163,184,0.12)",
        background: "rgba(2,6,23,0.85)",
        backdropFilter: "blur(12px)",
        padding: "0 24px",
      }}>
        <div style={{
          maxWidth: 1100,
          margin: "0 auto",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src={logo} alt="Zoshia Tech" style={{ width: 36, height: 36, objectFit: "contain" }} />
            <span style={{ fontWeight: 900, fontSize: 18 }}>Zoshia Tech</span>
          </div>

          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button
              onClick={() => navigate("/login")}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.15)",
                background: "transparent",
                color: "#e5e7eb",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Iniciar sesión
            </button>
            <button
              onClick={() => navigate("/register")}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "none",
                background: "linear-gradient(180deg, #22c55e, #16a34a)",
                color: "#022c22",
                cursor: "pointer",
                fontWeight: 800,
                fontSize: 14,
              }}
            >
              Prueba gratis
            </button>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section style={{
        padding: "100px 24px 80px",
        textAlign: "center",
        background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(34,197,94,0.15), transparent)",
      }}>
        <div style={{ maxWidth: 780, margin: "0 auto" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px",
            borderRadius: 999,
            background: "rgba(34,197,94,0.12)",
            border: "1px solid rgba(34,197,94,0.25)",
            color: "#86efac",
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 24,
          }}>
            ✨ Sistema de control de acceso para negocios
          </div>

          <h1 style={{
            fontSize: "clamp(36px, 6vw, 64px)",
            fontWeight: 900,
            lineHeight: 1.1,
            margin: "0 0 20px",
            background: "linear-gradient(180deg, #ffffff 0%, #94a3b8 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}>
            Más miembros,<br />menos papeleo
          </h1>

          <p style={{
            fontSize: 18,
            color: "#94a3b8",
            lineHeight: 1.6,
            margin: "0 0 36px",
            maxWidth: 600,
            marginLeft: "auto",
            marginRight: "auto",
          }}>
            Controla el acceso de tus miembros con código QR, gestiona membresías,
            cobra y genera reportes — todo desde un solo lugar.
          </p>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={() => navigate("/register")}
              style={{
                padding: "14px 28px",
                borderRadius: 999,
                border: "none",
                background: "linear-gradient(180deg, #22c55e, #16a34a)",
                color: "#022c22",
                cursor: "pointer",
                fontWeight: 900,
                fontSize: 16,
                boxShadow: "0 14px 30px rgba(34,197,94,0.25)",
              }}
            >
              Empieza gratis — 30 días sin tarjeta
            </button>

            <button
              onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              style={{
                padding: "14px 28px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.15)",
                background: "rgba(255,255,255,0.06)",
                color: "#e5e7eb",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              Ver funciones ↓
            </button>
          </div>

          {/* Social proof */}
          <p style={{ marginTop: 24, fontSize: 13, color: "#6b7280" }}>
            ✅ Sin tarjeta de crédito · ✅ Configura en minutos · ✅ Cancela cuando quieras
          </p>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section id="features" style={{
        padding: "80px 24px",
        background: "rgba(15,23,42,0.5)",
        borderTop: "1px solid rgba(148,163,184,0.08)",
        borderBottom: "1px solid rgba(148,163,184,0.08)",
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <h2 style={{ fontSize: 36, fontWeight: 900, margin: "0 0 12px" }}>
              Todo lo que necesita tu negocio
            </h2>
            <p style={{ fontSize: 16, color: "#94a3b8", margin: 0 }}>
              Diseñado para gyms, estudios, academias y cualquier negocio con control de acceso.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 20,
          }}>
            {FEATURES.map((f) => (
              <div
                key={f.title}
                style={{
                  padding: 24,
                  borderRadius: 16,
                  border: "1px solid rgba(148,163,184,0.12)",
                  background: "rgba(2,6,23,0.6)",
                  transition: "border-color 0.2s",
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = "rgba(34,197,94,0.3)"}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = "rgba(148,163,184,0.12)"}
              >
                <div style={{ fontSize: 32, marginBottom: 12 }}>{f.icon}</div>
                <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 14, color: "#94a3b8", lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRICING ===== */}
      <section id="pricing" style={{ padding: "80px 24px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h2 style={{ fontSize: 36, fontWeight: 900, margin: "0 0 12px" }}>
              Precios simples y transparentes
            </h2>
            <p style={{ fontSize: 16, color: "#94a3b8", margin: 0 }}>
              Sin sorpresas. Cancela cuando quieras.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 20,
            alignItems: "start",
          }}>
            {PLANS.map((plan) => (
              <div
                key={plan.key}
                style={{
                  padding: 28,
                  borderRadius: 20,
                  border: plan.popular
                    ? "2px solid rgba(34,197,94,0.5)"
                    : "1px solid rgba(148,163,184,0.15)",
                  background: plan.popular
                    ? "rgba(34,197,94,0.06)"
                    : "rgba(15,23,42,0.6)",
                  position: "relative",
                }}
              >
                {plan.popular && (
                  <div style={{
                    position: "absolute",
                    top: -14,
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "#22c55e",
                    color: "#022c22",
                    padding: "4px 14px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 900,
                  }}>
                    MÁS POPULAR
                  </div>
                )}

                <div style={{ color: plan.color, fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                  {plan.name}
                </div>

                <div style={{ marginBottom: 20 }}>
                  <span style={{ fontSize: 40, fontWeight: 900 }}>${plan.price}</span>
                  <span style={{ fontSize: 14, color: "#94a3b8" }}> MXN/mes</span>
                </div>

                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {plan.features.map((f) => (
                    <li key={f} style={{ display: "flex", gap: 10, fontSize: 14, color: "#e5e7eb" }}>
                      <span style={{ color: "#22c55e", flexShrink: 0 }}>✓</span>
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => navigate("/register")}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: 12,
                    border: plan.popular ? "none" : "1px solid rgba(255,255,255,0.15)",
                    background: plan.popular
                      ? "linear-gradient(180deg, #22c55e, #16a34a)"
                      : "rgba(255,255,255,0.06)",
                    color: plan.popular ? "#022c22" : "#e5e7eb",
                    cursor: "pointer",
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                >
                  Empezar con {plan.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section style={{
        padding: "80px 24px",
        textAlign: "center",
        background: "radial-gradient(ellipse 60% 50% at 50% 100%, rgba(34,197,94,0.12), transparent)",
        borderTop: "1px solid rgba(148,163,184,0.08)",
      }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <h2 style={{ fontSize: 36, fontWeight: 900, margin: "0 0 16px" }}>
            ¿Listo para digitalizar tu negocio?
          </h2>
          <p style={{ fontSize: 16, color: "#94a3b8", margin: "0 0 32px" }}>
            Únete a los negocios que ya controlan su acceso con Zoshia Tech.
            30 días gratis, sin tarjeta de crédito.
          </p>
          <button
            onClick={() => navigate("/register")}
            style={{
              padding: "16px 36px",
              borderRadius: 999,
              border: "none",
              background: "linear-gradient(180deg, #22c55e, #16a34a)",
              color: "#022c22",
              cursor: "pointer",
              fontWeight: 900,
              fontSize: 18,
              boxShadow: "0 14px 30px rgba(34,197,94,0.25)",
            }}
          >
            Empieza gratis ahora →
          </button>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer style={{
        padding: "32px 24px",
        borderTop: "1px solid rgba(148,163,184,0.08)",
        textAlign: "center",
        color: "#6b7280",
        fontSize: 13,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 8 }}>
          <img src={logo} alt="Zoshia Tech" style={{ width: 24, height: 24, objectFit: "contain" }} />
          <span style={{ fontWeight: 700, color: "#e5e7eb" }}>Zoshia Tech</span>
        </div>
        <p style={{ margin: 0 }}>© 2026 Zoshia Tech. Todos los derechos reservados.</p>
        <div style={{ marginTop: 8, display: "flex", gap: 16, justifyContent: "center" }}>
        <Link to="/terms" style={{ color: "#6b7280", fontSize: 12, textDecoration: "none" }}>
          Términos de servicio
        </Link>
        <Link to="/privacy" style={{ color: "#6b7280", fontSize: 12, textDecoration: "none" }}>
          Política de privacidad
        </Link>
      </div>
      </footer>

    </div>
  );
}