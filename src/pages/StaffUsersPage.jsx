// src/pages/StaffUsersPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import apiClient from "../api/client";
import toast from 'react-hot-toast';

function isValidEmail(email) {
  // simple y suficiente para frontend
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export default function StaffUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);


  // error general (API)
  const [error, setError] = useState("");

  // errores por campo (UX pro)
  const [fieldErrors, setFieldErrors] = useState({});

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "staff", // fijo
  });

  const lastFetchIdRef = useRef(0);

  // =========================
  // Cargar usuarios al entrar
  // =========================
  const fetchUsers = async () => {
    const fetchId = ++lastFetchIdRef.current;
    try {
      setLoading(true);
      setError("");

      const res = await apiClient.get("/staff-users");

      if (fetchId !== lastFetchIdRef.current) return;
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (fetchId !== lastFetchIdRef.current) return;
      console.error("Error fetching staff users:", err);
      setError("No se pudieron cargar los usuarios.");
      setUsers([]);
    } finally {
      if (fetchId === lastFetchIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    return () => {
      lastFetchIdRef.current += 1; // invalida respuestas tardías
    };
  }, []);

  // =========================
  // Form handlers
  // =========================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setError("");
  };

  const validateForm = () => {
    const fe = {};
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const password = form.password;

    if (!fullName) fe.fullName = "Escribe el nombre completo.";
    if (!email) fe.email = "Escribe un email.";
    else if (!isValidEmail(email)) fe.email = "Email inválido.";
    if (!password) fe.password = "Escribe una contraseña.";
    else if (String(password).length < 8) fe.password = "Mínimo 8 caracteres.";

    setFieldErrors(fe);
    return Object.keys(fe).length === 0;
  };

  const canSubmit = useMemo(() => {
    return (
      form.fullName.trim().length > 0 &&
      form.email.trim().length > 0 &&
      form.password.length > 0 &&
      !saving
    );
  }, [form.fullName, form.email, form.password, saving]);

  const handleSubmit = async (e) => {
  e.preventDefault();
  if (saving) return;

  if (!validateForm()) return;

  const toastId = toast.loading("Creando usuario...");

  try {
    setSaving(true);
    setError("");

    await apiClient.post("/staff-users", {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: "staff",
    });

    setForm({ fullName: "", email: "", password: "", role: "staff" });
    setFieldErrors({});
    toast.success("¡Usuario creado correctamente!", { id: toastId });
    await fetchUsers();
  } catch (err) {
    console.error("Error creating staff user:", err.response?.data || err);
    const apiError = err.response?.data?.error;

    if (apiError === "email_already_exists") {
      setFieldErrors((p) => ({ ...p, email: "Ese email ya está registrado." }));
      toast.error("Ese email ya está registrado.", { id: toastId });
    } else if (apiError === "staff_limit_reached") {
      const msg = "Has alcanzado el máximo de usuarios de staff de tu plan.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } else {
      toast.error("No se pudo crear el usuario.", { id: toastId });
      setError("No se pudo crear el usuario.");
    }
  } finally {
    setSaving(false);
  }
};

  // estilos dark premium para inputs/select (evita “blanco feo”)
  const inputDarkStyle = {
    background: "rgba(17, 24, 39, 0.55)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "rgba(255,255,255,0.92)",
    borderRadius: 12,
    padding: "10px 12px",
    outline: "none",
  };

  const helpStyle = {
    marginTop: 6,
    fontSize: 12,
    color: "#9ca3af",
  };

  const errTextStyle = {
    marginTop: 6,
    fontSize: 12,
    color: "#fecaca",
  };

  return (
    <div>
      <h1 className="page-title">Usuarios del staff</h1>
      <p className="page-subtitle">Gestiona quién puede usar el sistema en tu dojo.</p>

      {error && <p style={{ marginTop: 8, color: "#fecaca" }}>{error}</p>}

      {/* FORMULARIO NUEVO USUARIO */}
      <div className="card" style={{ marginTop: 16 }}>
        <h2 className="section-title">Nuevo usuario</h2>

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label>Nombre completo</label>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Nombre completo"
              style={inputDarkStyle}
              autoComplete="name"
            />
            {fieldErrors.fullName ? (
              <div style={errTextStyle}>{fieldErrors.fullName}</div>
            ) : (
              <div style={helpStyle}>Ej: Juan Pérez</div>
            )}
          </div>

          <div className="form-field">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="email@ejemplo.com"
              style={inputDarkStyle}
              autoComplete="email"
            />
            {fieldErrors.email ? (
              <div style={errTextStyle}>{fieldErrors.email}</div>
            ) : (
              <div style={helpStyle}>Se usará para iniciar sesión.</div>
            )}
          </div>

         <div className="form-field">
  <label>Contraseña</label>

  <div style={{ position: "relative" }}>
    <input
      type={showPassword ? "text" : "password"}
      name="password"
      value={form.password}
      onChange={handleChange}
      placeholder="Contraseña"
      style={{
        ...inputDarkStyle,
        width: "100%",
        paddingRight: 44, // espacio para el icono
      }}
      autoComplete="new-password"
    />

    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setShowPassword((v) => !v)}
      style={{
        position: "absolute",
        right: 10,
        top: "50%",
        transform: "translateY(-50%)",
        background: "transparent",
        border: "none",
        color: showPassword ? "#22c55e" : "#94a3b8",
        cursor: "pointer",
        padding: 4,
        display: "grid",
        placeItems: "center",
      }}
      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
    >
      {showPassword ? (
        // Eye off
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M3 3L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M10.58 10.58A3 3 0 0012 15a3 3 0 002.42-4.42" stroke="currentColor" strokeWidth="2" />
          <path d="M9.88 4.24A10.94 10.94 0 0121 12c-1.45 2.78-4.2 6-9 6a9.77 9.77 0 01-3.54-.64" stroke="currentColor" strokeWidth="2" />
          <path d="M6.61 6.61C4.86 7.83 3.55 9.62 3 12c1.45 2.78-4.2 6 9 6" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : (
        // Eye
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M1 12C3.5 7.5 7.5 4 12 4s8.5 3.5 11 8c-2.5 4.5-6.5 8-11 8s-8.5-3.5-11-8z" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}
    </button>
  </div>

  {fieldErrors.password ? (
    <div style={errTextStyle}>{fieldErrors.password}</div>
  ) : (
    <div style={helpStyle}>Mínimo 8 caracteres.</div>
  )}
</div>


          {/* 🔒 Rol fijo */}
          <div className="form-field">
            <label>Rol</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              disabled
              style={{
                ...inputDarkStyle,
                cursor: "not-allowed",
                opacity: 0.9,
              }}
            >
              <option value="staff">Staff</option>
            </select>
            <small style={{ fontSize: 12, color: "#9ca3af" }}>
              Por seguridad, solo puede crearse personal de tipo{" "}
              <strong>staff</strong>.
            </small>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              disabled={!canSubmit}
              className="primary-btn"
              style={{
                opacity: !canSubmit ? 0.75 : 1,
                cursor: !canSubmit ? "not-allowed" : "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {saving ? "Creando..." : "Crear usuario"}
            </button>
          </div>
        </form>
      </div>

      {/* TABLA DE USUARIOS */}
      <div className="card" style={{ marginTop: 24 }}>
        <h2 className="section-title">Usuarios registrados</h2>

        {loading ? (
          <p>Cargando usuarios...</p>
        ) : users.length === 0 ? (
          <p>No hay usuarios registrados.</p>
        ) : (
          <div className="table-wrapper" style={{ marginTop: 10 }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "separate",
                borderSpacing: 0,
                minWidth: 720,
              }}
            >
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.06)" }}>
                  {["Nombre", "Email", "Rol", "Creado"].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        fontWeight: 700,
                        color: "#e5e7eb",
                        borderBottom: "1px solid rgba(255,255,255,0.10)",
                        position: "sticky",
                        top: 0,
                        zIndex: 1,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {users.map((u, idx) => {
                  const fullName = u.full_name || u.fullName || "—";
                  const createdRaw = u.created_at || u.createdAt;
                  const createdStr = createdRaw
                    ? new Date(createdRaw).toLocaleDateString("es-MX")
                    : "—";

                  const role = u.role || "staff";

                  return (
                    <tr
                      key={u.id}
                      style={{
                        background:
                          idx % 2 === 0
                            ? "rgba(255,255,255,0.02)"
                            : "rgba(255,255,255,0.04)",
                        transition: "background 160ms ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "rgba(255,255,255,0.07)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          idx % 2 === 0
                            ? "rgba(255,255,255,0.02)"
                            : "rgba(255,255,255,0.04)";
                      }}
                    >
                      <td
                        style={{
                          padding: "12px 14px",
                          borderBottom: "1px solid rgba(255,255,255,0.06)",
                          color: "#f3f4f6",
                          fontWeight: 600,
                        }}
                      >
                        {fullName}
                      </td>

                      <td
                        style={{
                          padding: "12px 14px",
                          borderBottom: "1px solid rgba(255,255,255,0.06)",
                          color: "#e5e7eb",
                          fontFamily:
                            "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                          fontSize: 13,
                        }}
                      >
                        {u.email || "—"}
                      </td>

                      <td
                        style={{
                          padding: "12px 14px",
                          borderBottom: "1px solid rgba(255,255,255,0.06)",
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "4px 10px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                            letterSpacing: 0.2,
                            background:
                              role === "owner"
                                ? "rgba(34,197,94,0.15)"
                                : "rgba(59,130,246,0.15)",
                            color: role === "owner" ? "#86efac" : "#93c5fd",
                            border:
                              role === "owner"
                                ? "1px solid rgba(34,197,94,0.25)"
                                : "1px solid rgba(59,130,246,0.25)",
                          }}
                        >
                          {role}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: "12px 14px",
                          borderBottom: "1px solid rgba(255,255,255,0.06)",
                          color: "#d1d5db",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {createdStr}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
