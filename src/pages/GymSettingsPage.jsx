// src/pages/GymSettingsPage.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import toast from 'react-hot-toast';

const KIOSK_PIN_KEY = "kiosk_pin";
const DEFAULT_PIN = "123456";

// ─── Sección: Datos del negocio ───────────────────────────────────
function GymDataSection() {
  const [form, setForm] = useState({ name: '', phone: '', rfc: '', logoUrl: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/gym/me');
        const g = res.data;
        setForm({ name: g.name || '', phone: g.phone || '', rfc: g.rfc || '', logoUrl: g.logo_url || '' });
      } catch {
        toast.error('No se pudo cargar la información del gimnasio.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const toastId = toast.loading('Guardando cambios...');
    try {
      setSaving(true);
      await apiClient.put('/gym/me', {
        name: form.name,
        phone: form.phone || null,
        rfc: form.rfc || null,
        logoUrl: form.logoUrl || null,
      });
      toast.success('¡Datos guardados!', { id: toastId });
    } catch {
      toast.error('No se pudo guardar los cambios.', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="card" style={{ marginTop: 16, color: '#9ca3af', fontSize: 14 }}>
      Cargando datos del gimnasio…
    </div>
  );

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Información del negocio</h2>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
          Estos datos aparecen en tus tickets de venta.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Nombre del negocio
            </span>
            <input name="name" value={form.name} onChange={handleChange} placeholder="Ej. Red Gym" required />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Teléfono
            </span>
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="7220000000" />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              RFC (opcional)
            </span>
            <input name="rfc" value={form.rfc} onChange={handleChange} placeholder="XAXX010101000" />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Logo (URL)
            </span>
            <input name="logoUrl" value={form.logoUrl} onChange={handleChange} placeholder="https://..." />
          </label>
        </div>

        {form.logoUrl && (
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src={form.logoUrl} alt="Logo" style={{ height: 56, borderRadius: 12, border: '1px solid rgba(148,163,184,0.2)', background: '#020617', padding: 6, objectFit: 'contain' }} />
            <span style={{ fontSize: 12, color: '#6b7280' }}>Preview del logo</span>
          </div>
        )}

        <div style={{ marginTop: 20 }}>
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Sección: Modo Kiosco ─────────────────────────────────────────
function KioskSection() {
  const navigate = useNavigate();
  const isActive = localStorage.getItem('kiosk_mode') === '1';

  // PIN change
  const [showPinForm, setShowPinForm] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  const handleChangePin = (e) => {
    e.preventDefault();
    setPinError('');

    const saved = localStorage.getItem(KIOSK_PIN_KEY) || DEFAULT_PIN;

    if (currentPin !== saved) {
      setPinError('El PIN actual es incorrecto.');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinError('El nuevo PIN debe tener exactamente 6 dígitos.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Los PINs no coinciden.');
      return;
    }
    if (newPin === DEFAULT_PIN) {
      setPinError('No uses el PIN por defecto (123456).');
      return;
    }

    localStorage.setItem(KIOSK_PIN_KEY, newPin);
    toast.success('✅ PIN actualizado correctamente.');
    setCurrentPin(''); setNewPin(''); setConfirmPin('');
    setShowPinForm(false);
  };

  return (
    <div className="card" style={{ marginTop: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Modo Kiosco</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>
            Activa el kiosco en recepción para que los miembros registren su entrada por QR.
          </p>
        </div>
        {isActive && (
          <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.3)' }}>
            🟢 Activo
          </span>
        )}
      </div>

      {/* Info cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { icon: '📱', title: 'Escaneo QR', desc: 'Cámara o lector HID físico' },
          { icon: '🔐', title: 'PIN de seguridad', desc: 'Para salir del modo kiosco' },
          { icon: '⚡', title: 'Modo automático', desc: 'Detecta entrada y salida' },
        ].map(item => (
          <div key={item.title} style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(148,163,184,0.1)' }}>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{item.icon}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#e5e7eb' }}>{item.title}</div>
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{item.desc}</div>
          </div>
        ))}
      </div>

      {/* Acciones */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="primary-btn"
          onClick={() => navigate('/kiosk')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          🖥️ {isActive ? 'Ir al kiosco' : 'Activar kiosco'}
        </button>

        <button
          className="secondary-btn"
          onClick={() => { setShowPinForm(v => !v); setPinError(''); }}
        >
          🔑 Cambiar PIN
        </button>
      </div>

      {/* Formulario cambio de PIN */}
      {showPinForm && (
        <form onSubmit={handleChangePin} style={{
          marginTop: 20, padding: 20, borderRadius: 14,
          background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(148,163,184,0.15)',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#e5e7eb', marginBottom: 16 }}>
            🔑 Cambiar PIN del kiosco
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                PIN actual
              </span>
              <input
                type="password" inputMode="numeric" maxLength={6}
                value={currentPin} onChange={e => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Nuevo PIN (6 dígitos)
              </span>
              <input
                type="password" inputMode="numeric" maxLength={6}
                value={newPin} onChange={e => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Confirmar nuevo PIN
              </span>
              <input
                type="password" inputMode="numeric" maxLength={6}
                value={confirmPin} onChange={e => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
              />
            </label>
          </div>

          {pinError && (
            <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#fecaca', fontSize: 13 }}>
              {pinError}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button type="submit" className="primary-btn">Guardar PIN</button>
            <button type="button" className="secondary-btn" onClick={() => { setShowPinForm(false); setPinError(''); }}>
              Cancelar
            </button>
          </div>

          <p style={{ margin: '12px 0 0', fontSize: 12, color: '#6b7280' }}>
            💡 El PIN por defecto es <code style={{ color: '#9ca3af' }}>123456</code> — cámbialo antes de poner el kiosco en recepción.
          </p>
        </form>
      )}
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────
export default function GymSettingsPage() {
  return (
    <div className="page-wrap">
      <h1 className="page-title">Mi Negocio</h1>
      <p className="page-subtitle">Configura tu negocio y el modo kiosco de recepción.</p>

      <GymDataSection />
      <KioskSection />
    </div>
  );
}