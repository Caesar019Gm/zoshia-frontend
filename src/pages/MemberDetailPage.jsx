// src/pages/MemberDetailPage.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/client";
import { QRCodeCanvas } from "qrcode.react";

/* ========= helpers ========= */

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function computeMemberStatusFromMemberships(memberships) {
  if (!memberships || memberships.length === 0) return "inactive";
  return memberships.some((m) => m.status === "active") ? "active" : "inactive";
}

function computeAge(birthDateIso) {
  if (!birthDateIso) return null;
  const d = new Date(birthDateIso);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 140 ? age : null;
}

function genderLabel(g) {
  switch (g) {
    case "male":
      return "Hombre";
    case "female":
      return "Mujer";
    case "non_binary":
      return "No binario";
    case "prefer_not_to_say":
      return "Prefiere no decir";
    default:
      return "—";
  }
}

// Normaliza filas que te llegan snake_case (de memberships/checkins/sales)
function normalizeHistory(data) {
  const member = data?.member || null;

  const memberships = (data?.memberships || []).map((m) => ({
    id: m.id,
    planId: m.planId ?? m.plan_id,
    planName: m.planName ?? m.plan_name,
    priceCents: m.priceCents ?? m.price_cents,
    startDate: m.startDate ?? m.start_date,
    endDate: m.endDate ?? m.end_date,
    remainingSessions: m.remainingSessions ?? m.remaining_sessions,
    status: m.status,
  }));

  const checkins = (data?.checkins || []).map((c) => ({
    id: c.id,
    checkedAt: c.checkedAt ?? c.checked_at,
    type: c.type,
    planName: c.planName ?? c.plan_name,
    gymName: c.gymName ?? c.gym_name,
  }));

  const sales = (data?.sales || []).map((s) => ({
    id: s.id,
    membershipId: s.membershipId ?? s.membership_id,
    amountCents: s.amountCents ?? s.amount_cents,
    paymentMethod: s.paymentMethod ?? s.payment_method,
    notes: s.notes,
    paidAt: s.paidAt ?? s.paid_at,     // ✅ agrega esto
    createdAt: s.createdAt ?? s.created_at,
    planName: s.planName ?? s.plan_name,
  }));

  return { member, memberships, checkins, sales };
}

/* ========= component ========= */

export default function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const gymId = user?.gymId;
  const memberId = Number(id || 0);

  const [member, setMember] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [sales, setSales] = useState([]);

  const [plans, setPlans] = useState([]);
  const activePlans = useMemo(
    () => plans.filter((p) => p.isActive !== false),
    [plans]
  );

  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    birthDate: "",
    gender: "",
  });
  const [saving, setSaving] = useState(false);

  const [assignForm, setAssignForm] = useState({
    planId: "",
    startDate: "",
  });
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const effectiveStatus = computeMemberStatusFromMemberships(memberships);
  const computedAge = computeAge(member?.birthDate);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await apiClient.get(`/members/${memberId}/history`);
      const normalized = normalizeHistory(res.data);

      setMember(normalized.member);
      setMemberships(normalized.memberships);
      setCheckins(normalized.checkins);
      setSales(normalized.sales);

      setEditForm({
        fullName: normalized.member?.fullName || "",
        phone: normalized.member?.phone || "",
        email: normalized.member?.email || "",
        birthDate: normalized.member?.birthDate
          ? String(normalized.member.birthDate).slice(0, 10) // yyyy-mm-dd
          : "",
        gender: normalized.member?.gender || "",
      });
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar el historial del miembro.");
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    if (!Number.isFinite(memberId) || memberId <= 0) return;
    fetchHistory();
  }, [fetchHistory, memberId]);

  // Cargar planes (si tu backend usa gymId del token, el params sobran, pero no estorban si lo ignora)
  useEffect(() => {
    async function loadPlans() {
      if (!gymId) return;
      try {
        const res = await apiClient.get("/plans", { params: { gymId } });
        setPlans(res.data || []);
      } catch (err) {
        console.error("Error cargando planes:", err);
      }
    }
    loadPlans();
  }, [gymId]);

  // Si plan seleccionado deja de estar activo, lo limpiamos
  useEffect(() => {
    const activeIds = new Set(activePlans.map((p) => String(p.id)));
    if (assignForm.planId && !activeIds.has(String(assignForm.planId))) {
      setAssignForm((prev) => ({ ...prev, planId: "" }));
    }
  }, [activePlans, assignForm.planId]);

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      const digits = value.replace(/\D/g, "").slice(0, 15);
      setEditForm((prev) => ({ ...prev, phone: digits }));
      return;
    }

    if (name === "fullName") {
      const clean = value.replace(/\s+/g, " ").replace(/^\s/, "");
      setEditForm((prev) => ({ ...prev, fullName: clean.slice(0, 80) }));
      return;
    }

    if (name === "email") {
      setEditForm((prev) => ({ ...prev, email: value.slice(0, 80) }));
      return;
    }

    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveMember = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!member) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        fullName: editForm.fullName?.trim() || null,
        phone: editForm.phone || null,
        email: editForm.email || null,
        birthDate: editForm.birthDate || null, // "YYYY-MM-DD"
        gender: editForm.gender || null,
      };

      const res = await apiClient.put(`/members/${member.id}`, payload);
      setMember(res.data.member);

      // también refrescamos el form por si backend normaliza algo
      setEditForm((prev) => ({
        ...prev,
        fullName: res.data.member?.fullName || prev.fullName,
        phone: res.data.member?.phone || "",
        email: res.data.member?.email || "",
        birthDate: res.data.member?.birthDate
          ? String(res.data.member.birthDate).slice(0, 10)
          : "",
        gender: res.data.member?.gender || "",
      }));
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar el miembro.");
    } finally {
      setSaving(false);
    }
  };

  const handleAssignMembership = async (e) => {
    e.preventDefault();
    if (!assignForm.planId) return;

    try {
      setAssignLoading(true);
      setAssignError(null);

      const payload = {
        memberId: memberId,
        planId: Number(assignForm.planId),
        startDate: assignForm.startDate || undefined,
      };

      await apiClient.post("/memberships", payload);
      await fetchHistory();

      setAssignForm({ planId: "", startDate: "" });
    } catch (err) {
      console.error(err);
      setAssignError("No se pudo asignar la membresía.");
    } finally {
      setAssignLoading(false);
    }
  };
  const createMembership = async () => {
  const payload = {
    memberId,
    planId: Number(assignForm.planId),
    startDate: assignForm.startDate || undefined,
  };

  const res = await apiClient.post("/memberships", payload);
  return res.data; // { membership, plan }
};

const handleAssignAndCharge = async (e) => {
  e.preventDefault();
  if (!assignForm.planId) return;

  try {
    setAssignLoading(true);
    setAssignError(null);

    const data = await createMembership();

    const msId = data?.membership?.id;
    const priceCents = data?.plan?.priceCents;
    const planName = data?.plan?.name || "";
    const startDate = data?.membership?.startDate
      ? String(data.membership.startDate).slice(0, 10)
      : (assignForm.startDate || "");

    if (!msId || !priceCents) {
      setAssignError("Se creó la membresía, pero faltan datos para registrar el pago (id/price).");
      return;
    }

    const params = new URLSearchParams();
    params.set("membershipId", String(msId));
    params.set("amountCents", String(priceCents));
    params.set("planName", planName);
    if (startDate) params.set("paidAt", startDate); // ✅ se pre-llena fecha de pago

    navigate(`/new-sale?${params.toString()}`);
  } catch (err) {
    console.error(err);
    setAssignError("No se pudo crear la membresía y cobrar.");
  } finally {
    setAssignLoading(false);
  }
};

  

  const handleDownloadQR = () => {
    const canvas = document.getElementById("member-qr-canvas");
    if (!canvas || !member) return;

    const pngUrl = canvas
      .toDataURL("image/png")
      .replace("image/png", "image/octet-stream");

    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `member_${member.id}_qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-wrap">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div>
          <h1 className="page-title">Historial del miembro</h1>
          <p className="page-subtitle">Detalle de datos, membresías y check-ins.</p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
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
        <div className="card" style={{ marginTop: 16, color: "#fecaca" }}>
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
                display: "grid",
                gap: 12,
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              }}
            >
              <label>
                Nombre
                <input
                  name="fullName"
                  value={editForm.fullName}
                  onChange={handleEditChange}
                  minLength={2}
                  maxLength={80}
                />
              </label>

              <label>
                Teléfono
                <input
                  name="phone"
                  value={editForm.phone}
                  onChange={handleEditChange}
                  inputMode="numeric"
                  pattern="\d{7,15}"
                  maxLength={15}
                />
              </label>

              <label>
                Email
                <input
                  name="email"
                  type="email"
                  value={editForm.email}
                  onChange={handleEditChange}
                  maxLength={80}
                />
              </label>

              <label>
                Fecha de nacimiento
                <input
                  name="birthDate"
                  type="date"
                  value={editForm.birthDate}
                  onChange={handleEditChange}
                />
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                  Edad: <strong>{computedAge ?? "—"}</strong>
                </div>
              </label>

              <label>
                Género
                <select
                  name="gender"
                  value={editForm.gender || ""}
                  onChange={handleEditChange}
                >
                  <option value="">—</option>
                  <option value="male">Hombre</option>
                  <option value="female">Mujer</option>
                  <option value="non_binary">No binario</option>
                  <option value="prefer_not_to_say">Prefiere no decir</option>
                </select>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                  Actual: <strong>{genderLabel(member.gender)}</strong>
                </div>
              </label>

              <div>
                <span style={{ fontSize: 14, color: "#9ca3af" }}>
                  Estado actual
                </span>
                <p style={{ marginTop: 4, fontWeight: "bold" }}>
                  {effectiveStatus === "active" ? "Activo" : "Inactivo"}
                </p>
                <p style={{ fontSize: 12, color: "#6b7280" }}>
                  Este estado se actualiza automáticamente según sus membresías
                  (active/expired).
                </p>
              </div>
            </form>

            <p style={{ marginTop: 12, fontSize: 13, color: "#9ca3af" }}>
              Creado el: <strong>{formatDate(member.createdAt)}</strong>
            </p>

            <button
              type="button"
              className="primary-btn"
              style={{ marginTop: 12 }}
              onClick={() => handleSaveMember()}
              disabled={saving}
            >
              {saving ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>

          {/* === Foto (si existe) === */}
          {member.photoUrl && (
            <div className="card" style={{ marginTop: 24 }}>
              <h2>Foto</h2>
              <div style={{ marginTop: 12, display: "flex", gap: 16, alignItems: "center" }}>
                <img
                  src={member.photoUrl}
                  alt={`Foto de ${member.fullName || "miembro"}`}
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 12,
                    objectFit: "cover",
                    border: "1px solid #334155",
                  }}
                />
                <div style={{ fontSize: 13, color: "#9ca3af" }}>
                  (Premium) Esta foto se actualiza con tu endpoint <code>/members/:id/photo</code>
                </div>
              </div>
            </div>
          )}

          {/* === QR del miembro === */}
          {member.qrToken && (
            <div className="card" style={{ marginTop: 24 }}>
              <h2>Código QR del miembro</h2>
              <p style={{ marginTop: 4, fontSize: 14, color: "#d1d5db" }}>
                Escanea este código en recepción para registrar la entrada.
              </p>

              <div
                style={{
                  marginTop: 16,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 24,
                  alignItems: "center",
                }}
              >
                <QRCodeCanvas
                  id="member-qr-canvas"
                  value={member.qrToken}
                  size={290}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  includeMargin={true}
                />

                <div>
                  <p style={{ fontSize: 14 }}>
                    <strong>QR Token:</strong> {member.qrToken}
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

              <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
                 <button
                  type="button"
                  className="primary-btn"
                  disabled={assignLoading || !assignForm.planId}
                  onClick={handleAssignMembership}
                >
                  {assignLoading ? "Asignando…" : "Asignar membresía"}
                </button>

                  <button
                type="button"
                className="secondary-btn"
                disabled={assignLoading || !assignForm.planId}
                onClick={handleAssignAndCharge}
              >
                {assignLoading ? "Creando…" : "Crear y cobrar"}
              </button>
              </div>

              </form>
            )}

            {assignError && (
              <p style={{ marginTop: 8, color: "#fecaca" }}>{assignError}</p>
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
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberships.map((m) => (
                      <tr key={m.id}>
                        <td>{m.planName}</td>
                        <td>{formatDate(m.startDate)}</td>
                        <td>{formatDate(m.endDate)}</td>
                        <td>
                          {m.remainingSessions == null ? "—" : m.remainingSessions}
                        </td>
                        <td>{m.status}</td>
                        <td>
                         <button
                          type="button"
                          className="secondary-btn"
                          disabled={m.status === "expired"}
                          title={m.status === "expired" ? "Esta membresía ya expiró. Crea/renueva una nueva." : ""}
                          onClick={() => {
                            const params = new URLSearchParams();
                            params.set("membershipId", String(m.id));

                            if (m.priceCents != null) params.set("amountCents", String(m.priceCents));

                            params.set("memberId", String(member.id));
                            params.set("memberName", member.fullName || "");
                            params.set("planName", m.planName || "");
                            params.set("membershipStatus", m.status || ""); // opcional (para doble bloqueo)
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
                        <td>{formatDateTime(s.paidAt || s.createdAt)}</td>
                        <td>{s.planName || "—"}</td>
                        <td>{s.paymentMethod}</td>
                        <td>{`$${(s.amountCents / 100).toFixed(2)} MXN`}</td>
                        <td>{s.notes || "—"}</td>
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
                        <td>{formatDateTime(c.checkedAt)}</td>
                        <td>{c.type}</td>
                        <td>{c.planName || "—"}</td>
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
