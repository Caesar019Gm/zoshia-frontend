// src/pages/ScanCheckinPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import apiClient from '../api/client';
import { Scanner } from '@yudiel/react-qr-scanner';

export default function ScanCheckinPage() {
  const [status, setStatus] = useState(null); // { type: 'ok' | 'error', message: '...' }
  const [sending, setSending] = useState(false);

  // buffer para el lector físico (teclado)
  const buffer = useRef('');

  function formatDateOnly(isoOrDate) {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  return d.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}


  // ✅ función común que manda el token al backend
  async function sendCheckin(token) {
    const value = token?.trim();
    if (!value || sending) return;

    setSending(true);
    setStatus(null);

    try {
      const res = await apiClient.post('/checkin', { qrToken: value });

      const data = res.data;

setStatus({
  type: 'ok',
  title: 'ACCESO PERMITIDO',
  info: {
    membership: data.membership,
    startDate: data.membershipStartDate,
    endDate: data.membershipEndDate,
    daysLeft: data.daysLeft,
  },
});

    } catch (err) {
      console.error(err);
      const code = err?.response?.data?.error;

      if (code === 'already_checked_in_today') {
        setStatus({
          type: 'error',
          message: 'Este miembro ya registró una entrada hoy.',
        });
      } else if (code === 'no_active_membership') {
        setStatus({
          type: 'error',
          message: 'El miembro no tiene una membresía activa.',
        });
      } else if (code === 'membership_expired') {
        setStatus({
          type: 'error',
          message: 'La membresía de este miembro ya expiró.',
        });
      } else if (code === 'no_remaining_sessions') {
        setStatus({
          type: 'error',
          message: 'Esta membresía ya no tiene sesiones disponibles.',
        });
      } else if (code === 'member_not_found_or_inactive') {
        setStatus({
          type: 'error',
          message: 'Miembro no encontrado o inactivo para este gimnasio.',
        });
      } else {
        setStatus({
          type: 'error',
          message: 'No se pudo registrar el check-in desde el QR.',
        });
      }
    } finally {
      setSending(false);
    }
  }

  // ✅ 1) Lector físico (como teclado)
  useEffect(() => {
    const handleKey = (e) => {
      // el lector manda caracteres + Enter al final
      if (e.key === 'Enter') {
        const token = buffer.current.replace(/\r?\n/g, '');
        buffer.current = '';
        if (token) {
          sendCheckin(token);
        }
      } else if (e.key.length === 1) {
        // solo acumulamos caracteres imprimibles
        buffer.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []); // se monta una sola vez

  // ✅ 2) Escaneo con cámara (lib @yudiel/react-qr-scanner)
  async function handleCameraScan(results) {
    if (!results || results.length === 0) return;
    const value = results[0].rawValue;
    await sendCheckin(value);
  }

  return (
    <div className="page-wrap">
      <h1 className="page-title">Check-in con cámara o lector</h1>
      <p className="page-subtitle">
        Escanea el código QR del miembro con la cámara o con el lector USB.
      </p>

      <div className="card" style={{ marginTop: 16 }}>
        {/* 🔹 Cámara (opcional, para demos) */}
        <div style={{ width: '100%', maxWidth: 480, margin: '0 auto' }}>
          <Scanner
            onScan={handleCameraScan}
            scanDelay={800}
            components={{ audio: true, torch: true }}
            styles={{
              container: { width: '100%' },
              video: { borderRadius: 16, width: '100%' },
            }}
          />
        </div>

        {/* 🔹 Input "fantasma" para asegurar foco del lector */}
        <input
          autoFocus
          style={{
            position: 'absolute',
            opacity: 0,
            pointerEvents: 'none',
            height: 0,
            width: 0,
          }}
          // esto hace que si el usuario da click en otro lado,
          // pueda volver a enfocar con TAB o clic en la zona
        />

        {sending && (
          <p style={{ marginTop: 12 }}>Enviando check-in…</p>
        )}

        {status && (
  <div
    style={{
      marginTop: 12,
      padding: 14,
      borderRadius: 12,
      border: '1px solid rgba(255,255,255,0.10)',
      background:
        status.type === 'ok'
          ? 'rgba(16, 185, 129, 0.12)'
          : 'rgba(239, 68, 68, 0.12)',
      color: status.type === 'ok' ? '#bbf7d0' : '#fecaca',
    }}
  >
    <div style={{ fontWeight: 800, letterSpacing: 0.5 }}>
      {status.type === 'ok' ? 'ACCESO PERMITIDO' : 'ACCESO DENEGADO'}
    </div>

    {status.message && (
      <div style={{ marginTop: 6, fontSize: 18, fontWeight: 700, color: '#fff' }}>
        {status.message}
      </div>
    )}

    {/* Info extra SOLO cuando es OK */}
    {status.type === 'ok' && status.info && (
      <div style={{ marginTop: 8, fontSize: 14, color: '#e5e7eb' }}>
        <div>
          <b>Plan:</b> {status.info.membership || '—'}
        </div>
        <div>
          <b>Inició:</b> {formatDateOnly(status.info.startDate)}
        </div>
        <div>
          <b>Vence:</b>{' '}
          {status.info.endDate ? formatDateOnly(status.info.endDate) : 'Sin vencimiento'}
        </div>
        <div>
          <b>Faltan:</b>{' '}
          {status.info.daysLeft === null || status.info.daysLeft === undefined
            ? '—'
            : `${status.info.daysLeft} día(s)`}
        </div>
      </div>
    )}

    {/* Error message si es error */}
    {status.type === 'error' && status.message && (
      <div style={{ marginTop: 8, fontSize: 14 }}>
        {status.message}
      </div>
    )}
  </div>
)}

        <p style={{ marginTop: 16, fontSize: 13, color: '#9ca3af' }}>
          Favor de mostrar tu código QR.
        </p>
      </div>
    </div>
  );
}
