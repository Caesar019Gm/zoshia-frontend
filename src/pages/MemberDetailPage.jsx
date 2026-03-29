// src/pages/MemberDetailPage.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import apiClient from "../api/client";
import { QRCodeCanvas } from "qrcode.react";
import toast from 'react-hot-toast';
import CloudinaryUpload from "../components/CloudinaryUpload";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("es-MX", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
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

function getInitials(name) {
  if (!name) return "?";
  return name.trim().split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

function normalizeHistory(data) {
  const member = data?.member || null;
  const memberships = (data?.memberships || []).map((m) => ({
    id: m.id, planId: m.planId ?? m.plan_id, planName: m.planName ?? m.plan_name,
    priceCents: m.priceCents ?? m.price_cents, startDate: m.startDate ?? m.start_date,
    endDate: m.endDate ?? m.end_date, remainingSessions: m.remainingSessions ?? m.remaining_sessions,
    status: m.status, hasPayment: m.hasPayment ?? m.has_payment,
  }));
  const checkins = (data?.checkins || []).map((c) => ({
    id: c.id, checkedAt: c.checkedAt ?? c.checked_at, type: c.type,
    planName: c.planName ?? c.plan_name, gymName: c.gymName ?? c.gym_name,
  }));
  const sales = (data?.sales || []).map((s) => ({
    id: s.id, membershipId: s.membershipId ?? s.membership_id,
    amountCents: s.amountCents ?? s.amount_cents, paymentMethod: s.paymentMethod ?? s.payment_method,
    notes: s.notes, paidAt: s.paidAt ?? s.paid_at, createdAt: s.createdAt ?? s.created_at,
    planName: s.planName ?? s.plan_name,
  }));
  return { member, memberships, checkins, sales };
}

const thStyle = {
  textAlign: "left", fontWeight: 700, fontSize: 11, letterSpacing: "0.06em",
  padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,0.06)",
  color: "rgba(148,163,184,0.8)", textTransform: "uppercase", whiteSpace: "nowrap",
  background: "rgba(15,23,42,0.5)",
};
const tdStyle = {
  padding: "11px 14px", borderBottom: "1px solid rgba(255,255,255,0.04)",
  color: "#d1d5db", fontSize: 13, verticalAlign: "middle",
};

export default function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [gymPlan, setGymPlan] = useState(null);
  const gymId = user?.gymId;
  const memberId = Number(id || 0);

  const [activeTab, setActiveTab] = useState("datos");
  const [member, setMember] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [sales, setSales] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState(null);

  const activePlans = useMemo(() => plans.filter((p) => p.isActive !== false), [plans]);
  const [editForm, setEditForm] = useState({ fullName: "", phone: "", email: "", birthDate: "", gender: "" });
  const [assignForm, setAssignForm] = useState({ planId: "", startDate: "" });

  const effectiveStatus = computeMemberStatusFromMemberships(memberships);
  const computedAge = computeAge(member?.birthDate);
  const activeMembership = memberships.find(m => m.status === "active");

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
        birthDate: normalized.member?.birthDate ? String(normalized.member.birthDate).slice(0, 10) : "",
        gender: normalized.member?.gender || "",
      });
    } catch (err) {
      setError("No se pudo cargar el historial del miembro.");
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    if (!Number.isFinite(memberId) || memberId <= 0) return;
    fetchHistory();
  }, [fetchHistory, memberId]);

  useEffect(() => {
    async function loadPlans() {
      if (!gymId) return;
      try {
        const res = await apiClient.get("/plans", { params: { gymId } });
        setPlans(res.data || []);
      } catch {}
    }
    loadPlans();
  }, [gymId]);

  useEffect(() => {
    apiClient.get("/billing/status")
      .then(res => setGymPlan(res.data?.plan || null))
      .catch(() => setGymPlan(null));
  }, []);

  useEffect(() => {
    if (activeMembership?.endDate) {
      const next = new Date(new Date(activeMembership.endDate).getTime() + 86400000)
        .toISOString().split('T')[0];
      setAssignForm(p => ({ ...p, startDate: next }));
    }
  }, [activeMembership?.endDate]);

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") { setEditForm(p => ({ ...p, phone: value.replace(/\D/g, "").slice(0, 10) })); return; }
    if (name === "fullName") { setEditForm(p => ({ ...p, fullName: value.replace(/\s+/g, " ").replace(/^\s/, "").slice(0, 80) })); return; }
    setEditForm(p => ({ ...p, [name]: value }));
  };

  const handleSaveMember = async () => {
    if (!member) return;
    const toastId = toast.loading("Guardando cambios...");
    try {
      setSaving(true);
      const res = await apiClient.put(`/members/${member.id}`, {
        fullName: editForm.fullName?.trim() || null,
        phone: editForm.phone || null,
        email: editForm.email || null,
        birthDate: editForm.birthDate || null,
        gender: editForm.gender || null,
      });
      setMember(res.data.member);
      toast.success("¡Cambios guardados!", { id: toastId });
    } catch {
      toast.error("No se pudo guardar.", { id: toastId });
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
      await apiClient.post("/memberships", { memberId, planId: Number(assignForm.planId), startDate: assignForm.startDate || undefined });
      await fetchHistory();
      setAssignForm({ planId: "", startDate: "" });
      toast.success("¡Membresía asignada!", { id: toastId });
    } catch {
      toast.error("No se pudo asignar.", { id: toastId });
      setAssignError("No se pudo asignar la membresía.");
    } finally {
      setAssignLoading(false);
    }
  };

  const handleAssignAndCharge = async () => {
    if (!assignForm.planId) return;
    const toastId = toast.loading("Creando membresía...");
    try {
      setAssignLoading(true);
      const data = await apiClient.post("/memberships", { memberId, planId: Number(assignForm.planId), startDate: assignForm.startDate || undefined }).then(r => r.data);
      const msId = data?.membership?.id;
      const priceCents = data?.plan?.priceCents ?? data?.plan?.price_cents;
      if (!msId || !priceCents) { toast.error("Faltan datos para el pago.", { id: toastId }); return; }
      toast.success("¡Membresía creada!", { id: toastId });
      const params = new URLSearchParams();
      params.set("membershipId", String(msId));
      params.set("amountCents", String(priceCents));
      params.set("planName", data?.plan?.name || "");
      navigate(`/new-sale?${params.toString()}`);
    } catch {
      toast.error("No se pudo crear.", { id: toastId });
    } finally {
      setAssignLoading(false);
    }
  };

  const handleDownloadQR = () => {
    const canvas = document.getElementById("member-qr-canvas");
    if (!canvas || !member) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png").replace("image/png", "image/octet-stream");
    link.download = `qr_${member.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePhotoUpload = async (url) => {
    const toastId = toast.loading("Guardando foto...");
    try {
      await apiClient.post(`/members/${member.id}/photo`, { photoUrl: url });
      setMember(prev => ({ ...prev, photoUrl: url }));
      toast.success("¡Foto actualizada!", { id: toastId });
    } catch {
      toast.error("No se pudo guardar la foto.", { id: toastId });
    }
  };

  const TABS = [
    { id: "datos", label: "Datos" },
    { id: "membresias", label: `Membresías (${memberships.length})` },
    { id: "pagos", label: `Pagos (${sales.length})` },
    { id: "checkins", label: `Check-ins (${checkins.length})` },
  ];

  if (loading) return (
    <div className="page-wrap">
      <div className="card" style={{ marginTop: 16, textAlign: "center", padding: 40, color: "#9ca3af" }}>
        Cargando miembro…
      </div>
    </div>
  );

  if (error || !member) return (
    <div className="page-wrap">
      <div className="card" style={{ marginTop: 16, color: "#fecaca" }}>{error || "Miembro no encontrado"}</div>
    </div>
  );

  return (
    <div className="page-wrap">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ textAlign: "left", margin: 0 }}>Detalle del miembro</h1>
          <p className="page-subtitle" style={{ textAlign: "left", marginTop: 4 }}>Membresías, pagos y asistencia</p>
        </div>
        <button className="secondary-btn" onClick={() => navigate(-1)}>← Volver</button>
      </div>

      {/* ─── Layout responsive: 1 col en móvil, 2 col en desktop ─── */}
      <div className="member-detail-grid" style={{
        display: "grid",
        gridTemplateColumns: "280px 1fr",
        gap: 20,
        alignItems: "start",
      }}>

        {/* ─── COLUMNA IZQUIERDA ─── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>

          {/* Card perfil */}
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              {gymPlan === "premium" ? (
                <CloudinaryUpload currentPhotoUrl={member.photoUrl} onUpload={handlePhotoUpload} />
              ) : (
                <div style={{ textAlign: "center" }}>
                  <div style={{
                    width: 96, height: 96, borderRadius: "50%",
                    background: "rgba(34,197,94,0.15)", border: "2px solid rgba(34,197,94,0.3)",
                    display: "grid", placeItems: "center",
                    fontSize: 28, fontWeight: 900, color: "#86efac",
                    margin: "0 auto 8px",
                  }}>
                    {member.photoUrl
                      ? <img src={member.photoUrl} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                      : getInitials(member.fullName)
                    }
                  </div>
                  <div style={{ fontSize: 11, color: "#fde68a" }}>🔒 Foto requiere Premium</div>
                  <a href="/billing" style={{ fontSize: 11, color: "#22c55e", textDecoration: "none" }}>Ver planes →</a>
                </div>
              )}
            </div>

            <div style={{ fontSize: 18, fontWeight: 800, color: "#f9fafb", marginBottom: 4 }}>{member.fullName}</div>

            <span style={{
              display: "inline-block", padding: "4px 14px", borderRadius: 999,
              fontSize: 12, fontWeight: 700,
              background: effectiveStatus === "active" ? "rgba(34,197,94,0.15)" : "rgba(148,163,184,0.1)",
              color: effectiveStatus === "active" ? "#86efac" : "#9ca3af",
              border: `1px solid ${effectiveStatus === "active" ? "rgba(34,197,94,0.3)" : "rgba(148,163,184,0.2)"}`,
            }}>
              {effectiveStatus === "active" ? "✓ Activo" : "Sin membresía"}
            </span>

            {activeMembership && (
              <div style={{ marginTop: 16, padding: "10px 12px", borderRadius: 10, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", textAlign: "left" }}>
                <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Membresía activa</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#e5e7eb" }}>{activeMembership.planName}</div>
                <div style={{ fontSize: 12, color: "#86efac", marginTop: 2 }}>Vence {formatDate(activeMembership.endDate)}</div>
              </div>
            )}

            {activeMembership?.endDate && (() => {
              const daysLeft = Math.ceil((new Date(activeMembership.endDate) - new Date()) / (1000 * 60 * 60 * 24));
              if (daysLeft <= 7 && daysLeft >= 0) return (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 11, color: "#fde68a", marginBottom: 6 }}>
                    ⚠️ Vence en {daysLeft} día{daysLeft !== 1 ? "s" : ""}
                  </div>
                  <button className="primary-btn" style={{ width: "100%", fontSize: 12, padding: "8px" }}
                    onClick={() => setActiveTab("datos")}>
                    🔄 Renovar membresía
                  </button>
                </div>
              );
              return null;
            })()}

            {checkins.length > 0 && (
              <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)" }}>
                <span style={{ fontSize: 12, color: "#6b7280" }}>📊 Visitas este mes</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#93c5fd" }}>
                  {checkins.filter(c => {
                    const d = new Date(c.checkedAt);
                    const now = new Date();
                    return c.type === "entry" && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                  }).length}
                </span>
              </div>
            )}

            <div style={{ marginTop: 16, textAlign: "left", display: "flex", flexDirection: "column", gap: 8 }}>
              {member.phone && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "#6b7280" }}>📱 Teléfono</span>
                  <span style={{ color: "#e5e7eb", fontWeight: 600 }}>{member.phone}</span>
                </div>
              )}
              {computedAge && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "#6b7280" }}>🎂 Edad</span>
                  <span style={{ color: "#e5e7eb", fontWeight: 600 }}>{computedAge} años</span>
                </div>
              )}
              {member.email && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, gap: 8 }}>
                  <span style={{ color: "#6b7280", flexShrink: 0 }}>📧</span>
                  <span style={{ color: "#e5e7eb", fontSize: 12, wordBreak: "break-all" }}>{member.email}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ color: "#6b7280" }}>📅 Registro</span>
                <span style={{ color: "#e5e7eb" }}>{formatDate(member.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Card QR */}
          {member.qrToken && (
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#e5e7eb", marginBottom: 12 }}>Código QR</div>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                <QRCodeCanvas
                  id="member-qr-canvas"
                  value={member.qrToken}
                  size={180}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  includeMargin={true}
                  style={{ borderRadius: 8 }}
                />
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                <button className="secondary-btn" style={{ fontSize: 12, padding: "6px 12px" }} onClick={handleDownloadQR}>
                  ⬇ Descargar
                </button>
                <button className="secondary-btn" style={{ fontSize: 12, padding: "6px 12px" }}
                  onClick={() => { navigator.clipboard.writeText(member.qrToken); toast.success("QR copiado"); }}>
                  📋 Copiar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ─── COLUMNA DERECHA ─── */}
        <div style={{ minWidth: 0 }}>
          {/* Tabs — scroll horizontal en móvil */}
          <div style={{
            display: "flex", gap: 4, marginBottom: 16,
            background: "rgba(15,23,42,0.6)", padding: 4,
            borderRadius: 12, border: "1px solid rgba(148,163,184,0.12)",
            overflowX: "auto", WebkitOverflowScrolling: "touch",
          }}>
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: "0 0 auto", padding: "8px 14px", borderRadius: 8, border: "none",
                  background: activeTab === tab.id ? "rgba(34,197,94,0.15)" : "transparent",
                  color: activeTab === tab.id ? "#86efac" : "#6b7280",
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  fontSize: 13, cursor: "pointer", whiteSpace: "nowrap",
                  transition: "all 0.15s ease", outline: "none",
                }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab: Datos */}
          {activeTab === "datos" && (
            <div className="card">
              <h2 style={{ margin: "0 0 20px" }}>Editar datos</h2>
              {/* 1 columna en móvil, 2 en desktop */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase", gridColumn: "1 / -1" }}>
                  Nombre completo
                  <input name="fullName" value={editForm.fullName} onChange={handleEditChange}
                    style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
                </label>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  Teléfono
                  <input name="phone" value={editForm.phone} onChange={handleEditChange}
                    inputMode="numeric" maxLength={10}
                    style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
                </label>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  Email
                  <input name="email" type="email" value={editForm.email} onChange={handleEditChange}
                    style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
                </label>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  Fecha de nacimiento
                  <input name="birthDate" type="date" value={editForm.birthDate} onChange={handleEditChange}
                    style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
                </label>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                  Género
                  <select name="gender" value={editForm.gender || ""} onChange={handleEditChange}
                    style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }}>
                    <option value="">—</option>
                    <option value="male">Hombre</option>
                    <option value="female">Mujer</option>
                    <option value="non_binary">No binario</option>
                    <option value="prefer_not_to_say">Prefiere no decir</option>
                  </select>
                </label>
              </div>

              <button className="primary-btn" style={{ marginTop: 20 }} onClick={handleSaveMember} disabled={saving}>
                {saving ? "Guardando…" : "Guardar cambios"}
              </button>

              {/* Asignar membresía */}
              {activePlans.length > 0 && (
                <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700 }}>Asignar nueva membresía</h3>

                  {activeMembership && (
                    <div style={{ marginBottom: 12, padding: "10px 14px", borderRadius: 10, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)" }}>
                      <p style={{ margin: 0, fontSize: 13, color: "#93c5fd" }}>
                        📅 Membresía activa hasta <strong>{formatDate(activeMembership.endDate)}</strong>. Puedes programar la siguiente renovación.
                      </p>
                    </div>
                  )}

                  {/* 1 columna en móvil, 2 en desktop */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                      Plan
                      <select value={assignForm.planId} onChange={e => setAssignForm(p => ({ ...p, planId: e.target.value }))}
                        style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }}>
                        <option value="">Selecciona un plan…</option>
                        {activePlans.map(p => (
                          <option key={p.id} value={p.id}>{p.name} — ${(p.priceCents / 100).toFixed(2)}</option>
                        ))}
                      </select>
                    </label>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                      Fecha de inicio
                      <input type="date" value={assignForm.startDate}
                        onChange={e => setAssignForm(p => ({ ...p, startDate: e.target.value }))}
                        style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }}
                        min={activeMembership?.endDate
                          ? new Date(new Date(activeMembership.endDate).getTime() + 86400000).toISOString().split('T')[0]
                          : undefined}
                      />
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                    <button className="primary-btn" disabled={assignLoading || !assignForm.planId} onClick={handleAssignMembership}>
                      {assignLoading ? "Asignando…" : activeMembership ? "Programar renovación" : "Asignar"}
                    </button>
                    <button className="secondary-btn" disabled={assignLoading || !assignForm.planId} onClick={handleAssignAndCharge}>
                      {assignLoading ? "Creando…" : "Asignar y cobrar"}
                    </button>
                  </div>

                  {assignError && <p style={{ color: "#fecaca", fontSize: 13, marginTop: 8 }}>{assignError}</p>}
                </div>
              )}
            </div>
          )}

          {/* Tab: Membresías */}
          {activeTab === "membresias" && (
            <div className="card">
              <h2 style={{ margin: "0 0 16px" }}>Membresías</h2>
              {memberships.length === 0 ? (
                <p style={{ color: "#6b7280" }}>Sin membresías registradas.</p>
              ) : (
                <div className="table-wrapper" style={{ borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                  <table className="table" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th style={thStyle}>Plan</th>
                        <th style={thStyle}>Inicio</th>
                        <th style={thStyle}>Fin</th>
                        <th style={thStyle}>Estado</th>
                        <th style={thStyle}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberships.map(m => (
                        <tr key={m.id}>
                          <td style={tdStyle}>{m.planName}</td>
                          <td style={tdStyle}>{formatDate(m.startDate)}</td>
                          <td style={tdStyle}>{formatDate(m.endDate)}</td>
                          <td style={tdStyle}>
                            <span style={{
                              padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                              background: m.status === "active" ? "rgba(34,197,94,0.15)" : "rgba(148,163,184,0.1)",
                              color: m.status === "active" ? "#86efac" : "#9ca3af",
                              border: `1px solid ${m.status === "active" ? "rgba(34,197,94,0.25)" : "rgba(148,163,184,0.15)"}`,
                            }}>
                              {m.status === "active" ? "Activa" : "Vencida"}
                            </span>
                          </td>
                          <td style={tdStyle}>
                            <button className="secondary-btn" style={{ fontSize: 12, padding: "4px 10px" }}
                              disabled={m.status === "expired" || m.hasPayment}
                              onClick={() => {
                                if (m.hasPayment || m.status === "expired") return;
                                const params = new URLSearchParams();
                                params.set("membershipId", String(m.id));
                                if (m.priceCents) params.set("amountCents", String(m.priceCents));
                                params.set("memberId", String(member.id));
                                params.set("memberName", member.fullName || "");
                                params.set("planName", m.planName || "");
                                navigate(`/new-sale?${params.toString()}`);
                              }}>
                              {m.hasPayment ? "Pagado" : "Cobrar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Pagos */}
          {activeTab === "pagos" && (
            <div className="card">
              <h2 style={{ margin: "0 0 16px" }}>Pagos</h2>
              {sales.length === 0 ? (
                <p style={{ color: "#6b7280" }}>Sin pagos registrados.</p>
              ) : (
                <div className="table-wrapper" style={{ borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                  <table className="table" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th style={thStyle}>Fecha</th>
                        <th style={thStyle}>Plan</th>
                        <th style={thStyle}>Método</th>
                        <th style={thStyle}>Monto</th>
                        <th style={thStyle}>Ticket</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map(s => (
                        <tr key={s.id}>
                          <td style={tdStyle}>{formatDateTime(s.paidAt || s.createdAt)}</td>
                          <td style={tdStyle}>{s.planName || "—"}</td>
                          <td style={tdStyle}>{s.paymentMethod}</td>
                          <td style={{ ...tdStyle, fontWeight: 700, color: "#86efac" }}>
                            ${(s.amountCents / 100).toFixed(2)}
                          </td>
                          <td style={tdStyle}>
                            <Link to={`/ticket-preview?saleId=${s.id}`} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e5e7eb", textDecoration: "none", whiteSpace: "nowrap" }}>
                              Ver →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab: Check-ins */}
          {activeTab === "checkins" && (
            <div className="card">
              <h2 style={{ margin: "0 0 16px" }}>Check-ins</h2>
              {checkins.length === 0 ? (
                <p style={{ color: "#6b7280" }}>Sin check-ins registrados.</p>
              ) : (
                <div className="table-wrapper" style={{ borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                  <table className="table" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr>
                        <th style={thStyle}>Fecha / Hora</th>
                        <th style={thStyle}>Tipo</th>
                        <th style={thStyle}>Plan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checkins.map(c => (
                        <tr key={c.id}>
                          <td style={tdStyle}>{formatDateTime(c.checkedAt)}</td>
                          <td style={tdStyle}>
                            <span style={{
                              padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                              background: c.type === "entry" ? "rgba(34,197,94,0.15)" : "rgba(59,130,246,0.15)",
                              color: c.type === "entry" ? "#86efac" : "#93c5fd",
                              border: `1px solid ${c.type === "entry" ? "rgba(34,197,94,0.25)" : "rgba(59,130,246,0.25)"}`,
                            }}>
                              {c.type === "entry" ? "↑ Entrada" : "↓ Salida"}
                            </span>
                          </td>
                          <td style={tdStyle}>{c.planName || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}