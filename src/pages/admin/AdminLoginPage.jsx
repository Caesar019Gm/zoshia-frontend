// src/pages/admin/AdminLoginPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import adminClient from "../../api/adminClient";

export default function AdminLoginPage() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Guardamos el token y verificamos que funcione
      localStorage.setItem("adminToken", token.trim());
      
      // Hacemos una llamada de prueba para verificar que el token es válido
      await adminClient.get("/admin/gyms");
      
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      localStorage.removeItem("adminToken");
      const status = err?.response?.status;
      
      if (status === 401) {
        setError("Token inválido. Verifica tu ADMIN_TOKEN.");
      } else if (status === 403) {
        setError("IP no autorizada o token incorrecto.");
      } else {
        setError("No se pudo conectar al servidor.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "radial-gradient(900px 500px at 20% 20%, rgba(239,68,68,0.10), transparent 60%), #020617",
        color: "white",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "min(400px, 94vw)",
          padding: 28,
          borderRadius: 18,
          background: "rgba(2, 6, 23, 0.85)",
          border: "1px solid rgba(239,68,68,0.25)",
          boxShadow: "0 22px 60px rgba(0,0,0,0.55)",
          backdropFilter: "blur(10px)",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔐</div>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 0.2 }}>
            Panel Admin
          </div>
          <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 6 }}>
            Acceso restringido — solo administradores
          </div>
        </div>

        {/* Token input */}
        <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>
          Admin Token
        </label>
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Pega tu ADMIN_TOKEN aquí"
          autoComplete="off"
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid rgba(239,68,68,0.25)",
            background: "rgba(15, 23, 42, 0.55)",
            color: "white",
            outline: "none",
            marginBottom: 16,
            fontSize: 14,
          }}
        />

        {/* Error */}
        {error && (
          <div
            style={{
              background: "rgba(239,68,68,0.12)",
              color: "#fecaca",
              padding: "10px 12px",
              borderRadius: 12,
              fontSize: 13,
              marginBottom: 16,
              border: "1px solid rgba(239,68,68,0.25)",
            }}
          >
            {error}
          </div>
        )}

        {/* Botón */}
        <button
          type="submit"
          disabled={loading || !token.trim()}
          style={{
            width: "100%",
            padding: "11px 12px",
            borderRadius: 999,
            border: "1px solid rgba(239,68,68,0.35)",
            background: loading || !token.trim()
              ? "rgba(148,163,184,0.25)"
              : "linear-gradient(180deg, rgba(239,68,68,0.9), rgba(220,38,38,0.9))",
            color: "white",
            fontWeight: 900,
            cursor: loading || !token.trim() ? "not-allowed" : "pointer",
            fontSize: 15,
          }}
        >
          {loading ? "Verificando…" : "Entrar al panel"}
        </button>
      </form>
    </div>
  );
}