// src/pages/CheckinsPage.jsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import apiClient from "../api/client";

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDateOnly(isoOrDate) {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default function CheckinsPage() {
  const [qrToken, setQrToken] = useState("");
  const [statusBox, setStatusBox] = useState(null);

  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [date, setDate] = useState(""); // filtro de fecha

  // 🔹 plan (para bloquear UI del Excel)
  const [plan, setPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(true);
  const isPro = plan === "pro" || plan === "premium";

  // 🔹 estados de acciones (premium UX)
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // evitar races cuando cambias fecha rápido
  const lastLoadIdRef = useRef(0);

  // auto-hide del status
  const hideStatusTimerRef = useRef(null);
  const setStatusAuto = (payload, ms = 5500) => {
    setStatusBox(payload);
    if (hideStatusTimerRef.current) window.clearTimeout(hideStatusTimerRef.current);
    hideStatusTimerRef.current = window.setTimeout(() => setStatusBox(null), ms);
  };

  useEffect(() => {
    return () => {
      if (hideStatusTimerRef.current) window.clearTimeout(hideStatusTimerRef.current);
    };
  }, []);

  async function loadBillingStatus() {
    try {
      setPlanLoading(true);
      const res = await apiClient.get("/billing/status");
      setPlan(res.data.plan); // basic | pro | premium
    } catch (err) {
      console.error("No se pudo cargar el plan", err);
      setPlan(null);
    } finally {
      setPlanLoading(false);
    }
  }

  // 🔹 Cargar historial (por fecha opcional)
  async function loadCheckins(selectedDate = "") {
    const loadId = ++lastLoadIdRef.current;

    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.get("/checkins", {
        params: selectedDate ? { date: selectedDate } : {},
      });

      // si ya hubo otra petición después, ignoramos ésta
      if (loadId !== lastLoadIdRef.current) return;

      setCheckins(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (loadId !== lastLoadIdRef.current) return;
      console.error(err);
      setError("No se pudieron cargar los check-ins.");
      setCheckins([]);
    } finally {
      if (loadId === lastLoadIdRef.current) setLoading(false);
    }
  }

  useEffect(() => {
    loadCheckins(); // hoy por defecto
    loadBillingStatus();
  }, []);

  // 🔹 Registrar nuevo check-in
  async function handleCheckin(e) {
    e.preventDefault();
    const token = qrToken.trim();
    if (!token || submitting) return;

    try {
      setSubmitting(true);
      setError(null);

      const res = await apiClient.post("/checkin", { qrToken: token });
      const data = res.data;

      const memberLabel =
        data?.member?.fullName || "Miembro (nombre visible en Premium)";

      setStatusAuto(
        {
          type: "success",
          title: "ACCESO PERMITIDO",
          message: memberLabel,
          submessage:
            `Plan: ${data.membership}` +
            ` · Vence: ${
              data.membershipEndDate
                ? formatDateOnly(data.membershipEndDate)
                : "Sin vencimiento"
            }` +
            `${
              data.daysLeft === null || data.daysLeft === undefined
                ? ""
                : ` · Faltan: ${data.daysLeft} día(s)`
            }`,
        },
        6000
      );

      setQrToken("");

      // Recargar lista manteniendo fecha seleccionada
      loadCheckins(date || "");
    } catch (err) {
      console.error(err);

      const apiError = err.response?.data?.error;

      let title = "ACCESO DENEGADO";
      let message = "No se pudo registrar la entrada.";
      let submessage = "";

      switch (apiError) {
        case "invalid_qr_token":
          message = "QR inválido.";
          submessage = "Verifica que estés pegando el token completo.";
          break;
        case "member_not_found_or_inactive":
          message = "Miembro no encontrado o está inactivo.";
          submessage = "Verifica el QR o el estado del miembro.";
          break;
        case "no_active_membership":
          message = "Sin membresía activa.";
          submessage = "Asigna una membresía y registra el pago.";
          break;
        case "membership_expired":
          message = "Membresía expirada.";
          submessage = "Renueva el plan para permitir el acceso.";
          break;
        case "no_remaining_sessions":
          message = "Sin sesiones disponibles.";
          submessage = "Compra más sesiones para este miembro.";
          break;
        case "already_checked_in_today":
          message = "Ya registró entrada hoy.";
          submessage = "No se permite doble acceso el mismo día.";
          break;
        default:
          message = "Error inesperado en el check-in.";
          submessage = "Intenta de nuevo o contacta soporte.";
          break;
      }

      setStatusAuto(
        {
          type: "error",
          title,
          message,
          submessage,
        },
        6500
      );

      setError("No se pudo registrar la entrada. Revisa el QR token.");
    } finally {
      setSubmitting(false);
    }
  }

  // 🔹 Exportar check-ins a Excel (viene del backend)
  async function handleExportExcel() {
    if (planLoading || !isPro || exporting) return;

    try {
      setExporting(true);

      const params = {};
      if (date) {
        params.from = date;
        params.to = date;
      }

      const res = await apiClient.get("/reports/checkins/export.xlsx", {
        responseType: "blob",
        params,
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;

      const label = date || new Date().toISOString().slice(0, 10);
      a.download = `checkins_${label}.xlsx`;

      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setStatusAuto(
        { type: "success", title: "EXCEL LISTO", message: "Descarga iniciada." },
        3500
      );
    } catch (err) {
      console.error("Error exportando checkins:", err);

      const status = err?.response?.status;
      const apiErr = err?.response?.data?.error;

      let msg = "No se pudo exportar. Intenta de nuevo.";
      if (status === 403) msg = "Exportar check-ins es una función Pro / Premium.";
      else if (status === 402) msg = "Necesitas un plan activo para usar esta función.";
      else if (apiErr === "gym_in_grace") msg = "Estás en periodo de gracia. Renueva tu plan.";

      setStatusAuto({ type: "error", title: "EXPORTACIÓN BLOQUEADA", message: msg }, 6500);
    } finally {
      setExporting(false);
    }
  }

  // 🔹 mini estadísticas
  const total = checkins.length;
  const uniqueMembers = useMemo(
    () => new Set(checkins.map((c) => c.memberName)).size,
    [checkins]
  );

  // estilos dark premium para inputs (evita el “blanco feo”)
  const inputDarkStyle = {
    background: "rgba(17, 24, 39, 0.55)",
    border: "1px solid rgba(148,163,184,0.25)",
    color: "rgba(255,255,255,0.92)",
    borderRadius: 12,
    padding: "10px 12px",
    outline: "none",
  };

  const dateDarkStyle = {
    marginLeft: 8,
    padding: "6px 10px",
    borderRadius: 10,
    border: "1px solid rgba(148,163,184,0.25)",
    background: "rgba(17, 24, 39, 0.55)",
    color: "rgba(255,255,255,0.92)",
    outline: "none",
  };

  return (
    <div>
      <h1 className="page-title">Check-ins</h1>
      <p className="page-subtitle">
        Escanea el QR del miembro y registra la entrada en recepción.
      </p>

      <div className="card">
        <h2>Nuevo check-in</h2>

        {statusBox && (
          <div
            className={
              "checkin-status " +
              (statusBox.type === "success"
                ? "checkin-status-success"
                : "checkin-status-error")
            }
          >
            <div className="checkin-status-title">{statusBox.title}</div>
            <div className="checkin-status-message">{statusBox.message}</div>
            {statusBox.submessage && (
              <div className="checkin-status-sub">{statusBox.submessage}</div>
            )}
          </div>
        )}

        <form
          onSubmit={handleCheckin}
          style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}
        >
          <input
            type="text"
            placeholder="Pega aquí el qr_token"
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            style={{ ...inputDarkStyle, flex: 1 }}
          />

          <button
            type="submit"
            className="primary-btn"
            disabled={submitting || !qrToken.trim()}
            style={{
              opacity: submitting || !qrToken.trim() ? 0.7 : 1,
              cursor: submitting || !qrToken.trim() ? "not-allowed" : "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {submitting ? "Registrando…" : "Registrar entrada"}
          </button>
        </form>

        {error && <p style={{ color: "#fca5a5", marginTop: 8 }}>{error}</p>}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2>Historial de check-ins</h2>
            <p style={{ fontSize: 14, color: "#d1d5db" }}>
              Total: {total} · Miembros únicos: {uniqueMembers}
            </p>

            <p style={{ marginTop: 6, fontSize: 12, color: "#9ca3af" }}>
              Plan actual: <strong>{planLoading ? "Cargando…" : plan || "—"}</strong>
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <label style={{ fontSize: 14, color: "#e5e7eb" }}>
              Fecha:
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  const value = e.target.value;
                  setDate(value);
                  setCheckins([]); // feedback inmediato
                  loadCheckins(value || "");
                }}
                style={dateDarkStyle}
              />
            </label>

            <button
              type="button"
              className="primary-btn"
              style={{ padding: "6px 12px", fontSize: 14 }}
              onClick={() => {
                setDate("");
                setCheckins([]);
                loadCheckins("");
              }}
            >
              Hoy
            </button>

            <button
              type="button"
              onClick={isPro ? handleExportExcel : undefined}
              disabled={planLoading || !isPro || exporting}
              className={`excel-btn ${!isPro ? "excel-locked" : ""}`}
              title={!isPro ? "Disponible en Pro / Premium" : "Exportar Excel"}
              style={{
                opacity: planLoading || !isPro || exporting ? 0.75 : 1,
                cursor: planLoading || !isPro || exporting ? "not-allowed" : "pointer",
              }}
            >
              <span className="excel-icon">⬇️</span>
              {exporting ? "Generando…" : "Exportar Excel"}
              {!isPro && <span className="excel-badge">PRO</span>}
              {!isPro && <span className="excel-lock">🔒</span>}
            </button>
          </div>
        </div>

        {loading && <p style={{ marginTop: 12 }}>Cargando check-ins…</p>}

        {!loading && checkins.length === 0 && (
          <p style={{ marginTop: 12 }}>No hay entradas registradas para esta fecha.</p>
        )}

        {!loading && checkins.length > 0 && (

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
    width: "max-content",
    minWidth: 720,
    borderCollapse: "separate",
    borderSpacing: 0,
  }}
>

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
                  <td>{c.planName || "—"}</td>
                  <td>
                    {c.membershipEndDate
                      ? formatDateOnly(c.membershipEndDate)
                      : "Sin vencimiento"}
                  </td>
                  <td>
                    {c.daysLeft === null || c.daysLeft === undefined
                      ? "—"
                      : `${c.daysLeft} día(s)`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
            </div>
        )}
      </div>

      {/* micro-tip: placeholder color global lo ideal en CSS, pero aquí lo dejamos simple */}
    </div>
  );
}
