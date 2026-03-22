// src/pages/PlansPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import toast from 'react-hot-toast';
import { SkeletonTable } from "../components/SkeletonLoader";


function formatMoney(cents) {
  if (cents == null) return "—";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(cents / 100);
}

function normalizeMoneyInput(v) {
  v = (v ?? "").toString().replace(",", ".");
  v = v.replace(/[^0-9.]/g, "");
  const parts = v.split(".");
  if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
  const [i, d = ""] = v.split(".");
  return d.length ? `${i}.${d.slice(0, 2)}` : i;
}

function mxnToCents(mxnStr) {
  const v = normalizeMoneyInput(mxnStr);
  if (!v) return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}


export default function PlansPage() {
  const { user } = useAuth();
  const gymId = user?.gymId;

  const [plans, setPlans] = useState([]);
  const [showArchived, setShowArchived] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    durationDays: "",
    priceMXN: "0.00",
  });

  const [saving, setSaving] = useState(false);

  // 🔹 Cargar planes
  useEffect(() => {
    if (!gymId) return;

    const fetchPlans = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await api.get("/plans", { params: { gymId } });
        setPlans(res.data || []);


      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar los planes.");
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, [gymId]);

  // ✅ Visible plans (filtrado) — esto va fuera de handleSubmit
  const visiblePlans = useMemo(() => {
    return showArchived ? plans : plans.filter((p) => p.isActive !== false);
  }, [plans, showArchived]);

 async function archivePlan(planId) {
  if (!window.confirm("¿Archivar este plan? Ya no se podrá asignar a nuevos miembros.")) return;

  try {
    setError("");
    await api.patch(`/plans/${planId}/archive`);
    setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, isActive: false } : p)));
    toast.success("Plan archivado.");
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.error || "No se pudo archivar el plan.";
    toast.error(msg);
    setError(msg);
  }
}

async function unarchivePlan(planId) {
  if (!window.confirm("¿Reactivar este plan?")) return;

  try {
    setError("");
    await api.patch(`/plans/${planId}/unarchive`);
    setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, isActive: true } : p)));
    toast.success("Plan reactivado.");
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.error || "No se pudo reactivar el plan.";
    toast.error(msg);
    setError(msg);
  }
}

  const handleSubmit = async (e) => {
  e.preventDefault();

  const cleanName = form.name.trim().replace(/\s{2,}/g, " ");
  if (cleanName.length < 2) {
    toast.error("El nombre es muy corto.");
    return;
  }

  const duration = form.durationDays ? Number(form.durationDays) : null;
  const priceCents = mxnToCents(form.priceMXN);

  const toastId = toast.loading("Creando plan...");

  try {
    setSaving(true);
    setError("");

    const res = await api.post("/plans", {
      name: cleanName,
      durationDays: duration,
      priceCents,
    });

    setPlans((prev) => [res.data, ...prev]);
    setForm({ name: "", durationDays: "", priceMXN: "0.00" });
    toast.success("¡Plan creado correctamente!", { id: toastId });
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.error || "No se pudo crear el plan.";
    toast.error(msg, { id: toastId });
    setError(msg);
  } finally {
    setSaving(false);
  }
};

  return (
    <div className="page-wrap">

         <h1 className="page-title">Planes</h1>

        <p className="page-subtitle">Configura los planes de membresía de tu dojo.</p>


      {error && <p className="error-text">{error}</p>}

      {/* Formulario nuevo plan */}
      <section className="card">
        <h2>Nuevo plan</h2>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Nombre
            <input
              name="name"
              value={form.name}
              onChange={(e) => {
                const v = e.target.value.replace(/\s{2,}/g, " ");
                setForm((p) => ({ ...p, name: v }));
              }}
              placeholder="Mensual ilimitado"
              maxLength={40}
              required
            />
            <small style={{ color: "#9ca3af" }}>Máximo 40 caracteres.</small>
          </label>

          <label>
            Duración (días)
            <input
              name="durationDays"
              type="number"
              min={1}
              max={999}
              value={form.durationDays}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "")
                  return setForm((p) => ({ ...p, durationDays: "" }));
                const n = Math.max(1, Math.min(999, Number(raw)));
                setForm((p) => ({ ...p, durationDays: String(n) }));
              }}
              placeholder="30"
              required
            />
            <small style={{ color: "#9ca3af" }}>Máximo 999 días.</small>
          </label>

          <label>
            Precio (MXN)
            <input
              name="priceMXN"
              inputMode="decimal"
              value={form.priceMXN}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  priceMXN: normalizeMoneyInput(e.target.value),
                }))
              }
              onBlur={() => {
                const cents = mxnToCents(form.priceMXN);
                setForm((p) => ({ ...p, priceMXN: (cents / 100).toFixed(2) }));
              }}
              placeholder="0.00"
              required
            />
            <small style={{ color: "#9ca3af" }}>
              Ejemplos: 0.01 · 0.10 · 1.00 · 10.00 · 100.00
            </small>
          </label>

          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? "Guardando..." : "Crear plan"}
          </button>
        </form>
      </section>

      {/* Lista de planes */}
      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <h2>Planes registrados</h2>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 14,
              color: "#e5e7eb",
            }}
          >
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            Mostrar archivados
          </label>
        </div>

       {loading ? (
      <SkeletonTable rows={4} cols={5} />
    ) : visiblePlans.length === 0 ? (
          <p style={{ marginTop: 12 }}>No hay planes para mostrar.</p>
       ) : (
  <div
    className="table-wrapper"
    style={{
      marginTop: 12,
      overflowX: "auto",
      WebkitOverflowScrolling: "touch",
      maxWidth: "100%",
    }}
  >
    <table
  className="table"
  style={{
    marginTop: 0,
    width: "100%",
    tableLayout: "fixed",
    borderCollapse: "separate",
    borderSpacing: 0,
  }}
    >
     <colgroup>
  {[
    "34%","14%","14%","12%","14%","12%"
  ].map((w, i) => (
    <col key={i} style={{ width: w }} />
  ))}
</colgroup>


      <thead>
        <tr>
          <th>Nombre</th>
          <th>Duración (días)</th>
          <th>Precio</th>
          <th>Estado</th>
          <th>Creado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {visiblePlans.map((p) => (
          <tr key={p.id} style={{ opacity: p.isActive === false ? 0.6 : 1 }}>
            <td>{p.name}</td>
            <td>{p.durationDays ?? "—"}</td>
            <td>{formatMoney(p.priceCents)}</td>
            <td>
              {p.isActive === false ? (
                <span style={{ color: "#fbbf24" }}>Archivado</span>
              ) : (
                <span style={{ color: "#86efac" }}>Activo</span>
              )}
            </td>
            <td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString("es-MX") : "—"}</td>

            <td style={{ whiteSpace: "nowrap" }}>
              {p.isActive === false ? (
                <button
                  type="button"
                  className="primary-btn"
                  style={{ padding: "4px 10px", fontSize: 13 }}
                  onClick={() => unarchivePlan(p.id)}
                >
                  Reactivar
                </button>
              ) : (
                <button
                  type="button"
                  className="primary-btn"
                  style={{ padding: "4px 10px", fontSize: 13 }}
                  onClick={() => archivePlan(p.id)}
                >
                  Archivar
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}

      </section>
    </div>
  );
}
