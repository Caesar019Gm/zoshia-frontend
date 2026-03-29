// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/zoshia-logo.png";
import GoogleAuthButton from "../components/GoogleAuthButton";
import apiClient from "../api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ─── Login normal ───────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      if (loggedUser.role === "staff") navigate("/scan-checkin");
      else navigate("/dashboard");
    } catch (err) {
      const status = err?.response?.status;
      const code = err?.response?.data?.error;

      if (status === 403 && code === "gym_inactive") {
        setError("Tu gimnasio está inactivo. Contacta a soporte para reactivarlo.");
      } else if (status === 401 || code === "invalid_credentials") {
        setError("Email o contraseña incorrectos.");
      } else if (status === 500) {
        setError("Error del servidor. Intenta de nuevo en unos momentos.");
      }
       else if (code === "staff_inactive") {
        setError("Tu cuenta ha sido desactivada. Contacta al administrador del gym.");
      }
       else {
        setError("No se pudo iniciar sesión. Verifica tu conexión.");
      }
      
    } finally {
      setLoading(false);
    }
  }

  // ─── Login con Google ────────────────────────────────────────────
  const handleGoogleLogin = async (tokenResponse) => {
    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.post("/auth/google/login", {
        accessToken: tokenResponse.access_token,
      });

      const { token, refreshToken, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(user));

      if (user.role === "staff") navigate("/scan-checkin");
      else navigate("/dashboard");
    } catch (err) {
      const code = err?.response?.data?.error;
      if (code === "user_not_found") {
        setError("No encontramos una cuenta con este email. ¿Quieres registrarte?");
      } else if (code === "gym_inactive") {
        setError("Tu gimnasio está inactivo. Contacta a soporte.");
      } else {
        setError("No se pudo iniciar sesión con Google. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: 18,
      background: "radial-gradient(900px 500px at 20% 20%, rgba(34,197,94,0.14), transparent 60%), radial-gradient(800px 520px at 80% 40%, rgba(59,130,246,0.12), transparent 55%), #020617",
      color: "white",
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: "min(420px, 94vw)",
          padding: 26,
          borderRadius: 18,
          background: "rgba(2, 6, 23, 0.70)",
          border: "1px solid rgba(148,163,184,0.22)",
          boxShadow: "0 22px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)",
          backdropFilter: "blur(10px)",
        }}
      >
        {/* Logo */}
        <div style={{ display: "grid", placeItems: "center", marginBottom: 14 }}>
          <img src={logo} alt="Zoshia Tech" style={{ width: 84, height: 84, objectFit: "contain", filter: "drop-shadow(0 10px 22px rgba(0,0,0,0.6))", marginBottom: 10 }} />
          <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 0.2 }}>Zoshia Tech</div>
          <div style={{ color: "#94a3b8", fontSize: 13, marginTop: 6 }}>Inicia sesión para entrar al panel.</div>
        </div>

        {/* Botón Google */}
        <GoogleAuthButton
          label="Iniciar sesión con Google"
          disabled={loading}
          onSuccess={handleGoogleLogin}
          onError={() => setError("No se pudo conectar con Google.")}
        />

        {/* Separador */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.1)" }} />
          <span style={{ fontSize: 12, color: "#6b7280" }}>o con email</span>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.1)" }} />
        </div>

        {/* Email */}
        <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@ejemplo.com"
          autoComplete="email"
          style={{
            width: "100%", padding: "10px 12px", borderRadius: 12,
            border: "1px solid rgba(148,163,184,0.25)",
            background: "rgba(15, 23, 42, 0.55)", color: "white",
            outline: "none", marginBottom: 12,
          }}
        />

        {/* Password */}
        <label style={{ display: "block", fontSize: 13, marginBottom: 6, color: "#e5e7eb" }}>Password</label>
        <div style={{ position: "relative", marginBottom: 14 }}>
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            autoComplete="current-password"
            style={{
              width: "100%", padding: "10px 44px 10px 12px", borderRadius: 12,
              border: "1px solid rgba(148,163,184,0.25)",
              background: "rgba(15, 23, 42, 0.55)", color: "white", outline: "none",
            }}
          />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowPassword((v) => !v)}
            style={{
              position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
              background: "transparent", border: "none",
              color: showPassword ? "#22c55e" : "#94a3b8", cursor: "pointer", padding: 4,
              display: "grid", placeItems: "center",
            }}
          >
            {showPassword ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <path d="M10.58 10.58A3 3 0 0012 15a3 3 0 002.42-4.42" stroke="currentColor" strokeWidth="2"/>
                <path d="M9.88 4.24A10.94 10.94 0 0121 12c-1.45 2.78-4.2 6-9 6a9.77 9.77 0 01-3.54-.64" stroke="currentColor" strokeWidth="2"/>
                <path d="M6.61 6.61C4.86 7.83 3.55 9.62 3 12c1.45 2.78 4.2 6 9 6" stroke="currentColor" strokeWidth="2"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M1 12C3.5 7.5 7.5 4 12 4s8.5 3.5 11 8c-2.5 4.5-6.5 8-11 8s-8.5-3.5-11-8z" stroke="currentColor" strokeWidth="2"/>
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
              </svg>
            )}
          </button>
        </div>

      
          <div style={{ textAlign: "right", marginBottom: 12 }}>
            <Link
              to="/forgot-password"
              style={{ fontSize: 12, color: "#22c55e", textDecoration: "none" }}
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

        {/* Error */}
        {error && (
          <div style={{
            background: "rgba(248,113,113,0.14)", color: "#fecaca",
            padding: "10px 12px", borderRadius: 12, fontSize: 13, marginBottom: 12,
            border: "1px solid rgba(248,113,113,0.22)",
          }}>
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%", padding: "11px 12px", borderRadius: 999,
            border: "1px solid rgba(34,197,94,0.35)",
            background: loading ? "rgba(148,163,184,0.25)" : "linear-gradient(180deg, rgba(34,197,94,1) 0%, rgba(16,185,129,1) 100%)",
            color: "#071018", fontWeight: 900,
            cursor: loading ? "default" : "pointer",
            boxShadow: loading ? "none" : "0 14px 30px rgba(34,197,94,0.18)",
          }}
        >
          {loading ? "Entrando…" : "Entrar"}
        </button>

        <div style={{ marginTop: 12, textAlign: "center", color: "rgba(148,163,184,0.9)", fontSize: 12 }}>
          ¿No tienes cuenta?{" "}
          <Link to="/register" style={{ color: "#22c55e", fontWeight: 700, textDecoration: "none" }}>
            Regístrate gratis
          </Link>
        </div>
      </form>
    </div>
  );
}