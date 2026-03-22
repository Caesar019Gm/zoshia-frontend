// src/pages/ReportsPage.jsx
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import apiClient from "../api/client";
import toast from 'react-hot-toast';
import { SkeletonTable } from "../components/SkeletonLoader";

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrencyMXN(cents) {
  const value = (Number(cents) || 0) / 100;
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
}

export default function ReportsPage() {
  // filtros
  const [plans, setPlans] = useState([]);
  const [planId, setPlanId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("all");

  // data
  const [sales, setSales] = useState([]);
  const [stats, setStats] = useState(null);

  // estados UI
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // plan
  const [plan, setPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(true);
  const isPro = plan === "pro" || plan === "premium";

  // export
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  

  // 🔒 Para evitar que respuestas viejas pisen las nuevas (race)
  const lastReqIdRef = useRef(0);

  // ✅ Params unificados para lista y export
  const filtersParams = useMemo(() => {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  if (paymentMethod !== "all") params.paymentMethod = paymentMethod;
  if (planId !== "all") params.planId = planId; // 👈 clave
  return params;
}, [from, to, paymentMethod, planId]);


  const loadBillingStatus = useCallback(async () => {
    try {
      setPlanLoading(true);
      const res = await apiClient.get("/billing/status");
      setPlan(res.data?.plan || null); // basic | pro | premium
    } catch (err) {
      console.error("No se pudo cargar el plan", err);
      setPlan(null);
    } finally {
      setPlanLoading(false);
    }
  }, []);

  const loadPlans = useCallback(async () => {
  try {
    const res = await apiClient.get("/plans");
    // opcional: filtrar archivados
    const list = Array.isArray(res.data) ? res.data : [];
    setPlans(list.filter(p => p.isActive)); // o quita esto si quieres ver todos
  } catch (err) {
    console.error("No se pudieron cargar los planes", err);
    setPlans([]);
  }
}, []);


  const loadSales = useCallback(async () => {
    const reqId = ++lastReqIdRef.current;

    try {
      setLoading(true);
      setError("");

      const res = await apiClient.get("/sales", { params: filtersParams });

      // si llegó una respuesta vieja, la ignoramos
      if (reqId !== lastReqIdRef.current) return;

      setSales(res.data?.items || []);
      setStats(res.data?.stats || null);
    } catch (err) {
      if (reqId !== lastReqIdRef.current) return;
      console.error("Error cargando reportes:", err);
      setError("No se pudieron cargar los reportes de ventas.");
      setSales([]);
      setStats(null);
    } finally {
      if (reqId === lastReqIdRef.current) setLoading(false);
    }
  }, [filtersParams]);

  const buildExcelFilename = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const parts = ["ventas", stamp];

    if (from) parts.push(`from-${from}`);
    if (to) parts.push(`to-${to}`);
    if (paymentMethod !== "all") parts.push(paymentMethod);
    if (planId !== "all") parts.push(`plan-${planId}`);

    return `${parts.join("_")}.xlsx`;
  };

  const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = useCallback(async () => {
  const toastId = toast.loading("Generando Excel...");

  try {
    setExporting(true);
    setExportError("");

    const res = await apiClient.get("/reports/sales/export.xlsx", {
      responseType: "blob",
      params: filtersParams,
    });

    downloadBlob(new Blob([res.data]), buildExcelFilename());
    toast.success("¡Excel descargado!", { id: toastId });
  } catch (err) {
    console.error("Error exportando Excel:", err);

    const status = err?.response?.status;
    const msg = err?.response?.data?.message;

    let errorMsg = "No se pudo exportar. Intenta de nuevo.";
    if (status === 403) errorMsg = msg || "Exportar Excel es una función de Plan Pro.";
    else if (status === 402) errorMsg = msg || "Necesitas contratar un plan para usar esta función.";
    else if (err?.response?.data?.error === "gym_in_grace") errorMsg = "Tu gimnasio está en periodo de gracia. Renueva tu plan.";

    toast.error(errorMsg, { id: toastId });
    setExportError(errorMsg);
  } finally {
    setExporting(false);
  }
}, [filtersParams, from, to, paymentMethod]);

  useEffect(() => {
    loadBillingStatus();
    loadPlans();
    loadSales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  


  return (
    <div className="page-wrap">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "flex-start",
        }}
      >
        <div>
          <h1 className="page-title">Reportes de ventas</h1>
          <p className="page-subtitle">Resumen de ingresos y detalle de pagos registrados.</p>

          <p style={{ marginTop: 6, fontSize: 12, color: "#9ca3af" }}>
            Plan actual:{" "}
            <strong>{planLoading ? "Cargando…" : plan || "—"}</strong>
          </p>
        </div>

        {/* Botón principal */}
        <button
          onClick={isPro ? handleDownloadExcel : undefined}
          disabled={planLoading || !isPro || exporting}
          className={`excel-btn ${!isPro ? "excel-locked" : ""}`}
          title={!isPro ? "Disponible en Plan Pro" : "Exportar a Excel"}
        >
          <span className="excel-icon">⬇️</span>
          {exporting ? "Generando Excel…" : "Exportar Excel"}
          {!isPro && <span className="excel-badge">PRO</span>}
          {!isPro && <span className="excel-lock">🔒</span>}
        </button>
      </div>

      {exportError && (
        <div className="card" style={{ marginTop: 12, border: "1px solid rgba(239,68,68,.35)" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <div style={{ color: "#fecaca", fontSize: 14 }}>
              <strong>Exportación bloqueada:</strong> {exportError}
            </div>

            <button className="secondary-btn" onClick={() => (window.location.href = "/billing")}>
              Ver planes
            </button>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Filtros</h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadSales();
          }}
          className="form-grid"
          style={{ marginTop: 12 }}
        >
          <label>
            Desde
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>

          <label>
            Hasta
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>

          <label>
            Plan
            <select value={planId} onChange={(e) => setPlanId(e.target.value)}>
              <option value="all">Todos</option>
              {plans.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>


          <label>
            Método de pago
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="all">Todos</option>
              <option value="cash">Efectivo</option>
              <option value="transfer">Transferencia</option>
              <option value="card">Tarjeta (Stripe)</option>
            </select>
          </label>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? "Cargando…" : "Aplicar filtros"}
            </button>

            <button
              type="button"
              onClick={isPro ? handleDownloadExcel : undefined}
              disabled={planLoading || !isPro || exporting}
              className={`secondary-btn ${!isPro ? "excel-locked" : ""}`}
              title={!isPro ? "Disponible en Pro / Premium" : "Exportar Excel"}
            >
              {exporting ? "Exportando…" : isPro ? "Excel" : "Excel (Pro)"}
            </button>
          </div>
        </form>
      </div>

    {/* Stats (del periodo filtrado) */}
    {stats && (
      <div
        className="card"
        style={{
          marginTop: 16,
          display: "grid",
          gap: 12,
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        }}
      >
        <div>
          <h3 style={{ fontSize: 14, color: "#9ca3af" }}>Pagos (filtrados)</h3>
          <p style={{ fontSize: 20, fontWeight: 600 }}>{stats.totalSales ?? 0}</p>
        </div>

        <div>
          <h3 style={{ fontSize: 14, color: "#9ca3af" }}>Ingresos (filtrados)</h3>
          <p style={{ fontSize: 20, fontWeight: 600 }}>
            {formatCurrencyMXN(stats.totalCents ?? 0)}
          </p>
        </div>
      </div>
    )}


    {loading && (
  <div className="card" style={{ marginTop: 16 }}>
    <SkeletonTable rows={5} cols={5} />
  </div>
)}

      {error && (
        <div className="card" style={{ marginTop: 16, color: "#fecaca", fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* Tabla */}
      {!loading && sales.length > 0 && (
        <div className="card" style={{ marginTop: 16, marginBottom: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <h2>Detalle de ventas</h2>

            <button
              onClick={isPro ? handleDownloadExcel : undefined}
              disabled={planLoading || !isPro || exporting}
              className={`secondary-btn ${!isPro ? "excel-locked" : ""}`}
              title={!isPro ? "Disponible en Pro / Premium" : "Exportar Excel"}
            >
              {exporting ? "Generando…" : isPro ? "Exportar Excel" : "Exportar Excel (Pro)"}
            </button>
          </div>

          <div className="table-wrapper" style={{ marginTop: 12 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Miembro</th>
                  <th>Plan</th>
                  <th>Método</th>
                  <th>Monto</th>
                  <th>Notas</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDateTime(s.paidAt || s.createdAt)}</td>
                    <td>{s.memberName || "—"}</td>
                    <td>{s.planName || "—"}</td>
                    <td>{s.paymentMethod}</td>
                    <td>{formatCurrencyMXN(s.amountCents)}</td>
                    <td>{s.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>


        </div>
      )}

      {!loading && !error && sales.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          Aún no hay ventas registradas con estos filtros.
        </div>
      )}
    </div>
  );
}
