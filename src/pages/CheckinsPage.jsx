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
  const [mode, setMode] = useState("entry"); // ✅ NUEVO: "entry" | "exit"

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

  async function loadCheckins(selectedDate = "") {
    const loadId = ++lastLoadIdRef.current;

    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.get("/checkins", {
        params: selectedDate ? { date: selectedDate } : {},
      });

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
    loadCheckins();
    loadBillingStatus();
  }, []);

  // ✅ NUEVO: submit único para entrada/salida
  async function handleSubmit(e) {
    e.preventDefault();
    const token = qrToken.trim();
    if (!token || submitting) return;

    const endpoint = mode === "exit" ? "/checkout" : "/checkin";

    try {
      setSubmitting(true);
      setError(null);

      const res = await apiClient.post(endpoint, { qrToken: token });
      const data = res.data;

      const memberLabel = data?.member?.fullName || "Miembro (nombre visible en Premium)";

      if (mode === "exit") {
        setStatusAuto(
          {
            type: "success",
            title: "SALIDA REGISTRADA",
            message: memberLabel,
            submessage: "Salida registrada correctamente.",
          },
          4000
        );
      } else {
        setStatusAuto(
          {
            type: "success",
            title: "ENTRADA REGISTRADA",
            message: memberLabel,
            submessage:
              `Plan: ${data.membership}` +
              ` · Vence: ${
                data.membershipEndDate ? formatDateOnly(data.membershipEndDate) : "Sin vencimiento"
              }` +
              `${
                data.daysLeft === null || data.daysLeft === undefined
                  ? ""
                  : ` · Faltan: ${data.daysLeft} día(s)`
              }`,
          },
          6000
        );
      }

      setQrToken("");
      loadCheckins(date || "");
    } catch (err) {
      console.error(err);
      const apiError = err.response?.data?.error;

      let title = mode === "exit" ? "SALIDA NO REGISTRADA" : "ENTRADA NO REGISTRADA";
      let message = "No se pudo procesar el QR.";
      let submessage = "";

      // ✅ errores compartidos
      if (apiError === "invalid_qr_token") {
        message = "QR inválido.";
        submessage = "Verifica que estés pegando el token completo.";
      } else if (apiError === "member_not_found_or_inactive") {
        message = "Miembro no encontrado o inactivo.";
        submessage = "Verifica el QR o el estado del miembro.";
      }

      // ✅ errores específicos de ENTRADA
      else if (mode === "entry" && apiError === "no_active_membership") {
        message = "Sin membresía activa.";
        submessage = "Asigna una membresía y registra el pago.";
      } else if (mode === "entry" && apiError === "no_remaining_sessions") {
        message = "Sin sesiones disponibles.";
        submessage = "Compra más sesiones para este miembro.";
      } else if (mode === "entry" && apiError === "already_checked_in_today") {
        title = "ENTRADA YA REGISTRADA";
        message = "Este miembro ya registró entrada hoy.";
        submessage = "No se permite doble entrada el mismo día.";
      }

      // ✅ errores específicos de SALIDA (tu backend ya los emite)
      else if (mode === "exit" && apiError === "already_checked_out_today") {
        title = "SALIDA YA REGISTRADA";
        message = "Este miembro ya registró salida hoy.";
        submessage = "No se permite doble salida el mismo día.";
      } else if (mode === "exit" && apiError === "no_entry_today") {
        title = "SIN ENTRADA HOY";
        message = "No se puede registrar salida sin una entrada previa hoy.";
        submessage = "Registra primero la entrada o verifica la fecha.";
      }

      setStatusAuto({ type: "error", title, message, submessage }, 6500);
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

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

      setStatusAuto({ type: "success", title: "EXCEL LISTO", message: "Descarga iniciada." }, 3500);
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

  const total = checkins.length;

  // ✅ CAMBIO: usa memberId (no memberName)
  const uniqueMembers = useMemo(
    () => new Set(checkins.map((c) => c.memberId)).size,
    [checkins]
  );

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
        Escanea el QR del miembro y registra entrada o salida en recepción.
      </p>

      <div className="card">
        <h2>Registro</h2>

        {/* ✅ NUEVO: switch Entrada/Salida */}
        <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setMode("entry")}
            disabled={submitting}
            className="primary-btn"
            style={{
              padding: "8px 12px",
              opacity: submitting ? 0.7 : 1,
              background: mode === "entry" ? "rgba(16, 185, 129, 0.08)" : "rgba(23, 177, 131, 0.41)",
            }}
          >
            ENTRADA
          </button>

          <button
            type="button"
            onClick={() => setMode("exit")}
            disabled={submitting}
            className="primary-btn"
            style={{
              padding: "8px 12px",
              opacity: submitting ? 0.7 : 1,
              background: mode === "exit" ? "rgba(59, 131, 246, 0.03)" : "rgba(23, 177, 131, 0.41)",
            }}
          >
            SALIDA
          </button>
        </div>

        {statusBox && (
          <div
            className={
              "checkin-status " +
              (statusBox.type === "success" ? "checkin-status-success" : "checkin-status-error")
            }
          >
            <div className="checkin-status-title">{statusBox.title}</div>
            <div className="checkin-status-message">{statusBox.message}</div>
            {statusBox.submessage && <div className="checkin-status-sub">{statusBox.submessage}</div>}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}
        >
          <input
            type="text"
            placeholder={mode === "entry" ? "Pega aquí el qr_token (entrada)" : "Pega aquí el qr_token (salida)"}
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
            {submitting
              ? "Procesando…"
              : mode === "entry"
              ? "Registrar entrada"
              : "Registrar salida"}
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
            <h2>Asistencias</h2>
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
                  setCheckins([]);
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
              width: "100%",
              tableLayout: "fixed",
              borderCollapse: "separate",
              borderSpacing: 0,
            }}
          >
            <thead>
              <tr>
                <th style={{ width: 110 }}>Entrada</th>
                <th style={{ width: 110 }}>Salida</th>
                <th style={{ width: 220 }}>Miembro</th>
                <th style={{ width: 160 }}>Membresía</th>
                <th style={{ width: 120 }}>Vence</th>
                <th style={{ width: 90 }}>Faltan</th>
              </tr>
            </thead>
              <tbody>
                {checkins.map((c) => (
                  <tr key={c.id}>
                    <td>{c.entryTime ? formatTime(c.entryTime) : "—"}</td>

                    <td
                      style={{
                        color: c.exitTime ? undefined : "#c29b38c9",
                        fontWeight: c.exitTime ? 400 : 800,
                      }}
                    >
                      {c.exitTime ? formatTime(c.exitTime) : "PENDIENTE"}
                    </td>

                    <td>{c.memberName}</td>
                    <td>{c.planName || "—"}</td>
                    <td>{c.membershipEndDate ? formatDateOnly(c.membershipEndDate) : "Sin vencimiento"}</td>
                    <td>{c.daysLeft === null || c.daysLeft === undefined ? "—" : `${c.daysLeft} día(s)`}</td>
                    
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
