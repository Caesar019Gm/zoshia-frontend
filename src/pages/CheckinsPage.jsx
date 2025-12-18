// src/pages/CheckinsPage.jsx
import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
function formatDateOnly(isoOrDate) {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  return d.toLocaleDateString('es-MX', { year: 'numeric', month: '2-digit', day: '2-digit' });
}


export default function CheckinsPage() {
  const [qrToken, setQrToken] = useState('');
  const [statusBox, setStatusBox] = useState(null); // 🔹 panel grande de estado

  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [date, setDate] = useState(''); // filtro de fecha

  // 🔹 Cargar historial (por fecha opcional)
  async function loadCheckins(selectedDate = '') {
    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.get('/checkins', {
        params: selectedDate ? { date: selectedDate } : {},
      });

      setCheckins(res.data);
    } catch (err) {
      console.error(err);
      setError('No se pudieron cargar los check-ins.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCheckins(); // hoy por defecto
  }, []);

  // 🔹 Registrar nuevo check-in
  async function handleCheckin(e) {
    e.preventDefault();
    if (!qrToken.trim()) return;

    try {
      setError(null);

      const res = await apiClient.post('/checkin', {
        qrToken: qrToken.trim(),
      });

      const data = res.data;

      // ✅ Panel verde de acceso permitido
     setStatusBox({
  type: 'success',
  title: 'ACCESO PERMITIDO',
  message: data.memberName, // 👈 nombre del usuario (ya lo querías)
  submessage:
    `Plan: ${data.membership}` +
    ` · Vence: ${data.membershipEndDate ? formatDateOnly(data.membershipEndDate) : 'Sin vencimiento'}` +
    `${data.daysLeft === null || data.daysLeft === undefined ? '' : ` · Faltan: ${data.daysLeft} día(s)`}`,
});


      setQrToken('');

      // Recargar lista manteniendo fecha seleccionada
      loadCheckins(date || '');
    } catch (err) {
      console.error(err);

      const apiError = err.response?.data?.error;

      let title = 'ACCESO DENEGADO';
      let message = 'No se pudo registrar la entrada.';
      let submessage = '';

      switch (apiError) {
        case 'member_not_found_or_inactive':
          message = 'Miembro no encontrado o está inactivo.';
          submessage = 'Verifica el QR o el estado del miembro.';
          break;
        case 'no_active_membership':
          message = 'Sin membresía activa.';
          submessage = 'Asigna una membresía y registra el pago.';
          break;
        case 'membership_expired':
          message = 'Membresía expirada.';
          submessage = 'Renueva el plan para permitir el acceso.';
          break;
        case 'no_remaining_sessions':
          message = 'Sin sesiones disponibles.';
          submessage = 'Compra más sesiones para este miembro.';
          break;
        case 'already_checked_in_today':
          message = 'Ya registró entrada hoy.';
          submessage = 'No se permite doble acceso el mismo día.';
          break;
        default:
          message = 'Error inesperado en el check-in.';
          submessage = 'Intenta de nuevo o contacta soporte.';
          break;
      }

      setStatusBox({
        type: 'error',
        title,
        message,
        submessage,
      });

      setError('No se pudo registrar la entrada. Revisa el QR token.');
    }
  }

  // 🔹 Exportar check-ins actuales a Excel
  function handleExportExcel() {
    if (checkins.length === 0) {
      alert('No hay check-ins para exportar en esta fecha.');
      return;
    }

    const rows = checkins.map((c, index) => ({
      '#': index + 1,
      Fecha: new Date(c.entryTime).toLocaleDateString('es-MX'),
      Hora: formatTime(c.entryTime),
      Miembro: c.memberName,
      Membresía: c.planName || '—',
      ISO: c.entryTime,
    }));

    const sheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Check-ins');

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });

    const blob = new Blob([excelBuffer], {
      type:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const label = date || new Date().toISOString().slice(0, 10);
    saveAs(blob, `checkins-${label}.xlsx`);
  }

  // 🔹 mini estadísticas
  const total = checkins.length;
  const uniqueMembers = new Set(checkins.map((c) => c.memberName)).size;

  return (
    <div>
      <h1 className="page-title">Check-ins</h1>
      <p className="page-subtitle">
        Escanea el QR del miembro y registra la entrada en recepción.
      </p>

      <div className="card">
        <h2>Nuevo check-in</h2>

        {/* 🔥 Panel grande de estado */}
        {statusBox && (
          <div
            className={
              'checkin-status ' +
              (statusBox.type === 'success'
                ? 'checkin-status-success'
                : 'checkin-status-error')
            }
          >
            <div className="checkin-status-title">
              {statusBox.title}
            </div>
            <div className="checkin-status-message">
              {statusBox.message}
            </div>
            {statusBox.submessage && (
              <div className="checkin-status-sub">
                {statusBox.submessage}
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={handleCheckin}
          style={{ display: 'flex', gap: 8, marginTop: 8 }}
        >
          <input
            type="text"
            placeholder="Pega aquí el qr_token"
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="primary-btn">
            Registrar entrada
          </button>
        </form>

        {error && (
          <p style={{ color: '#fca5a5', marginTop: 8 }}>{error}</p>
        )}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        {/* cabecera con stats + filtro de fecha */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div>
            <h2>Historial de check-ins</h2>
            <p style={{ fontSize: 14, color: '#d1d5db' }}>
              Total: {total} · Miembros únicos: {uniqueMembers}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 14, color: '#e5e7eb' }}>
              Fecha:
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  const value = e.target.value;
                  setDate(value);
                  loadCheckins(value || '');
                }}
                style={{
                  marginLeft: 8,
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: '1px solid #4b5563',
                  color: '#111827',
                }}
              />
            </label>
            <button
              type="button"
              className="primary-btn"
              style={{ padding: '4px 10px', fontSize: 14 }}
              onClick={() => {
                setDate('');
                loadCheckins('');
              }}
            >
              Hoy
            </button>

            <button
              type="button"
              className="primary-btn"
              style={{
                padding: '4px 10px',
                fontSize: 14,
                backgroundColor: 'rgba(12, 203, 72, 1)',
                border: '1px solid #4b6363ff',
              }}
              onClick={handleExportExcel}
            >
              Exportar Excel
            </button>
          </div>
        </div>

        {loading && <p style={{ marginTop: 12 }}>Cargando check-ins…</p>}

        {!loading && checkins.length === 0 && (
          <p style={{ marginTop: 12 }}>
            No hay entradas registradas para esta fecha.
          </p>
        )}

        {!loading && checkins.length > 0 && (
          <table className="table" style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>Hora</th>
                <th>Miembro</th>
                <th>Membresía</th>
                <th>Vence</th>
                <th>Faltan</th>
              </tr>
            </thead>
            <tbody>
  {checkins.map((c) => (
    <tr key={c.id}>
      <td>{formatTime(c.entryTime)}</td>
      <td>{c.memberName}</td>
      <td>{c.planName || '—'}</td>
      <td>
        {c.membershipEndDate ? formatDateOnly(c.membershipEndDate) : 'Sin vencimiento'}
      </td>
      <td>
        {c.daysLeft === null || c.daysLeft === undefined ? '—' : `${c.daysLeft} día(s)`}
      </td>
    </tr>
  ))}
</tbody>

          </table>
        )}
      </div>
    </div>
  );
}
