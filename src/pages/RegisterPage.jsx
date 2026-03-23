// src/pages/RegisterPage.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/client";
import logo from "../assets/zoshia-logo.png";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    gymName: "",
    ownerName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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

      const { token, user } = res.data;

      // Guardar sesión y loguear automáticamente
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      window.location.href = "/dashboard";

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error(err);
      const code = err?.response?.data?.error;
      const msg = err?.response?.data?.message;

      if (code === "email_already_exists") {
        setError("Ya existe una cuenta con ese email.");
      } else if (code === "weak_password") {
        setError(msg || "La contraseña es muy débil.");
      } else if (code === "invalid_gym_name") {
        setError("El nombre del negocio es muy corto.");
      } else {
        setError("No se pudo crear la cuenta. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(148,163,184,0.25)",
    background: "rgba(15,23,42,0.55)",
    color: "white",
    outline: "none",
    fontSize: 14,
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontSize: 13,
    marginBottom: 6,
    color: "#e5e7eb",
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      padding: 18,
      background: "radial-gradient(900px 500px at 20% 20%, rgba(34,197,94,0.14), transparent 60%), radial-gradient(800px 520px at 80% 40%, rgba(59,130,246,0.12), transparent 55%), #020617",
      color: "white",
      fontFamily: "system-ui, sans-serif",
    }}>
      <div style={{
        width: "min(480px, 94vw)",
        padding: 28,
        borderRadius: 18,
        background: "rgba(2,6,23,0.85)",
        border: "1px solid rgba(148,163,184,0.22)",
        boxShadow: "0 22px 60px rgba(0,0,0,0.55)",
        backdropFilter: "blur(10px)",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img src={logo} alt="Zoshia Tech" style={{ width: 64, height: 64, objectFit: "contain", marginBottom: 10 }} />
          <div style={{ fontSize: 20, fontWeight: 900 }}>Crea tu cuenta gratis</div>
          <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>
            30 días de prueba · Sin tarjeta de crédito
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Nombre del negocio */}
          <label style={labelStyle}>Nombre de tu negocio</label>
          <input
            name="gymName"
            value={form.gymName}
            onChange={handleChange}
            placeholder="Ej. Red Gym"
            required
            style={{ ...inputStyle, marginBottom: 14 }}
          />

          {/* Tu nombre */}
          <label style={labelStyle}>Tu nombre completo</label>
          <input
            name="ownerName"
            value={form.ownerName}
            onChange={handleChange}
            placeholder="Ej. Juan Pérez"
            required
            style={{ ...inputStyle, marginBottom: 14 }}
          />

          {/* Email */}
          <label style={labelStyle}>Email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="juan@minegocio.com"
            required
            style={{ ...inputStyle, marginBottom: 14 }}
          />

          {/* Password */}
          <label style={labelStyle}>Contraseña</label>
          <div style={{ position: "relative", marginBottom: 14 }}>
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={handleChange}
              placeholder="Mínimo 8 caracteres"
              required
              style={{ ...inputStyle, paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                background: "transparent",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: 4,
              }}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>

          {/* Confirmar password */}
          <label style={labelStyle}>Confirmar contraseña</label>
          <input
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Repite tu contraseña"
            required
            style={{ ...inputStyle, marginBottom: 16 }}
          />

          {/* Error */}
          {error && (
            <div style={{
              background: "rgba(239,68,68,0.12)",
              color: "#fecaca",
              padding: "10px 12px",
              borderRadius: 12,
              fontSize: 13,
              marginBottom: 16,
              border: "1px solid rgba(239,68,68,0.25)",
            }}>
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: 999,
              border: "none",
              background: loading
                ? "rgba(148,163,184,0.25)"
                : "linear-gradient(180deg, #22c55e, #16a34a)",
              color: loading ? "#e5e7eb" : "#022c22",
              fontWeight: 900,
              fontSize: 15,
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: loading ? "none" : "0 10px 24px rgba(34,197,94,0.2)",
            }}
          >
            {loading ? "Creando cuenta..." : "Crear cuenta gratis →"}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: "center", fontSize: 13, color: "#94a3b8" }}>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" style={{ color: "#22c55e", fontWeight: 700, textDecoration: "none" }}>
            Inicia sesión
          </Link>
        </div>

        <div style={{ marginTop: 12, textAlign: "center", fontSize: 11, color: "#6b7280" }}>
          Al registrarte aceptas nuestros términos de servicio.
        </div>
      </div>
    </div>
  );
}