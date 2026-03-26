// src/pages/StaffUsersPage.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import apiClient from "../api/client";
import toast from "react-hot-toast";
import CloudinaryUpload from "../components/CloudinaryUpload";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export default function StaffUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadingPhotoFor, setUploadingPhotoFor] = useState(null);

  const [form, setForm] = useState({
    fullName: "", email: "", password: "", role: "staff",
  });

  const lastFetchIdRef = useRef(0);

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
      setError("No se pudieron cargar los usuarios.");
    } finally {
      if (fetchId === lastFetchIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    return () => { lastFetchIdRef.current += 1; };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setError("");
  };

  const validateForm = () => {
    const fe = {};
    if (!form.fullName.trim()) fe.fullName = "Escribe el nombre completo.";
    if (!form.email.trim()) fe.email = "Escribe un email.";
    else if (!isValidEmail(form.email)) fe.email = "Email inválido.";
    if (!form.password) fe.password = "Escribe una contraseña.";
    else if (form.password.length < 8) fe.password = "Mínimo 8 caracteres.";
    setFieldErrors(fe);
    return Object.keys(fe).length === 0;
  };

  const canSubmit = useMemo(() => (
    form.fullName.trim().length > 0 &&
    form.email.trim().length > 0 &&
    form.password.length > 0 &&
    !saving
  ), [form.fullName, form.email, form.password, saving]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !validateForm()) return;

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
      toast.success("¡Usuario creado!", { id: toastId });
      await fetchUsers();
    } catch (err) {
      const apiError = err.response?.data?.error;
      if (apiError === "email_already_exists") {
        setFieldErrors((p) => ({ ...p, email: "Ese email ya está registrado." }));
        toast.error("Ese email ya está registrado.", { id: toastId });
      } else if (apiError === "staff_limit_reached") {
        const msg = "Has alcanzado el máximo de usuarios de tu plan.";
        setError(msg);
        toast.error(msg, { id: toastId });
      } else {
        toast.error("No se pudo crear el usuario.", { id: toastId });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user) => {
    if (user.role === "owner") return;
    const action = user.is_active === false ? "activar" : "desactivar";
    if (!window.confirm(`¿${action} la cuenta de ${user.full_name || user.fullName}?`)) return;

    const toastId = toast.loading(`${action}ando cuenta...`);
    try {
      const res = await apiClient.patch(`/staff-users/${user.id}/toggle-active`);
      const isNowActive = res.data.staff.is_active;
      toast.success(isNowActive ? "Cuenta activada." : "Cuenta desactivada.", { id: toastId });
      await fetchUsers();
    } catch (err) {
      toast.error("No se pudo cambiar el estado.", { id: toastId });
    }
  };

  const handlePhotoUpload = async (userId, url) => {
    const toastId = toast.loading("Guardando foto...");
    try {
      await apiClient.patch(`/staff-users/${userId}/photo`, { photoUrl: url });
      toast.success("¡Foto actualizada!", { id: toastId });
      setUploadingPhotoFor(null);
      await fetchUsers();
    } catch (err) {
      toast.error("No se pudo guardar la foto.", { id: toastId });
    }
  };

  const inputDarkStyle = {
    background: "rgba(17, 24, 39, 0.55)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "rgba(255,255,255,0.92)",
    borderRadius: 12, padding: "10px 12px", outline: "none",
  };

  const helpStyle = { marginTop: 6, fontSize: 12, color: "#9ca3af" };
  const errTextStyle = { marginTop: 6, fontSize: 12, color: "#fecaca" };

  return (
    <div>
      <h1 className="page-title">Usuarios del staff</h1>
      <p className="page-subtitle">Gestiona quién puede usar el sistema en tu negocio.</p>

      {error && <p style={{ marginTop: 8, color: "#fecaca" }}>{error}</p>}

      {/* FORMULARIO NUEVO USUARIO */}
      <div className="card" style={{ marginTop: 16 }}>
        <h2 className="section-title">Nuevo usuario</h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label>Nombre completo</label>
            <input type="text" name="fullName" value={form.fullName}
              onChange={handleChange} placeholder="Nombre completo"
              style={inputDarkStyle} autoComplete="name" />
            {fieldErrors.fullName
              ? <div style={errTextStyle}>{fieldErrors.fullName}</div>
              : <div style={helpStyle}>Ej: Juan Pérez</div>}
          </div>

          <div className="form-field">
            <label>Email</label>
            <input type="email" name="email" value={form.email}
              onChange={handleChange} placeholder="email@ejemplo.com"
              style={inputDarkStyle} autoComplete="email" />
            {fieldErrors.email
              ? <div style={errTextStyle}>{fieldErrors.email}</div>
              : <div style={helpStyle}>Se usará para iniciar sesión.</div>}
          </div>

          <div className="form-field">
            <label>Contraseña</label>
            <div style={{ position: "relative" }}>
              <input type={showPassword ? "text" : "password"}
                name="password" value={form.password}
                onChange={handleChange} placeholder="Contraseña"
                style={{ ...inputDarkStyle, width: "100%", paddingRight: 44 }}
                autoComplete="new-password" />
              <button type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword((v) => !v)}
                style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: showPassword ? "#22c55e" : "#94a3b8", cursor: "pointer", padding: 4 }}>
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
            {fieldErrors.password
              ? <div style={errTextStyle}>{fieldErrors.password}</div>
              : <div style={helpStyle}>Mínimo 8 caracteres.</div>}
          </div>

          <div className="form-actions">
            <button type="submit" disabled={!canSubmit} className="primary-btn"
              style={{ opacity: !canSubmit ? 0.75 : 1, cursor: !canSubmit ? "not-allowed" : "pointer" }}>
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
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
            {users.map((u, idx) => {
              const fullName = u.full_name || u.fullName || "—";
              const createdRaw = u.created_at || u.createdAt;
              const createdStr = createdRaw
                ? new Date(createdRaw).toLocaleDateString("es-MX") : "—";
              const role = u.role || "staff";
              const isActive = u.is_active !== false;
              const isOwner = role === "owner";
              const showPhotoUploader = uploadingPhotoFor === u.id;

              return (
                <div key={u.id} style={{
                  padding: "14px 16px", borderRadius: 14,
                  border: `1px solid ${isActive ? "rgba(148,163,184,0.15)" : "rgba(239,68,68,0.2)"}`,
                  background: isActive ? "rgba(255,255,255,0.03)" : "rgba(239,68,68,0.04)",
                  opacity: isActive ? 1 : 0.7,
                  display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
                }}>
                  {/* Foto */}
                  <div style={{ flexShrink: 0 }}>
                    {u.photo_url ? (
                      <img src={u.photo_url} alt={fullName}
                        style={{ width: 48, height: 48, borderRadius: 999, objectFit: "cover", border: "2px solid rgba(255,255,255,0.1)" }} />
                    ) : (
                      <div style={{
                        width: 48, height: 48, borderRadius: 999,
                        background: role === "owner" ? "rgba(34,197,94,0.2)" : "rgba(59,130,246,0.2)",
                        display: "grid", placeItems: "center",
                        fontSize: 18, fontWeight: 900, color: role === "owner" ? "#86efac" : "#93c5fd",
                        border: "2px solid rgba(255,255,255,0.08)",
                      }}>
                        {fullName[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, color: "#f3f4f6", fontSize: 15 }}>{fullName}</span>
                      <span style={{
                        padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                        background: role === "owner" ? "rgba(34,197,94,0.15)" : "rgba(59,130,246,0.15)",
                        color: role === "owner" ? "#86efac" : "#93c5fd",
                        border: role === "owner" ? "1px solid rgba(34,197,94,0.25)" : "1px solid rgba(59,130,246,0.25)",
                      }}>{role}</span>
                      {!isActive && (
                        <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "rgba(239,68,68,0.15)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)" }}>
                          Inactivo
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 2, fontFamily: "monospace" }}>{u.email}</div>
                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Creado: {createdStr}</div>
                  </div>

                  {/* Acciones */}
                  {!isOwner && (
                    <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
                      {/* Foto */}
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{ fontSize: 12, padding: "6px 10px" }}
                        onClick={() => setUploadingPhotoFor(showPhotoUploader ? null : u.id)}
                      >
                        {showPhotoUploader ? "Cancelar" : "📷 Foto"}
                      </button>

                      {/* Activar/Desactivar */}
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{
                          fontSize: 12, padding: "6px 10px",
                          color: isActive ? "#fca5a5" : "#86efac",
                          borderColor: isActive ? "rgba(239,68,68,0.25)" : "rgba(34,197,94,0.25)",
                        }}
                        onClick={() => handleToggleActive(u)}
                      >
                        {isActive ? "🔒 Desactivar" : "✅ Activar"}
                      </button>
                    </div>
                  )}

                  {/* Uploader de foto */}
                  {showPhotoUploader && (
                    <div style={{ width: "100%", marginTop: 8 }}>
                      <CloudinaryUpload
                        currentPhotoUrl={u.photo_url}
                        onUpload={(url) => handlePhotoUpload(u.id, url)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}