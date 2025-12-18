// src/pages/StaffUsersPage.jsx
import React, { useEffect, useState } from 'react';
import apiClient from '../api/client';

export default function StaffUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'staff', // 🔹 siempre staff
  });

  // =========================
  // Cargar usuarios al entrar
  // =========================
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiClient.get('/staff-users');
      setUsers(res.data);
    } catch (err) {
      console.error('Error fetching staff users:', err);
      setError('No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // =========================
  // Form handlers
  // =========================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.password) return;

    try {
      setSaving(true);
      setError('');

      await apiClient.post('/staff-users', {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: 'staff', // 🔹 ignoramos lo que venga del form, siempre staff
      });

      // limpiar formulario
      setForm({
        fullName: '',
        email: '',
        password: '',
        role: 'staff',
      });

      // recargar tabla
      await fetchUsers();
    } catch (err) {
      console.error('Error creating staff user:', err.response?.data || err);
      const apiError = err.response?.data?.error;

      if (apiError === 'email_already_exists') {
        setError('Ese email ya está registrado.');
      } else if (apiError === 'staff_limit_reached') {
        setError('Has alcanzado el máximo de usuarios de staff que permite tu plan.');
      } else {
        setError('No se pudo crear el usuario.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Usuarios del staff</h1>
      <p className="page-subtitle">
        Gestiona quién puede usar el sistema en tu dojo.
      </p>

      {error && (
        <p style={{ marginTop: 8, color: '#fecaca' }}>
          {error}
        </p>
      )}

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
            />
          </div>

          <div className="form-field">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="email@ejemplo.com"
            />
          </div>

          <div className="form-field">
            <label>Contraseña</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Contraseña"
            />
          </div>

          {/* 🔒 Rol fijo a staff; sin opción de owner */}
          <div className="form-field">
            <label>Rol</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              disabled // opcional: lo dejamos deshabilitado para que se vea fijo
            >
              <option value="staff">Staff</option>
            </select>
            <small style={{ fontSize: 12, color: '#9ca3af' }}>
              Por seguridad, solo puede crearse personal de tipo <strong>staff</strong>.
            </small>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Creando...' : 'Crear usuario'}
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
         <table
        style={{
          width: "100%",
          borderCollapse: "separate",
          borderSpacing: 0,
          minWidth: 720, // 👈 evita que se aplaste y se “pegue” el texto
        }}
      >
        <thead>
          <tr
            style={{
              background: "rgba(255,255,255,0.06)",
            }}
          >
            <th
              style={{
                textAlign: "left",
                padding: "12px 14px",
                fontWeight: 700,
                color: "#e5e7eb",
                borderBottom: "1px solid rgba(255,255,255,0.10)",
                position: "sticky",
                top: 0,
              }}
            >
              Nombre
            </th>
            <th
              style={{
                textAlign: "left",
                padding: "12px 14px",
                fontWeight: 700,
                color: "#e5e7eb",
                borderBottom: "1px solid rgba(255,255,255,0.10)",
                position: "sticky",
                top: 0,
              }}
            >
              Email
            </th>
            <th
              style={{
                textAlign: "left",
                padding: "12px 14px",
                fontWeight: 700,
                color: "#e5e7eb",
                borderBottom: "1px solid rgba(255,255,255,0.10)",
                width: 120,
                position: "sticky",
                top: 0,
              }}
            >
              Rol
            </th>
            <th
              style={{
                textAlign: "left",
                padding: "12px 14px",
                fontWeight: 700,
                color: "#e5e7eb",
                borderBottom: "1px solid rgba(255,255,255,0.10)",
                width: 140,
                position: "sticky",
                top: 0,
              }}
            >
              Creado
            </th>
          </tr>
        </thead>

        <tbody>
          {users.map((u, idx) => {
            const fullName = u.full_name || u.fullName || "—";
            const createdRaw = u.created_at || u.createdAt;
            const createdStr = createdRaw
              ? new Date(createdRaw).toLocaleDateString("es-MX")
              : "—";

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
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    fontSize: 13,
                  }}
                >
                  {u.email}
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
                        u.role === "owner"
                          ? "rgba(34,197,94,0.15)"
                          : "rgba(59,130,246,0.15)",
                      color: u.role === "owner" ? "#86efac" : "#93c5fd",
                      border:
                        u.role === "owner"
                          ? "1px solid rgba(34,197,94,0.25)"
                          : "1px solid rgba(59,130,246,0.25)",
                    }}
                  >
                    {u.role}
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
        )}
      </div>
    </div>
  );
}
