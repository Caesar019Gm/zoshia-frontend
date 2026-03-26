// src/pages/StaffAttendancePage.jsx
import React, { useState, useEffect, useCallback } from "react";
import apiClient from "../api/client";
import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";
import { Scanner } from "@yudiel/react-qr-scanner";
import toast from "react-hot-toast";

function formatTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function formatMinutes(min) {
  if (min == null) return "—";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}min`;
  return `${h}h ${m}min`;
}

export default function StaffAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [useCamera, setUseCamera] = useState(false);

  const loadAttendance = useCallback(async (selectedDate = "") => {
    try {
      setLoading(true);
      const params = selectedDate ? { date: selectedDate } : {};
      const res = await apiClient.get("/staff/attendance", { params });
      setAttendance(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error("No se pudo cargar la asistencia.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleScan = useCallback(async (token) => {
    if (!token || scanning) return;

    try {
      setScanning(true);
      const res = await apiClient.post("/staff/checkin", { qrToken: token });
      const data = res.data;

      const label = data.type === "entry" ? "ENTRADA" : "SALIDA";
      const staffName = data.staff?.fullName || "Empleado";

      if (data.duplicate) {
        toast(`Ya registrado — ${staffName}`, { icon: "ℹ️" });
      } else {
        toast.success(`${label} registrada — ${staffName}`);
      }

      setLastScan({
        type: data.type,
        staffName,
        checkedAt: data.checkedAt,
        duplicate: data.duplicate,
      });

      await loadAttendance(date);
    } catch (err) {
      const code = err?.response?.data?.error;
       if (code === "invalid_or_expired_qr") {
    toast.error("QR expirado — pide al empleado que refresque su código.");
  } else if (code === "staff_not_found") {
    toast.error("Empleado no encontrado en este gym.");
  } else if (code === "too_soon_for_exit") {
    const secs = err?.response?.data?.message?.match(/\d+/)?.[0] || "";
    toast.error(
      `⚡ Escaneo muy rápido — entrada hace ${secs}s. Espera 5 min para registrar salida.`,
      { duration: 5000 }
    );
  } else {
    toast.error("No se pudo registrar.");
  }

    } finally {
      setScanning(false);
    }
  }, [scanning, date, loadAttendance]);

  // HID scanner
  useHardwareQrKeyboard({
    enabled: !useCamera,
    onToken: handleScan,
  });

  // Camera scanner
  const handleCameraScan = useCallback((results) => {
    if (!results?.length) return;
    const value = results[0]?.rawValue;
    if (value) handleScan(value);
  }, [handleScan]);

  return (
    <div className="page-wrap">
      <h1 className="page-title">Asistencia del Staff</h1>
      <p className="page-subtitle">
        Escanea el QR de tus empleados para registrar entrada y salida.
      </p>

      {/* Scanner */}
      <div className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Registrar asistencia</h2>
          <button
            type="button"
            onClick={() => setUseCamera((v) => !v)}
            className="secondary-btn"
            style={{ fontSize: 13, padding: "6px 12px" }}
          >
            {useCamera ? "🔌 Usar lector HID" : "📷 Usar cámara"}
          </button>
        </div>

        {/* Status del último scan */}
        {lastScan && (
          <div style={{
            padding: "12px 14px", borderRadius: 12, marginBottom: 12,
            background: lastScan.duplicate
              ? "rgba(59,130,246,0.1)"
              : lastScan.type === "entry"
              ? "rgba(34,197,94,0.1)"
              : "rgba(245,158,11,0.1)",
            border: `1px solid ${lastScan.duplicate
              ? "rgba(59,130,246,0.3)"
              : lastScan.type === "entry"
              ? "rgba(34,197,94,0.3)"
              : "rgba(245,158,11,0.3)"}`,
          }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#e5e7eb" }}>
              {lastScan.duplicate ? "ℹ️ YA REGISTRADO" : lastScan.type === "entry" ? "✅ ENTRADA" : "🏁 SALIDA"}
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
              {lastScan.staffName} · {formatTime(lastScan.checkedAt)}
            </div>
          </div>
        )}

        {useCamera ? (
          <div style={{ maxWidth: 400, margin: "0 auto" }}>
            <Scanner
              onScan={handleCameraScan}
              scanDelay={800}
              paused={scanning}
              styles={{
                container: { width: "100%" },
                video: { borderRadius: 12, width: "100%" },
              }}
            />
          </div>
        ) : (
          <div style={{
            padding: "20px", borderRadius: 12,
            background: "rgba(255,255,255,0.03)",
            border: "1px dashed rgba(148,163,184,0.2)",
            textAlign: "center", color: "#9ca3af", fontSize: 14,
          }}>
            🔌 Lector HID activo — escanea el QR del empleado
          </div>
        )}
      </div>

      {/* Tabla de asistencia */}
      <div className="card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
          <h2 style={{ margin: 0 }}>
            Registro del día
            {attendance.length > 0 && (
              <span style={{ fontSize: 13, color: "#9ca3af", fontWeight: 400, marginLeft: 8 }}>
                {attendance.length} empleado{attendance.length !== 1 ? "s" : ""}
              </span>
            )}
          </h2>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                loadAttendance(e.target.value);
              }}
              style={{
                padding: "6px 10px", borderRadius: 10,
                border: "1px solid rgba(148,163,184,0.25)",
                background: "rgba(17,24,39,0.55)", color: "#e5e7eb",
                outline: "none",
              }}
            />
            <button
              type="button"
              className="secondary-btn"
              style={{ padding: "6px 12px", fontSize: 13 }}
              onClick={() => { setDate(""); loadAttendance(""); }}
            >
              Hoy
            </button>
          </div>
        </div>

        {loading && (
          <p style={{ color: "#9ca3af", fontSize: 14 }}>Cargando...</p>
        )}

        {!loading && attendance.length === 0 && (
          <p style={{ color: "#9ca3af", fontSize: 14 }}>
            No hay registros de asistencia para esta fecha.
          </p>
        )}

        {!loading && attendance.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Rol</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Tiempo trabajado</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((a) => {
                  const isPresent = a.entryTime && !a.exitTime;
                  const isComplete = a.entryTime && a.exitTime;

                  return (
                    <tr key={a.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            {a.photoUrl ? (
                            <img src={a.photoUrl} alt={a.staffName}
                                style={{ width: 32, height: 32, borderRadius: 999, objectFit: "cover", border: "1px solid rgba(255,255,255,0.1)" }} />
                            ) : (
                            <div style={{ width: 32, height: 32, borderRadius: 999, background: "rgba(59,130,246,0.2)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 900, color: "#93c5fd" }}>
                                {a.staffName?.[0]?.toUpperCase()}
                            </div>
                            )}
                            <span style={{ fontWeight: 600 }}>{a.staffName}</span>
                        </div>
                        </td>
                      <td style={{ color: "#9ca3af", fontSize: 13 }}>{a.role}</td>
                      <td style={{ color: "#86efac" }}>
                        {formatTime(a.entryTime)}
                      </td>
                      <td style={{ color: isPresent ? "#fde68a" : "#e5e7eb" }}>
                        {isPresent ? "En el gym" : formatTime(a.exitTime)}
                      </td>
                      <td style={{ fontVariantNumeric: "tabular-nums" }}>
                        {formatMinutes(a.minutesWorked)}
                      </td>
                      <td>
                        <span style={{
                          padding: "3px 10px", borderRadius: 999,
                          fontSize: 12, fontWeight: 700,
                          background: isPresent
                            ? "rgba(34,197,94,0.15)"
                            : isComplete
                            ? "rgba(59,130,246,0.15)"
                            : "rgba(148,163,184,0.1)",
                          color: isPresent
                            ? "#86efac"
                            : isComplete
                            ? "#93c5fd"
                            : "#9ca3af",
                        }}>
                          {isPresent ? "🟢 En gym" : isComplete ? "✅ Completó" : "⚪ Sin entrada"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}