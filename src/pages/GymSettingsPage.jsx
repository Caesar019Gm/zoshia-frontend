// src/pages/GymSettingsPage.jsx
import React, { useEffect, useState } from 'react';
import apiClient from '../api/client';
import toast from 'react-hot-toast';

export default function GymSettingsPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    rfc: '',
    logoUrl: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');

  // Cargar datos del gimnasio
  useEffect(() => {
    (async () => {
      try {
        setError('');
        setOkMsg('');
        setLoading(true);

        // ✅ BACKEND: GET /gym/me  (no /gym/profile)
        const res = await apiClient.get('/gym/me');

        // ✅ Backend devuelve el objeto directo, no { gym: ... }
        const g = res.data;

        setForm({
          name: g.name || '',
          phone: g.phone || '',
          rfc: g.rfc || '',
          logoUrl: g.logo_url || '',
        });
      } catch (err) {
        console.error(err);
        setError('No se pudo cargar la información del gimnasio.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");
  setOkMsg("");

  const toastId = toast.loading("Guardando cambios...");

  try {
    setSaving(true);

    await apiClient.put("/gym/me", {
      name: form.name,
      phone: form.phone || null,
      rfc: form.rfc || null,
      logoUrl: form.logoUrl || null,
    });

    toast.success("¡Datos guardados correctamente!", { id: toastId });
    setOkMsg("Datos guardados correctamente.");
  } catch (err) {
    console.error(err);
    toast.error("No se pudo guardar los cambios.", { id: toastId });
    setError("No se pudo guardar los cambios.");
  } finally {
    setSaving(false);
  }
};

  if (loading) {
    return (
      <div className="page-content">
        <div className="card">Cargando datos del gimnasio…</div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <h1 className="page-title">Mi Gimnasio</h1>
      <p className="page-subtitle">
        Configura el nombre, logo y datos de facturación de tu negocio.
      </p>

      <div className="card" style={{ marginTop: 16 }}>
        <form
          onSubmit={handleSubmit}
          className="form-grid"
          style={{ alignItems: 'flex-start' }}
        >
          <label>
            Nombre del gimnasio
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder=""
            />
          </label>

          <label>
            Teléfono
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="7220000000"
            />
          </label>

          <label>
            RFC (opcional)
            <input
              name="rfc"
              value={form.rfc}
              onChange={handleChange}
              placeholder="XAXX010101000"
            />
          </label>

          <label>
            Logo (URL opcional)
            <input
              name="logoUrl"
              value={form.logoUrl}
              onChange={handleChange}
              placeholder="https://mi-gym.com/logo.png"
            />
          </label>

          <div style={{ marginTop: 16 }}>
            <button
              type="submit"
              className="primary-btn"
              disabled={saving}
            >
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </button>

            {error && (
              <p style={{ marginTop: 8, color: '#fecaca' }}>{error}</p>
            )}
            {okMsg && (
              <p style={{ marginTop: 8, color: '#bbf7d0' }}>{okMsg}</p>
            )}
          </div>
        </form>

        {form.logoUrl && (
          <div style={{ marginTop: 24 }}>
            <span
              style={{
                fontSize: 13,
                color: '#9ca3af',
                display: 'block',
                marginBottom: 4,
              }}
            >
              Preview del logo
            </span>
            <img
              src={form.logoUrl}
              alt="Logo del gimnasio"
              style={{
                height: 72,
                borderRadius: 16,
                border: '1px solid rgba(148,163,184,0.4)',
                background: '#020617',
                padding: 8,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
