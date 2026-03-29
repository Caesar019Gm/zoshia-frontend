// src/pages/StaffUsersPage.jsx
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import apiClient from "../api/client";
import toast from "react-hot-toast";
import CloudinaryUpload from "../components/CloudinaryUpload";
import { Scanner } from "@yudiel/react-qr-scanner";
import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function formatTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function formatMinutes(min) {
  if (min == null) return "—";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}min`;
  return `${h}h ${m}min`;
}

// ─── Pestaña de Asistencia ────────────────────────────────────────
function AsistenciaTab() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [useCamera, setUseCamera] = useState(false);

  const loadAttendance = useCallback(async (selectedDate = "") => {
    try {
      setLoading(true);
      const params = selectedDate ? { date: selectedDate } : {};
      const res = await apiClient.get("/staff/attendance", { params });
      setAttendance(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error("No se pudo cargar la asistencia.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAttendance(); }, [loadAttendance]);

  const handleScan = useCallback(async (token) => {
    if (!token || scanning) return;
    try {
      setScanning(true);
      const res = await apiClient.post("/staff/checkin", { qrToken: token });
      const data = res.data;
      const label = data.type === "entry" ? "ENTRADA" : "SALIDA";
      const staffName = data.staff?.fullName || "Empleado";
      if (data.duplicate) {
        toast(`Ya registrado — ${staffName}`, { icon: "ℹ️" });
      } else {
        toast.success(`${label} registrada — ${staffName}`);
      }
      setLastScan({ type: data.type, staffName, checkedAt: data.checkedAt, duplicate: data.duplicate });
      await loadAttendance(date);
    } catch (err) {
      const code = err?.response?.data?.error;
      if (code === "invalid_or_expired_qr") {
        toast.error("QR expirado — pide al empleado que refresque su código.");
      } else if (code === "staff_not_found") {
        toast.error("Empleado no encontrado en este gym.");
      } else if (code === "too_soon_for_exit") {
        const secs = err?.response?.data?.message?.match(/\d+/)?.[0] || "";
        toast.error(`⚡ Escaneo muy rápido — entrada hace ${secs}s. Espera 5 min para registrar salida.`, { duration: 5000 });
      } else {
        toast.error("No se pudo registrar.");
      }
    } finally {
      setScanning(false);
    }
  }, [scanning, date, loadAttendance]);

  useHardwareQrKeyboard({ enabled: !useCamera, onToken: handleScan });

  const handleCameraScan = useCallback((results) => {
    if (!results?.length) return;
    const value = results[0]?.rawValue;
    if (value) handleScan(value);
  }, [handleScan]);

  return (
    <div>
      {/* Scanner */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Registrar asistencia</h2>
          <button type="button" onClick={() => setUseCamera(v => !v)} className="secondary-btn" style={{ fontSize: 13, padding: "6px 12px" }}>
            {useCamera ? "🔌 Usar lector HID" : "📷 Usar cámara"}
          </button>
        </div>

        {lastScan && (
          <div style={{
            padding: "12px 14px", borderRadius: 12, marginBottom: 12,
            background: lastScan.duplicate ? "rgba(59,130,246,0.1)" : lastScan.type === "entry" ? "rgba(34,197,94,0.1)" : "rgba(245,158,11,0.1)",
            border: `1px solid ${lastScan.duplicate ? "rgba(59,130,246,0.3)" : lastScan.type === "entry" ? "rgba(34,197,94,0.3)" : "rgba(245,158,11,0.3)"}`,
          }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#e5e7eb" }}>
              {lastScan.duplicate ? "ℹ️ YA REGISTRADO" : lastScan.type === "entry" ? "✅ ENTRADA" : "🏁 SALIDA"}
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
              {lastScan.staffName} · {formatTime(lastScan.checkedAt)}
            </div>
          </div>
        )}

        {useCamera ? (
          <div style={{ maxWidth: 400, margin: "0 auto" }}>
            <Scanner onScan={handleCameraScan} scanDelay={800} paused={scanning}
              styles={{ container: { width: "100%" }, video: { borderRadius: 12, width: "100%" } }} />
          </div>
        ) : (
          <div style={{
            padding: "20px", borderRadius: 12,
            background: "rgba(255,255,255,0.03)",
            border: "1px dashed rgba(148,163,184,0.2)",
            textAlign: "center", color: "#9ca3af", fontSize: 14,
          }}>
            🔌 Lector HID activo — escanea el QR del empleado
          </div>
        )}
      </div>

      {/* Tabla de asistencia */}
      <div className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
          <h2 style={{ margin: 0 }}>
            Registro del día
            {attendance.length > 0 && (
              <span style={{ fontSize: 13, color: "#9ca3af", fontWeight: 400, marginLeft: 8 }}>
                {attendance.length} empleado{attendance.length !== 1 ? "s" : ""}
              </span>
            )}
          </h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="date" value={date}
              onChange={(e) => { setDate(e.target.value); loadAttendance(e.target.value); }}
              style={{ padding: "6px 10px", borderRadius: 10, border: "1px solid rgba(148,163,184,0.25)", background: "rgba(17,24,39,0.55)", color: "#e5e7eb", outline: "none" }} />
            <button type="button" className="secondary-btn" style={{ padding: "6px 12px", fontSize: 13 }}
              onClick={() => { setDate(""); loadAttendance(""); }}>
              Hoy
            </button>
          </div>
        </div>

        {loading && <p style={{ color: "#9ca3af", fontSize: 14 }}>Cargando...</p>}
        {!loading && attendance.length === 0 && (
          <p style={{ color: "#9ca3af", fontSize: 14 }}>No hay registros de asistencia para esta fecha.</p>
        )}
        {!loading && attendance.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Rol</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Tiempo trabajado</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((a) => {
                  const isPresent = a.entryTime && !a.exitTime;
                  const isComplete = a.entryTime && a.exitTime;
                  return (
                    <tr key={a.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {a.photoUrl ? (
                            <img src={a.photoUrl} alt={a.staffName} style={{ width: 32, height: 32, borderRadius: 999, objectFit: "cover", border: "1px solid rgba(255,255,255,0.1)" }} />
                          ) : (
                            <div style={{ width: 32, height: 32, borderRadius: 999, background: "rgba(59,130,246,0.2)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 900, color: "#93c5fd" }}>
                              {a.staffName?.[0]?.toUpperCase()}
                            </div>
                          )}
                          <span style={{ fontWeight: 600 }}>{a.staffName}</span>
                        </div>
                      </td>
                      <td style={{ color: "#9ca3af", fontSize: 13 }}>{a.role}</td>
                      <td style={{ color: "#86efac" }}>{formatTime(a.entryTime)}</td>
                      <td style={{ color: isPresent ? "#fde68a" : "#e5e7eb" }}>
                        {isPresent ? "En el gym" : formatTime(a.exitTime)}
                      </td>
                      <td style={{ fontVariantNumeric: "tabular-nums" }}>{formatMinutes(a.minutesWorked)}</td>
                      <td>
                        <span style={{
                          padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700,
                          background: isPresent ? "rgba(34,197,94,0.15)" : isComplete ? "rgba(59,130,246,0.15)" : "rgba(148,163,184,0.1)",
                          color: isPresent ? "#86efac" : isComplete ? "#93c5fd" : "#9ca3af",
                        }}>
                          {isPresent ? "🟢 En gym" : isComplete ? "✅ Completó" : "⚪ Sin entrada"}
                        </span>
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

// ─── Componente principal ─────────────────────────────────────────
export default function StaffUsersPage() {
  const [activeTab, setActiveTab] = useState("usuarios");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadingPhotoFor, setUploadingPhotoFor] = useState(null);

  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "staff" });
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
    setForm(prev => ({ ...prev, [name]: value }));
    setFieldErrors(prev => ({ ...prev, [name]: "" }));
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
    form.fullName.trim().length > 0 && form.email.trim().length > 0 && form.password.length > 0 && !saving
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
        setFieldErrors(p => ({ ...p, email: "Ese email ya está registrado." }));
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
    background: "rgba(17,24,39,0.55)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "rgba(255,255,255,0.92)",
    borderRadius: 12, padding: "10px 12px", outline: "none",
  };
  const helpStyle = { marginTop: 6, fontSize: 12, color: "#9ca3af" };
  const errTextStyle = { marginTop: 6, fontSize: 12, color: "#fecaca" };

  const tabs = [
    { id: "usuarios", label: "👤 Usuarios" },
    { id: "asistencia", label: "🕐 Asistencia" },
  ];

  return (
    <div>
      <h1 className="page-title">Staff</h1>
      <p className="page-subtitle">Gestiona tu equipo y su asistencia.</p>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginTop: 16, marginBottom: 20, background: "rgba(15,23,42,0.6)", padding: 4, borderRadius: 12, border: "1px solid rgba(148,163,184,0.12)" }}>
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1, padding: "8px 12px", borderRadius: 8, border: "none",
              background: activeTab === tab.id ? "rgba(34,197,94,0.15)" : "transparent",
              color: activeTab === tab.id ? "#86efac" : "#6b7280",
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: 14, cursor: "pointer",
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Pestaña Usuarios ── */}
      {activeTab === "usuarios" && (
        <>
          {error && <p style={{ marginTop: 8, color: "#fecaca" }}>{error}</p>}

          <div className="card" style={{ marginTop: 0 }}>
            <h2 className="section-title">Nuevo usuario</h2>
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-field">
                <label>Nombre completo</label>
                <input type="text" name="fullName" value={form.fullName} onChange={handleChange}
                  placeholder="Nombre completo" style={inputDarkStyle} autoComplete="name" />
                {fieldErrors.fullName ? <div style={errTextStyle}>{fieldErrors.fullName}</div> : <div style={helpStyle}>Ej: Juan Pérez</div>}
              </div>

              <div className="form-field">
                <label>Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange}
                  placeholder="email@ejemplo.com" style={inputDarkStyle} autoComplete="email" />
                {fieldErrors.email ? <div style={errTextStyle}>{fieldErrors.email}</div> : <div style={helpStyle}>Se usará para iniciar sesión.</div>}
              </div>

              <div className="form-field">
                <label>Contraseña</label>
                <div style={{ position: "relative" }}>
                  <input type={showPassword ? "text" : "password"} name="password" value={form.password}
                    onChange={handleChange} placeholder="Contraseña"
                    style={{ ...inputDarkStyle, width: "100%", paddingRight: 44 }} autoComplete="new-password" />
                  <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setShowPassword(v => !v)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: showPassword ? "#22c55e" : "#94a3b8", cursor: "pointer", padding: 4 }}>
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
                {fieldErrors.password ? <div style={errTextStyle}>{fieldErrors.password}</div> : <div style={helpStyle}>Mínimo 8 caracteres.</div>}
              </div>

              <div className="form-actions">
                <button type="submit" disabled={!canSubmit} className="primary-btn"
                  style={{ opacity: !canSubmit ? 0.75 : 1, cursor: !canSubmit ? "not-allowed" : "pointer" }}>
                  {saving ? "Creando..." : "Crear usuario"}
                </button>
              </div>
            </form>
          </div>

          <div className="card" style={{ marginTop: 24 }}>
            <h2 className="section-title">Usuarios registrados</h2>
            {loading ? <p>Cargando usuarios...</p> : users.length === 0 ? <p>No hay usuarios registrados.</p> : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
                {users.map((u) => {
                  const fullName = u.full_name || u.fullName || "—";
                  const createdRaw = u.created_at || u.createdAt;
                  const createdStr = createdRaw ? new Date(createdRaw).toLocaleDateString("es-MX") : "—";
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
                      <div style={{ flexShrink: 0 }}>
                        {u.photo_url ? (
                          <img src={u.photo_url} alt={fullName} style={{ width: 48, height: 48, borderRadius: 999, objectFit: "cover", border: "2px solid rgba(255,255,255,0.1)" }} />
                        ) : (
                          <div style={{ width: 48, height: 48, borderRadius: 999, background: role === "owner" ? "rgba(34,197,94,0.2)" : "rgba(59,130,246,0.2)", display: "grid", placeItems: "center", fontSize: 18, fontWeight: 900, color: role === "owner" ? "#86efac" : "#93c5fd", border: "2px solid rgba(255,255,255,0.08)" }}>
                            {fullName[0]?.toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, color: "#f3f4f6", fontSize: 15 }}>{fullName}</span>
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: role === "owner" ? "rgba(34,197,94,0.15)" : "rgba(59,130,246,0.15)", color: role === "owner" ? "#86efac" : "#93c5fd", border: role === "owner" ? "1px solid rgba(34,197,94,0.25)" : "1px solid rgba(59,130,246,0.25)" }}>{role}</span>
                          {!isActive && <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "rgba(239,68,68,0.15)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)" }}>Inactivo</span>}
                        </div>
                        <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 2, fontFamily: "monospace" }}>{u.email}</div>
                        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Creado: {createdStr}</div>
                      </div>

                      {!isOwner && (
                        <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
                          <button type="button" className="secondary-btn" style={{ fontSize: 12, padding: "6px 10px" }}
                            onClick={() => setUploadingPhotoFor(showPhotoUploader ? null : u.id)}>
                            {showPhotoUploader ? "Cancelar" : "📷 Foto"}
                          </button>
                          <button type="button" className="secondary-btn"
                            style={{ fontSize: 12, padding: "6px 10px", color: isActive ? "#fca5a5" : "#86efac", borderColor: isActive ? "rgba(239,68,68,0.25)" : "rgba(34,197,94,0.25)" }}
                            onClick={() => handleToggleActive(u)}>
                            {isActive ? "🔒 Desactivar" : "✅ Activar"}
                          </button>
                        </div>
                      )}

                      {showPhotoUploader && (
                        <div style={{ width: "100%", marginTop: 8 }}>
                          <CloudinaryUpload currentPhotoUrl={u.photo_url} onUpload={(url) => handlePhotoUpload(u.id, url)} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Pestaña Asistencia ── */}
      {activeTab === "asistencia" && <AsistenciaTab />}
    </div>
  );
}