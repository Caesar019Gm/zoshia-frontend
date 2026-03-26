// src/pages/MemberDetailPage.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/client";
import { QRCodeCanvas } from "qrcode.react";
import toast from 'react-hot-toast';
import CloudinaryUpload from "../components/CloudinaryUpload";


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
    hasPayment: m.hasPayment ?? m.has_payment,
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
  const [gymPlan, setGymPlan] = useState(null);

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
  const thStyle = {
  textAlign: "left",
  fontWeight: 700,
  fontSize: 12,
  letterSpacing: "0.02em",
  padding: "12px 14px",
  borderBottom: "1px solid #1f2937",
  background: "#0f172a",
  color: "#e5e7eb",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "12px 14px",
  borderBottom: "1px solid #111827",
  color: "#e5e7eb",
  fontSize: 13,
  verticalAlign: "middle",
};

const tdEllipsis = {
  ...tdStyle,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const trStyle = {};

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

  useEffect(() => {
  apiClient.get("/billing/status")
    .then(res => setGymPlan(res.data?.plan || null))
    .catch(() => setGymPlan(null));
}, []);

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

  const toastId = toast.loading("Guardando cambios...");

  try {
    setSaving(true);
    setError("");

    const payload = {
      fullName: editForm.fullName?.trim() || null,
      phone: editForm.phone || null,
      email: editForm.email || null,
      birthDate: editForm.birthDate || null,
      gender: editForm.gender || null,
    };

    const res = await apiClient.put(`/members/${member.id}`, payload);
    setMember(res.data.member);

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

    toast.success("¡Cambios guardados!", { id: toastId });
  } catch (err) {
    console.error(err);
    toast.error("No se pudo guardar el miembro.", { id: toastId });
    setError("No se pudo guardar el miembro.");
  } finally {
    setSaving(false);
  }
};

  const handleAssignMembership = async () => {
  if (!assignForm.planId) return;

  const toastId = toast.loading("Asignando membresía...");

  try {
    setAssignLoading(true);
    setAssignError(null);

    const payload = {
      memberId,
      planId: Number(assignForm.planId),
      startDate: assignForm.startDate || undefined,
    };

    await apiClient.post("/memberships", payload);
    await fetchHistory();
    setAssignForm({ planId: "", startDate: "" });
    toast.success("¡Membresía asignada!", { id: toastId });
  } catch (err) {
    console.error(err);
    toast.error("No se pudo asignar la membresía.", { id: toastId });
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
  return res.data; // { membership, plan } (según tu backend)
};

const handleAssignAndCharge = async () => {
  if (!assignForm.planId) return;

  const toastId = toast.loading("Creando membresía...");

  try {
    setAssignLoading(true);
    setAssignError(null);

    const data = await createMembership();

    const msId = data?.membership?.id;
    const priceCents = data?.plan?.priceCents ?? data?.plan?.price_cents;
    const planName = data?.plan?.name || "";
    const startDate = data?.membership?.startDate
      ? String(data.membership.startDate).slice(0, 10)
      : (assignForm.startDate || "");

    if (!msId || !priceCents) {
      toast.error("Se creó la membresía pero faltan datos para el pago.", { id: toastId });
      setAssignError("Se creó la membresía, pero faltan datos para registrar el pago.");
      return;
    }

    toast.success("¡Membresía creada! Redirigiendo al cobro...", { id: toastId });

    const params = new URLSearchParams();
    params.set("membershipId", String(msId));
    params.set("amountCents", String(priceCents));
    params.set("planName", planName);
    if (startDate) params.set("paidAt", startDate);

    navigate(`/new-sale?${params.toString()}`);
  } catch (err) {
    console.error(err);
    toast.error("No se pudo crear la membresía.", { id: toastId });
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

  const handlePhotoUpload = async (url) => {
  const toastId = toast.loading("Guardando foto...");
  try {
    await apiClient.post(`/members/${member.id}/photo`, { photoUrl: url });
    setMember((prev) => ({ ...prev, photoUrl: url }));
    toast.success("¡Foto actualizada!", { id: toastId });
  } catch (err) {
    console.error(err);
    toast.error("No se pudo guardar la foto.", { id: toastId });
  }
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

         {/* === Foto del miembro === */}
<div className="card" style={{ marginTop: 24 }}>
  <h2>Foto del miembro</h2>
  <p style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
    Haz click en el círculo para subir o cambiar la foto. Máximo 5MB.
  </p>

  <div style={{ marginTop: 12, display: "flex", gap: 20, alignItems: "center" }}>

    {gymPlan === "premium" ? (
      // ✅ Premium — uploader normal
      <CloudinaryUpload
        currentPhotoUrl={member.photoUrl}
        onUpload={handlePhotoUpload}
      />
    ) : (
      // 🔒 No Premium — círculo deshabilitado con tooltip
      <div
        title="Requiere Plan Premium"
        style={{
          width: 120, height: 120, borderRadius: "50%",
          border: "2px dashed rgba(148,163,184,0.2)",
          display: "grid", placeItems: "center",
          background: "rgba(15,23,42,0.55)",
          cursor: "not-allowed", position: "relative",
          overflow: "hidden",
        }}
      >
        {member.photoUrl ? (
          <img src={member.photoUrl} alt="Foto"
            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.4 }} />
        ) : (
          <div style={{ textAlign: "center", color: "#6b7280", fontSize: 12 }}>
            <div style={{ fontSize: 24 }}>🔒</div>
            <div style={{ marginTop: 4 }}>Premium</div>
          </div>
        )}
      </div>
    )}

        <div>
          {gymPlan === "premium" ? (
            member.photoUrl ? (
              <div style={{ fontSize: 13, color: "#86efac" }}>✅ Foto cargada</div>
            ) : (
              <div style={{ fontSize: 13, color: "#9ca3af" }}>
                Sin foto aún — haz click en el círculo para subir una.
              </div>
            )
          ) : (
            <div>
              <div style={{ fontSize: 13, color: "#fde68a", fontWeight: 700 }}>
                🔒 Requiere Plan Premium
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                Actualiza tu plan para subir fotos de miembros.
              </div>
              <a href="/billing" style={{
                display: "inline-block", marginTop: 8,
                fontSize: 12, color: "#22c55e",
                textDecoration: "none", fontWeight: 600,
              }}>
                Ver planes →
              </a>
            </div>
          )}
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
            La foto aparece al escanear el QR en recepción (Plan Premium).
          </div>
        </div>
      </div>
    </div>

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
                onSubmit={(e) => e.preventDefault()}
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
    <div
      className="table-wrapper"
      style={{
        marginTop: 12,
        overflowX: "auto",
        borderRadius: 12,
        border: "1px solid #1f2937",
      }}
    >
      <table
        className="table"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          minWidth: 900,
        }}
      >
        {/* 🔒 Proporciones fijas por columna */}
        <colgroup>
          <col style={{ width: "26%" }} /> {/* Plan */}
          <col style={{ width: "20%" }} /> {/* Inicio */}
          <col style={{ width: "20%" }} /> {/* Fin */}
          <col style={{ width: "16%" }} /> {/* Sesiones */}
          <col style={{ width: "12%" }} /> {/* Estado */}
          <col style={{ width: "18%" }} /> {/* Acciones */}
        </colgroup>

        <thead>
          <tr>
            <th style={thStyle}>Plan</th>
            <th style={thStyle}>Inicio</th>
            <th style={thStyle}>Fin</th>
            <th style={{ ...thStyle, textAlign: "right" }}>Sesiones</th>
            <th style={thStyle}>Estado</th>
            <th style={{ ...thStyle, textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {memberships.map((m) => (
            <tr key={m.id} style={trStyle}>
              {/* Plan con ellipsis para que no “reviente” la tabla */}
              <td style={tdEllipsis} title={m.planName || ""}>
                {m.planName}
              </td>

              <td style={tdStyle}>{formatDate(m.startDate)}</td>
              <td style={tdStyle}>{formatDate(m.endDate)}</td>

              <td
                style={{
                  ...tdStyle,
                  textAlign: "right",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {m.remainingSessions == null ? "—" : m.remainingSessions}
              </td>

              <td style={tdStyle}>
                {/* Badge simple, no estira */}
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "4px 10px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 700,
                    border: "1px solid #334155",
                    color: "#e5e7eb",
                    whiteSpace: "nowrap",
                  }}
                >
                  {m.status}
                </span>
              </td>

              <td style={{ ...tdStyle, textAlign: "right" }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
  type="button"
  className="secondary-btn"
  disabled={m.status === "expired" || m.hasPayment}
  title={
    m.status === "expired"
      ? "Esta membresía ya expiró. Crea una nueva."
      : m.hasPayment
        ? "Esta membresía ya tiene un pago registrado."
        : ""
  }
  onClick={() => {
    if (m.hasPayment || m.status === "expired") return;

    const params = new URLSearchParams();
    params.set("membershipId", String(m.id));

    if (m.priceCents != null) {
      params.set("amountCents", String(m.priceCents));
    }

    params.set("memberId", String(member.id));
    params.set("memberName", member.fullName || "");
    params.set("planName", m.planName || "");
    params.set("membershipStatus", m.status || "");

    navigate(`/new-sale?${params.toString()}`);
  }}
>
  {m.hasPayment ? "Pagado" : "Registrar pago"}
</button>
                </div>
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
    <div
      className="table-wrapper"
      style={{
        marginTop: 12,
        overflowX: "auto",
        borderRadius: 12,
        border: "1px solid #1f2937",
      }}
    >
      <table
        className="table"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          minWidth: 920,
        }}
      >
        {/* 🔒 Proporciones */}
        <colgroup>
          <col style={{ width: "18%" }} /> {/* Fecha */}
          <col style={{ width: "22%" }} /> {/* Plan */}
          <col style={{ width: "14%" }} /> {/* Método */}
          <col style={{ width: "14%" }} /> {/* Monto */}
          <col style={{ width: "20%" }} /> {/* Notas */}
          <col style={{ width: "12%" }} /> {/* Acciones */}
        </colgroup>

        <thead>
          <tr>
            <th style={thStyle}>Fecha</th>
            <th style={thStyle}>Plan</th>
            <th style={thStyle}>Método</th>
            <th style={{ ...thStyle, textAlign: "right" }}>Monto</th>
            <th style={thStyle}>Notas</th>
            <th style={{ ...thStyle, textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {sales.map((s) => (
            <tr key={s.id}>
              <td style={tdStyle}>
                {formatDateTime(s.paidAt || s.createdAt)}
              </td>

              <td style={tdEllipsis} title={s.planName || ""}>
                {s.planName || "—"}
              </td>

              <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                {s.paymentMethod}
              </td>

              <td
                style={{
                  ...tdStyle,
                  textAlign: "right",
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {`$${(s.amountCents / 100).toFixed(2)} MXN`}
              </td>

              <td style={tdEllipsis} title={s.notes || ""}>
                {s.notes || "—"}
              </td>

              <td style={{ ...tdStyle, textAlign: "right" }}>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Link
                    to={`/ticket-preview?saleId=${s.id}`}
                    className="secondary-btn"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Ver ticket
                  </Link>
                </div>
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
    <div
      className="table-wrapper"
      style={{
        marginTop: 12,
        overflowX: "auto",
        borderRadius: 12,
        border: "1px solid #1f2937",
      }}
    >
      <table
        className="table"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          tableLayout: "fixed",
          minWidth: 680,
        }}
      >
        {/* 🔒 Proporciones */}
        <colgroup>
          <col style={{ width: "34%" }} /> {/* Fecha/Hora */}
          <col style={{ width: "18%" }} /> {/* Tipo */}
          <col style={{ width: "48%" }} /> {/* Plan */}
        </colgroup>

        <thead>
          <tr>
            <th style={thStyle}>Fecha / Hora</th>
            <th style={thStyle}>Tipo</th>
            <th style={thStyle}>Plan</th>
          </tr>
        </thead>

        <tbody>
          {checkins.map((c) => (
            <tr key={c.id}>
              <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                {formatDateTime(c.checkedAt)}
              </td>

              <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>
                {c.type}
              </td>

              <td style={tdEllipsis} title={c.planName || ""}>
                {c.planName || "—"}
              </td>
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
