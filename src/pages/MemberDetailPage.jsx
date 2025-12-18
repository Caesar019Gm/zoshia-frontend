// src/pages/MemberDetailPage.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import { QRCodeCanvas } from 'qrcode.react';

function formatDate(iso) {
if (!iso) return '—';
const d = new Date(iso);
return d.toLocaleDateString('es-MX', {
year: 'numeric',
month: '2-digit',
day: '2-digit',
});
}
function computeMemberStatusFromMemberships(memberships) {
  if (!memberships || memberships.length === 0) {
    return 'inactive';
  }

  // si hay AL MENOS una membresía active → miembro activo
  const hasActive = memberships.some((m) => m.status === 'active');
  return hasActive ? 'active' : 'inactive';
}


function formatDateTime(iso) {
if (!iso) return '—';
const d = new Date(iso);
return d.toLocaleString('es-MX', {
year: 'numeric',
month: '2-digit',
day: '2-digit',
hour: '2-digit',
minute: '2-digit',
});
}

export default function MemberDetailPage() {
const { id } = useParams();
const navigate = useNavigate();
const { user } = useAuth();
const gymId = user?.gymId;
const memberId = Number(id || 0);

const [member, setMember] = useState(null);
const [memberships, setMemberships] = useState([]);
const [checkins, setCheckins] = useState([]);

// edición de datos del miembro
const [editForm, setEditForm] = useState({
fullName: '',
phone: '',
email: '',
});
const [saving, setSaving] = useState(false);

// asignar nueva membresía
const [plans, setPlans] = useState([]);
const activePlans = plans.filter((p) => p.isActive !== false);
const [sales, setSales] = useState([]);
const [assignForm, setAssignForm] = useState({
planId: '',
startDate: '',
});
const [assignLoading, setAssignLoading] = useState(false);
const [assignError, setAssignError] = useState(null);

const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

const fetchHistory = useCallback(async () => {
  try {
    setLoading(true);
    setError('');

    const res = await apiClient.get(`/members/${memberId}/history`);
    const data = res.data; 
         // 🆕

    setMember(data.member);
    setMemberships(data.memberships || []);
    setCheckins(data.checkins || []);
    setSales(data.sales || []);     // 🆕 aquí guardamos los pagos

    setEditForm({
      fullName: data.member.full_name,
      phone: data.member.phone || '',
      email: data.member.email || '',
    });
  } catch (err) {
    console.error(err);
    setError('No se pudo cargar el historial del miembro.');
  } finally {
    setLoading(false);
  }
}, [memberId]);

useEffect(() => {
fetchHistory();
}, [fetchHistory]);
useEffect(() => {
  // IDs activos como string para comparar con assignForm.planId (que es string)
  const activeIds = new Set(
    plans
      .filter((p) => p.isActive !== false)
      .map((p) => String(p.id))
  );

  // Si había plan seleccionado y YA NO está activo, lo limpiamos
  if (assignForm.planId && !activeIds.has(String(assignForm.planId))) {
    setAssignForm((prev) => ({ ...prev, planId: "" }));
  }
}, [plans, assignForm.planId]);

const effectiveStatus = computeMemberStatusFromMemberships(memberships);
// 🔹 Cargar planes del gym para poder asignar alguno
useEffect(() => {
async function loadPlans() {
if (!gymId) return;
try {
const res = await apiClient.get('/plans', {
params: { gymId },
});
setPlans(res.data || []);
} catch (err) {
console.error('Error cargando planes:', err);
}
}


loadPlans();



}, [gymId]);

// 🔹 manejar cambios del formulario de edición
const handleEditChange = (e) => {
const { name, value } = e.target;
setEditForm((prev) => ({ ...prev, [name]: value }));
};

// 🔹 guardar cambios del miembro
const handleSaveMember = async (e) => {
e.preventDefault();
if (!member) return;


try {
  setSaving(true);
  setError(null);

  const payload = {
    fullName: editForm.fullName,
    phone: editForm.phone || null,
    email: editForm.email || null,
  };

  const res = await apiClient.put(`/members/${member.id}`, payload);
  // backend devuelve { member: {...} }
  setMember(res.data.member);
} catch (err) {
  console.error(err);
  setError('No se pudo guardar el miembro.');
} finally {
  setSaving(false);
}



};

// 🔹 asignar nueva membresía al miembro
const handleAssignMembership = async (e) => {
e.preventDefault();
if (!assignForm.planId) return;


try {
  setAssignLoading(true);
  setAssignError(null);

  const payload = {
    memberId: Number(id),
    planId: Number(assignForm.planId),
    startDate: assignForm.startDate || undefined, // opcional
  };

  await apiClient.post('/memberships', payload);

  // recargamos historial para que aparezca la nueva membresía
  await fetchHistory();

  // limpiamos el form
  setAssignForm({
    planId: '',
    startDate: '',
  });
} catch (err) {
  console.error(err);
  setAssignError('No se pudo asignar la membresía.');
} finally {
  setAssignLoading(false);
}



};

// 🔹 Descargar PNG del QR
const handleDownloadQR = () => {
const canvas = document.getElementById('member-qr-canvas');
if (!canvas || !member) return;


const pngUrl = canvas
  .toDataURL('image/png')
  .replace('image/png', 'image/octet-stream');

const link = document.createElement('a');
link.href = pngUrl;
link.download = `member_${member.id}_qr.png`;
document.body.appendChild(link);
link.click();
document.body.removeChild(link);



};

return (
<div className="page-wrap">
<div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
<div>
<h1 className="page-title">Historial del miembro</h1>
<p className="page-subtitle">
Detalle de datos, membresías y check-ins.
</p>
</div>


    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button
        type="button"
        className="secondary-btn"
        onClick={() => navigate(-1)}
      >
        ⬅ Volver
      </button>
      <Link to="/members" className="secondary-btn">
        Ir a lista de miembros
      </Link>
    </div>
  </div>

  {loading && (
    <div className="card" style={{ marginTop: 16 }}>
      Cargando historial…
    </div>
  )}

  {error && (
    <div className="card" style={{ marginTop: 16, color: '#fecaca' }}>
      {error}
    </div>
  )}

  {!loading && member && (
    <>
      {/* === Datos del miembro + edición === */}
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Datos del miembro</h2>

        <form
          onSubmit={handleSaveMember}
          style={{
            marginTop: 12,
            display: 'grid',
            gap: 12,
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          }}
        >
          <label>
            Nombre
            <input
              name="fullName"
              value={editForm.fullName}
              onChange={handleEditChange}
            />
          </label>

          <label>
            Teléfono
            <input
              name="phone"
              value={editForm.phone}
              onChange={handleEditChange}
            />
          </label>

          <label>
            Email
            <input
              name="email"
              type="email"
              value={editForm.email}
              onChange={handleEditChange}
            />
          </label>

          <div>
            <span style={{ fontSize: 14, color: '#9ca3af' }}>Estado actual</span>
           <p style={{ marginTop: 4, fontWeight: 'bold' }}>
  {effectiveStatus === 'active' ? 'Activo' : 'Inactivo'}
</p>
<p style={{ fontSize: 12, color: '#6b7280' }}>
  Este estado se actualiza automáticamente según sus membresías
  (pending / active / expired).
</p>
            </div>

        </form>

        <p style={{ marginTop: 12, fontSize: 13, color: '#9ca3af' }}>
          Creado el: <strong>{formatDate(member.created_at)}</strong>
        </p>

        <button
          type="button"
          className="primary-btn"
          style={{ marginTop: 12 }}
          onClick={handleSaveMember}
          disabled={saving}
        >
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>

      {/* === QR del miembro === */}
      {member.qr_token && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>Código QR del miembro</h2>
          <p style={{ marginTop: 4, fontSize: 14, color: '#d1d5db' }}>
            Escanea este código en recepción para registrar la entrada.
          </p>

          <div
            style={{
              marginTop: 16,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 24,
              alignItems: 'center',
            }}
          >
           <QRCodeCanvas
            id="member-qr-canvas"
            value={member.qr_token}
            size={290}
            bgColor="#ffffff"
            fgColor="#000000"
            includeMargin={true}
            />

            <div>
              <p style={{ fontSize: 14 }}>
                <strong>QR Token:</strong> {member.qr_token}
              </p>
              <button
                type="button"
                className="secondary-btn"
                style={{ marginTop: 12 }}
                onClick={handleDownloadQR}
              >
                Descargar PNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === Asignar nueva membresía === */}
      <div className="card" style={{ marginTop: 24 }}>
        <h2>Asignar nueva membresía</h2>

        {activePlans.length === 0 && (
          <p style={{ marginTop: 8, fontSize: 14 }}>
            No hay planes activos. Crea uno en <strong>Planes</strong> o reactiva un plan.
          </p>
        )}

        {plans.length > 0 && (
          <form
            onSubmit={handleAssignMembership}
            className="form-grid"
            style={{ marginTop: 12 }}
          >
            <label>
              Plan
              <select
                value={assignForm.planId}
                onChange={(e) =>
                  setAssignForm((prev) => ({
                    ...prev,
                    planId: e.target.value,
                  }))
                }
              >
                <option value="">Selecciona un plan…</option>

                {activePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ${(p.priceCents / 100).toFixed(2)} MXN
                  </option>
                ))}
              </select>
            </label>


            <label>
              Fecha de inicio
              <input
                type="date"
                value={assignForm.startDate}
                onChange={(e) =>
                  setAssignForm((prev) => ({
                    ...prev,
                    startDate: e.target.value,
                  }))
                }
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                className="primary-btn"
                disabled={assignLoading || !assignForm.planId}
              >
                {assignLoading ? 'Asignando…' : 'Asignar membresía'}
              </button>
            </div>
          </form>
        )}

        {assignError && (
          <p style={{ marginTop: 8, color: '#fecaca' }}>{assignError}</p>
        )}
      </div>

                {/* === Membresías === */}
            <div className="card" style={{ marginTop: 24 }}>
            <h2>Membresías</h2>

            {memberships.length === 0 && (
                <p style={{ marginTop: 8 }}>
                Este miembro aún no tiene membresías registradas.
                </p>
            )}

            {memberships.length > 0 && (
                <div className="table-wrapper" style={{ marginTop: 12 }}>
                <table className="table">
                    <thead>
                    <tr>
                        <th>Plan</th>
                        <th>Inicio</th>
                        <th>Fin</th>
                        <th>Sesiones restantes</th>
                        <th>Estado</th>
                        <th>Acciones</th> {/* 👈 nueva columna */}
                    </tr>
                    </thead>
                    <tbody>
                    {memberships.map((m) => (
                        <tr key={m.id}>
                        <td>{m.plan_name}</td>
                        <td>{formatDate(m.start_date)}</td>
                        <td>{formatDate(m.end_date)}</td>
                        <td>
                            {m.remaining_sessions === null
                            ? '—'
                            : m.remaining_sessions}
                        </td>
                        
                        <td>{m.status}</td>
                        <td>
                            <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => {
                            const params = new URLSearchParams();

                            // ID interno de la membresía (para el backend)
                            params.set('membershipId', m.id);

                            // Precio sugerido
                            if (m.price_cents != null) {
                            params.set('amountCents', m.price_cents);
                            }

                            // 👇 Info del miembro para mostrar en el formulario
                            params.set('memberId', member.id);             // ID POS que ves en la tabla de miembros
                            params.set('memberName', member.full_name);    // Nombre del miembro
                            params.set('planName', m.plan_name);           // Nombre del plan

                            navigate(`/new-sale?${params.toString()}`);
                        }}
                        >
                        Registrar pago
                        </button>

                        </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
                </div>
            )}
            </div>
            {/* === Pagos del miembro === */}
<div className="card" style={{ marginTop: 24 }}>
  <h2>Pagos del miembro</h2>

  {sales.length === 0 && (
    <p style={{ marginTop: 8 }}>
      Este miembro aún no tiene pagos registrados.
    </p>
  )}

  {sales.length > 0 && (
    <div className="table-wrapper" style={{ marginTop: 12 }}>
      <table className="table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Plan</th>
            <th>Método</th>
            <th>Monto</th>
            <th>Notas</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {sales.map((s) => (
            <tr key={s.id}>
              <td>{formatDateTime(s.created_at)}</td>
              <td>{s.plan_name || '—'}</td>
              <td>{s.payment_method}</td>
              <td>
                {`$${(s.amount_cents / 100).toFixed(2)} MXN`}
              </td>
              <td>{s.notes || '—'}</td>
              <td>
                <Link
                  to={`/ticket-preview?saleId=${s.id}`}
                  className="secondary-btn"
                >
                  Ver ticket
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
      {/* === Últimos check-ins === */}
      <div className="card" style={{ marginTop: 24, marginBottom: 24 }}>
        <h2>Últimos check-ins</h2>

        {checkins.length === 0 && (
          <p style={{ marginTop: 8 }}>
            Este miembro todavía no tiene check-ins registrados.
          </p>
        )}

        {checkins.length > 0 && (
          <div className="table-wrapper" style={{ marginTop: 12 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Tipo</th>
                  <th>Plan</th>
                </tr>
              </thead>
              <tbody>
                {checkins.map((c) => (
                  <tr key={c.id}>
                    <td>{formatDateTime(c.checked_at)}</td>
                    <td>{c.type}</td>
                    <td>{c.plan_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )}
</div>



);
}