// src/pages/RegisterPage.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import apiClient from "../api/client";
import logo from "../assets/zoshia-logo.png";
import GoogleAuthButton from "../components/GoogleAuthButton";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    gymName: "", ownerName: "", email: "", password: "", confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
const [pendingGymName, setPendingGymName] = useState("");

  // ─── Google: paso 2 ─────────────────────────────────────────────
  const [googleStep, setGoogleStep] = useState(false);
  const [googleToken, setGoogleToken] = useState(null);
  const [googleEmail, setGoogleEmail] = useState("");
  const [gymNameGoogle, setGymNameGoogle] = useState("");

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 12,
    border: "1px solid rgba(148,163,184,0.25)",
    background: "rgba(15,23,42,0.55)", color: "white",
    outline: "none", fontSize: 14, boxSizing: "border-box",
  };

  const labelStyle = { display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" };

  // ─── Registro normal ─────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (form.password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.post("/auth/register-gym", {
        gymName: form.gymName.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      setPendingApproval(true);
setPendingGymName(form.gymName.trim());
    } catch (err) {
      const code = err?.response?.data?.error;
      const msg = err?.response?.data?.message;
      if (code === "email_already_exists") setError("Ya existe una cuenta con ese email.");
      else if (code === "weak_password") setError(msg || "La contraseña es muy débil.");
      else if (code === "invalid_gym_name") setError("El nombre del negocio es muy corto.");
      else setError("No se pudo crear la cuenta. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Google paso 1: recibe tokenResponse ─────────────────────────
  const handleGoogleSuccess = async (tokenResponse) => {
    try {
      // Obtenemos el email para mostrarlo en el paso 2
      const userInfo = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
      }).then((r) => r.json());

      setGoogleToken(tokenResponse.access_token);
      setGoogleEmail(userInfo.email || "");
      setGoogleStep(true);
    } catch {
      setError("No se pudo obtener la información de Google.");
    }
  };

  // ─── Google paso 2: crea el gym ──────────────────────────────────
  const handleGoogleRegister = async () => {
    if (!gymNameGoogle.trim() || gymNameGoogle.trim().length < 2) {
      setError("El nombre del negocio es muy corto.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await apiClient.post("/auth/google/register", {
        accessToken: googleToken,
        gymName: gymNameGoogle.trim(),
      });

      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      window.location.href = "/dashboard";
    } catch (err) {
      const code = err?.response?.data?.error;
      if (code === "email_already_exists") {
        setError("Ya existe una cuenta con este email. Inicia sesión.");
      } else {
        setError("No se pudo crear la cuenta con Google.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "grid", placeItems: "center", padding: 18,
      background: "radial-gradient(900px 500px at 20% 20%, rgba(34,197,94,0.14), transparent 60%), radial-gradient(800px 520px at 80% 40%, rgba(59,130,246,0.12), transparent 55%), #020617",
      color: "white", fontFamily: "system-ui, sans-serif",
    }}>
      <div style={{
        width: "min(480px, 94vw)", padding: 28, borderRadius: 18,
        background: "rgba(2,6,23,0.85)", border: "1px solid rgba(148,163,184,0.22)",
        boxShadow: "0 22px 60px rgba(0,0,0,0.55)", backdropFilter: "blur(10px)",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img src={logo} alt="Zoshia Tech" style={{ width: 64, height: 64, objectFit: "contain", marginBottom: 10 }} />
          <div style={{ fontSize: 20, fontWeight: 900 }}>Crea tu cuenta gratis</div>
          <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>30 días de prueba · Sin tarjeta de crédito</div>
        </div>

        

        {/* ─── PANTALLA DE ESPERA ─── */}
{pendingApproval ? (
  <div style={{ textAlign: "center" }}>
    <div style={{ fontSize: 56, marginBottom: 16 }}>⏳</div>
    <div style={{ fontSize: 20, fontWeight: 900, color: "#e5e7eb", marginBottom: 12 }}>
      ¡Cuenta creada!
    </div>
    <div style={{
      background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)",
      borderRadius: 12, padding: "16px 20px", marginBottom: 20,
    }}>
      <p style={{ margin: 0, fontSize: 14, color: "#fde68a", fontWeight: 700 }}>
        Tu cuenta está en revisión
      </p>
      <p style={{ margin: "8px 0 0", fontSize: 13, color: "#9ca3af" }}>
        Estamos revisando tu solicitud para <strong style={{ color: "#e5e7eb" }}>{pendingGymName}</strong>.
        Te contactaremos en menos de 24 horas.
      </p>
    </div>
    
      <a href={`https://wa.me/527111128053?text=${encodeURIComponent(`Hola, acabo de registrar mi gym "${pendingGymName}" en Zoshia Tech y quisiera activar mi prueba gratuita.`)}`}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "block", padding: "12px", borderRadius: 999,
        background: "#25d366", color: "white",
        fontWeight: 900, fontSize: 15, textDecoration: "none", marginBottom: 12,
      }}
    >
      📲 Activar por WhatsApp ahora
    </a>
    <Link to="/login" style={{ fontSize: 13, color: "#9ca3af", textDecoration: "none" }}>
      Ya tengo mi cuenta activa → Iniciar sesión
    </Link>
  </div>
) : googleStep ? (
          <div>
            <div style={{
              background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)",
              borderRadius: 12, padding: "12px 14px", marginBottom: 20,
              fontSize: 13, color: "#86efac",
            }}>
              ✅ Conectado como <strong>{googleEmail}</strong>
            </div>

            <label style={labelStyle}>Nombre de tu negocio</label>
            <input
              value={gymNameGoogle}
              onChange={(e) => { setGymNameGoogle(e.target.value); setError(""); }}
              placeholder="Ej. Red Gym"
              autoFocus
              style={{ ...inputStyle, marginBottom: 16 }}
            />

            {error && (
              <div style={{
                background: "rgba(239,68,68,0.12)", color: "#fecaca",
                padding: "10px 12px", borderRadius: 12, fontSize: 13,
                marginBottom: 16, border: "1px solid rgba(239,68,68,0.25)",
              }}>{error}</div>
            )}

            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={loading || !gymNameGoogle.trim()}
              style={{
                width: "100%", padding: "12px", borderRadius: 999, border: "none",
                background: loading ? "rgba(148,163,184,0.25)" : "linear-gradient(180deg, #22c55e, #16a34a)",
                color: loading ? "#e5e7eb" : "#022c22",
                fontWeight: 900, fontSize: 15,
                cursor: loading || !gymNameGoogle.trim() ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 10px 24px rgba(34,197,94,0.2)",
              }}
            >
              {loading ? "Creando cuenta..." : "Crear cuenta con Google →"}
            </button>

            <button
              type="button"
              onClick={() => { setGoogleStep(false); setGoogleToken(null); setError(""); }}
              style={{
                width: "100%", marginTop: 10, padding: "10px", borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.1)", background: "transparent",
                color: "#9ca3af", fontSize: 13, cursor: "pointer",
              }}
            >
              ← Usar email y contraseña
            </button>
          </div>

        ) : (
          /* ─── FORMULARIO NORMAL ─── */
          <>
            {/* Botón Google */}
            <GoogleAuthButton
              label="Registrarse con Google"
              disabled={loading}
              onSuccess={handleGoogleSuccess}
              onError={() => setError("No se pudo conectar con Google.")}
            />

            {/* Separador */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0" }}>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.1)" }} />
              <span style={{ fontSize: 12, color: "#6b7280" }}>o con email</span>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.1)" }} />
            </div>

            <form onSubmit={handleSubmit}>
              <label style={labelStyle}>Nombre de tu negocio</label>
              <input name="gymName" value={form.gymName} onChange={handleChange} placeholder="Ej. Red Gym" required style={{ ...inputStyle, marginBottom: 14 }} />

              <label style={labelStyle}>Tu nombre completo</label>
              <input name="ownerName" value={form.ownerName} onChange={handleChange} placeholder="Ej. Juan Pérez" required style={{ ...inputStyle, marginBottom: 14 }} />

              <label style={labelStyle}>Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="juan@minegocio.com" required style={{ ...inputStyle, marginBottom: 14 }} />

              <label style={labelStyle}>Contraseña</label>
              <div style={{ position: "relative", marginBottom: 14 }}>
                <input
                  name="password" type={showPassword ? "text" : "password"}
                  value={form.password} onChange={handleChange}
                  placeholder="Mínimo 8 caracteres" required
                  style={{ ...inputStyle, paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)}
                  style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: 4 }}>
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>

              <label style={labelStyle}>Confirmar contraseña</label>
              <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} placeholder="Repite tu contraseña" required style={{ ...inputStyle, marginBottom: 16 }} />

              {error && (
                <div style={{
                  background: "rgba(239,68,68,0.12)", color: "#fecaca",
                  padding: "10px 12px", borderRadius: 12, fontSize: 13,
                  marginBottom: 16, border: "1px solid rgba(239,68,68,0.25)",
                }}>{error}</div>
              )}

              <button type="submit" disabled={loading} style={{
                width: "100%", padding: "12px", borderRadius: 999, border: "none",
                background: loading ? "rgba(148,163,184,0.25)" : "linear-gradient(180deg, #22c55e, #16a34a)",
                color: loading ? "#e5e7eb" : "#022c22", fontWeight: 900, fontSize: 15,
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 10px 24px rgba(34,197,94,0.2)",
              }}>
                {loading ? "Creando cuenta..." : "Crear cuenta gratis →"}
              </button>
            </form>
          </>
        )}
        

        <div style={{ marginTop: 16, textAlign: "center", fontSize: 13, color: "#94a3b8" }}>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" style={{ color: "#22c55e", fontWeight: 700, textDecoration: "none" }}>
            Inicia sesión
          </Link>
        </div>
      </div>
    </div>
    
  );
}