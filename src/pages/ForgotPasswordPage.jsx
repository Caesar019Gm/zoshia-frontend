// src/pages/ForgotPasswordPage.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import logo from "../assets/zoshia-logo.png";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiClient.post("/auth/forgot-password", { email });
      setSent(true);
    } catch {
      setError("No se pudo enviar el email. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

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
          <div style={{ fontSize: 20, fontWeight: 900 }}>Recuperar contraseña</div>
          <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>
            Te enviaremos un enlace a tu email.
          </div>
        </div>

        {sent ? (
          <div style={{
            background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)",
            borderRadius: 12, padding: 20, textAlign: "center",
          }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>📧</div>
            <div style={{ fontWeight: 700, color: "#86efac", marginBottom: 8 }}>
              ¡Revisa tu email!
            </div>
            <p style={{ fontSize: 13, color: "#9ca3af", margin: "0 0 16px" }}>
              Si existe una cuenta con ese email, recibirás instrucciones para restablecer tu contraseña en unos minutos.
            </p>
            <Link to="/login" style={{
              display: "block", padding: "10px", borderRadius: 999,
              background: "rgba(255,255,255,0.06)", color: "#e5e7eb",
              textDecoration: "none", fontSize: 14, fontWeight: 600,
              border: "1px solid rgba(255,255,255,0.1)",
            }}>
              ← Volver al login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>
              Email de tu cuenta
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@minegocio.com"
              required
              autoFocus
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
              disabled={loading || !email.trim()}
              style={{
                width: "100%", padding: "12px", borderRadius: 999, border: "none",
                background: loading ? "rgba(148,163,184,0.25)" : "linear-gradient(180deg, #22c55e, #16a34a)",
                color: loading ? "#e5e7eb" : "#022c22", fontWeight: 900, fontSize: 15,
                cursor: loading || !email.trim() ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Enviando..." : "Enviar instrucciones →"}
            </button>

            <div style={{ marginTop: 16, textAlign: "center", fontSize: 13, color: "#94a3b8" }}>
              <Link to="/login" style={{ color: "#22c55e", textDecoration: "none", fontWeight: 600 }}>
                ← Volver al login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}