// src/pages/MembersPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import toast from 'react-hot-toast';
import { SkeletonTable } from "../components/SkeletonLoader";

function formatDate(isoOrDate) {
  if (!isoOrDate) return "—";
  if (typeof isoOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    const [y, m, d] = isoOrDate.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("es-MX", { year: "2-digit", month: "2-digit", day: "2-digit" });
  }
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("es-MX", { year: "2-digit", month: "2-digit", day: "2-digit" });
}

function getInitials(name) {
  if (!name) return "?";
  return name.trim().split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

function StatusBadge({ m }) {
  if (m.memberStatus !== "active") {
    return (
      <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "rgba(239,68,68,0.15)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.25)" }}>
        Bloqueado
      </span>
    );
  }
  if (m.accessStatus === "active") {
    return (
      <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "rgba(34,197,94,0.15)", color: "#86efac", border: "1px solid rgba(34,197,94,0.25)" }}>
        Activo
      </span>
    );
  }
  return (
    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "rgba(148,163,184,0.1)", color: "#9ca3af", border: "1px solid rgba(148,163,184,0.2)" }}>
      Sin membresía
    </span>
  );
}

function MemberModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", birthDate: "", gender: "" });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      setForm(f => ({ ...f, phone: value.replace(/\D/g, "").slice(0, 10) }));
      return;
    }
    if (name === "fullName") {
      setForm(f => ({ ...f, fullName: value.replace(/\s+/g, " ").replace(/^\s/, "").slice(0, 80) }));
      return;
    }
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    const toastId = toast.loading("Creando miembro...");
    try {
      setSaving(true);
      const res = await api.post("/members", {
        fullName: form.fullName,
        email: form.email || null,
        phone: form.phone || null,
        birthDate: form.birthDate || null,
        gender: form.gender || null,
      });
      toast.success("¡Miembro creado!", { id: toastId });
      onCreated(res.data);
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.error === "members_limit_reached"
        ? "Alcanzaste el límite de miembros de tu plan."
        : "No se pudo crear el miembro.";
      toast.error(msg, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(0,0,0,0.7)",
        display: "grid", placeItems: "center", padding: 16,
        backdropFilter: "blur(4px)",
      }}
    >
      <div style={{
        width: "min(540px, 95vw)", background: "#0b1120",
        borderRadius: 20, padding: 28,
        border: "1px solid rgba(148,163,184,0.18)",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Nuevo miembro</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6b7280" }}>Completa los datos básicos</p>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#9ca3af", cursor: "pointer", padding: "6px 10px", fontSize: 16 }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
            Nombre completo *
            <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Juan Pérez" required minLength={2} maxLength={80} style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Email
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="juan@email.com" style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
            </label>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Teléfono (10 dígitos)
              <input name="phone" type="tel" inputMode="numeric" value={form.phone} onChange={handleChange} placeholder="7221234567" maxLength={10} style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Fecha de nacimiento
              <input name="birthDate" type="date" value={form.birthDate} onChange={handleChange} style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }} />
            </label>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#9ca3af", letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Género
              <select name="gender" value={form.gender} onChange={handleChange} style={{ marginTop: 6, display: "block", width: "100%", boxSizing: "border-box" }}>
                <option value="">—</option>
                <option value="male">Hombre</option>
                <option value="female">Mujer</option>
                <option value="non_binary">No binario</option>
                <option value="prefer_not_to_say">Prefiero no decir</option>
              </select>
            </label>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button type="submit" className="primary-btn" disabled={saving || !form.fullName.trim()} style={{ flex: 1 }}>
              {saving ? "Creando..." : "Crear miembro"}
            </button>
            <button type="button" className="secondary-btn" onClick={onClose}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function MembersPage() {
  const { user } = useAuth();
  const gymId = user?.gymId;

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 25;

  const fetchMembers = async (p = 1, s = "") => {
    if (!gymId) return;
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: p, limit: LIMIT });
      if (s) params.set("search", s);
      const res = await api.get(`/members?${params.toString()}`);
      setMembers(res.data.members);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
      setPage(res.data.page);
    } catch (err) {
      setError("No se pudieron cargar los miembros.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMembers(1, search); }, [gymId]);

  // Debounce del search
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      fetchMembers(1, searchInput);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleCreated = (newMember) => {
    setMembers(prev => [newMember, ...prev]);
    setTotal(t => t + 1);
  };

  const handlePageChange = (newPage) => {
    fetchMembers(newPage, search);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeCount = members.filter(m => m.accessStatus === "active").length;

  return (
    <div className="page-wrap">
      {showModal && <MemberModal onClose={() => setShowModal(false)} onCreated={handleCreated} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ textAlign: "left", margin: 0 }}>Miembros</h1>
          <p className="page-subtitle" style={{ textAlign: "left", marginTop: 4 }}>
            {total} registrados · {activeCount} con membresía activa en esta página
          </p>
        </div>
        <button className="primary-btn" onClick={() => setShowModal(true)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px" }}>
          <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Nuevo miembro
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Todos los miembros</h2>
          <div style={{ position: "relative", maxWidth: 280, width: "100%" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#6b7280", fontSize: 14 }}>🔍</span>
            <input
              type="text"
              placeholder="Buscar por nombre, email o teléfono..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              style={{ width: "100%", paddingLeft: 36, boxSizing: "border-box" }}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={6} cols={5} />
        ) : members.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: "#6b7280" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
            <p style={{ margin: 0, fontWeight: 600, color: "#9ca3af" }}>
              {searchInput ? "No hay miembros que coincidan" : "Aún no hay miembros"}
            </p>
            {!searchInput && (
              <button className="primary-btn" onClick={() => setShowModal(true)} style={{ marginTop: 16 }}>
                + Agregar primer miembro
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Miembro</th>
                    <th>Teléfono</th>
                    <th>Edad</th>
                    <th>Membresía</th>
                    <th>Estado</th>
                    <th>Registro</th>
                    <th style={{ width: 40 }}>QR</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m, index) => (
                    <tr key={m.id}>
                      <td style={{ color: "#6b7280", fontSize: 12 }}>{(page - 1) * LIMIT + index + 1}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {m.photoUrl ? (
                            <img src={m.photoUrl} alt="" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover", border: "1px solid rgba(255,255,255,0.1)" }} />
                          ) : (
                            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 800, color: "#86efac", flexShrink: 0 }}>
                              {getInitials(m.fullName)}
                            </div>
                          )}
                          <span style={{ fontWeight: 600 }}>{m.fullName}</span>
                        </div>
                      </td>
                      <td style={{ color: "#9ca3af" }}>{m.phone || "—"}</td>
                      <td style={{ color: "#9ca3af" }}>{Number.isFinite(m.age) ? `${m.age} años` : "—"}</td>
                      <td style={{ fontSize: 12, color: m.membershipEndDate ? "#86efac" : "#6b7280" }}>
                        {m.membershipEndDate ? `Vence ${formatDate(m.membershipEndDate)}` : "Sin membresía"}
                      </td>
                      <td><StatusBadge m={m} /></td>
                      <td style={{ color: "#6b7280", fontSize: 12 }}>{formatDate(m.createdAt)}</td>
                      <td>
                        <button
                          onClick={() => { navigator.clipboard.writeText(m.qrToken); toast.success("QR copiado"); }}
                          title={m.qrToken}
                          style={{ padding: "4px 8px", borderRadius: 6, fontSize: 11, background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.25)", color: "#93c5fd", cursor: "pointer", whiteSpace: "nowrap" }}
                        >
                          📋 QR
                        </button>
                      </td>
                      <td>
                        <Link to={`/members/${m.id}`} style={{ padding: "5px 12px", borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#e5e7eb", fontSize: 12, fontWeight: 600, textDecoration: "none", whiteSpace: "nowrap" }}>
                          Ver detalle →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 20, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  style={{ padding: "8px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.06)", color: page <= 1 ? "#4b5563" : "#e5e7eb", cursor: page <= 1 ? "not-allowed" : "pointer", fontWeight: 600 }}
                >
                  ← Anterior
                </button>
                <span style={{ fontSize: 13, color: "#9ca3af" }}>
                  Página {page} de {totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  style={{ padding: "8px 16px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.06)", color: page >= totalPages ? "#4b5563" : "#e5e7eb", cursor: page >= totalPages ? "not-allowed" : "pointer", fontWeight: 600 }}
                >
                  Siguiente →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default MembersPage;