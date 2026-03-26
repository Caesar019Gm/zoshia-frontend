// src/pages/ResetPasswordPage.jsx
import React, { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import apiClient from "../api/client";
import logo from "../assets/zoshia-logo.png";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    try {
      setLoading(true);
      await apiClient.post("/auth/reset-password", { token, newPassword });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      const msg = err?.response?.data?.message;
      setError(msg || "El enlace no es válido o ya expiró. Solicita uno nuevo.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#020617", color: "white" }}>
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "#fecaca" }}>Enlace inválido.</p>
          <Link to="/forgot-password" style={{ color: "#22c55e" }}>Solicitar nuevo enlace</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh", display: "grid", placeItems: "center", padding: 18,
      background: "radial-gradient(900px 500px at 20% 20%, rgba(34,197,94,0.14), transparent 60%), #020617",
      color: "white", fontFamily: "system-ui, sans-serif",
    }}>
      <div style={{
        width: "min(420px, 94vw)", padding: 28, borderRadius: 18,
        background: "rgba(2,6,23,0.85)", border: "1px solid rgba(148,163,184,0.22)",
        boxShadow: "0 22px 60px rgba(0,0,0,0.55)", backdropFilter: "blur(10px)",
      }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img src={logo} alt="Zoshia Tech" style={{ width: 64, height: 64, objectFit: "contain", marginBottom: 10 }} />
          <div style={{ fontSize: 20, fontWeight: 900 }}>Nueva contraseña</div>
        </div>

        {success ? (
          <div style={{
            background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
            borderRadius: 12, padding: 20, textAlign: "center",
          }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
            <div style={{ fontWeight: 700, color: "#86efac", marginBottom: 8 }}>
              ¡Contraseña actualizada!
            </div>
            <p style={{ fontSize: 13, color: "#9ca3af", margin: 0 }}>
              Redirigiendo al login en 3 segundos...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>
              Nueva contraseña
            </label>
            <div style={{ position: "relative", marginBottom: 14 }}>
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
                autoFocus
                style={{
                  width: "100%", padding: "10px 44px 10px 12px", borderRadius: 12,
                  border: "1px solid rgba(148,163,184,0.25)",
                  background: "rgba(15,23,42,0.55)", color: "white", outline: "none", fontSize: 14,
                }}
              />
              <button type="button" onClick={() => setShowPassword(v => !v)}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", padding: 4 }}>
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>

            <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>
              Confirmar contraseña
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite la contraseña"
              required
              style={{
                width: "100%", padding: "10px 12px", borderRadius: 12,
                border: "1px solid rgba(148,163,184,0.25)",
                background: "rgba(15,23,42,0.55)", color: "white",
                outline: "none", marginBottom: 16, fontSize: 14,
              }}
            />

            {error && (
              <div style={{
                background: "rgba(239,68,68,0.12)", color: "#fecaca",
                padding: "10px 12px", borderRadius: 12, fontSize: 13,
                marginBottom: 16, border: "1px solid rgba(239,68,68,0.25)",
              }}>{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%", padding: "12px", borderRadius: 999, border: "none",
                background: loading ? "rgba(148,163,184,0.25)" : "linear-gradient(180deg, #22c55e, #16a34a)",
                color: loading ? "#e5e7eb" : "#022c22", fontWeight: 900, fontSize: 15,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Guardando..." : "Guardar nueva contraseña →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}