// src/pages/StaffQRPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import { QRCodeCanvas } from "qrcode.react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function StaffQRPage() {
  const { user } = useAuth();
  const [qrData, setQrData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchQr = useCallback(async () => {
    try {
      setError("");
      const res = await apiClient.get("/staff/my-qr");
      setQrData(res.data);
      setTimeLeft(res.data.expiresIn);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar el QR.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Carga inicial
  useEffect(() => {
    fetchQr();
  }, [fetchQr]);

  // Countdown + auto-refresh
  useEffect(() => {
    if (!qrData) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          fetchQr(); // refresca el QR
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [qrData, fetchQr]);

  const pct = qrData ? (timeLeft / qrData.expiresIn) * 100 : 100;
  const isUrgent = timeLeft <= 30;

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      alignItems: "center", padding: "40px 24px",
      minHeight: "80vh", justifyContent: "center",
    }}>
      <h1 className="page-title">Mi código de asistencia</h1>
      <p className="page-subtitle" style={{ marginBottom: 32 }}>
        Muestra este QR al dueño o kiosko para registrar tu entrada/salida.
      </p>

      {loading && (
        <div style={{ color: "#9ca3af", fontSize: 14 }}>Cargando QR...</div>
      )}

      {error && (
        <div style={{
          background: "rgba(239,68,68,0.12)", color: "#fecaca",
          padding: "12px 16px", borderRadius: 12, fontSize: 14,
        }}>{error}</div>
      )}

      {!loading && qrData && (
        <div style={{
          background: "rgba(2,6,23,0.9)",
          border: "1px solid rgba(148,163,184,0.2)",
          borderRadius: 20, padding: 28,
          display: "flex", flexDirection: "column",
          alignItems: "center", gap: 20,
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}>
          {/* Nombre */}
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#e5e7eb" }}>
              {user?.fullName}
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
              {user?.role}
            </div>
          </div>

          {/* QR */}
          <div style={{
            padding: 16, background: "white",
            borderRadius: 16,
            opacity: timeLeft <= 5 ? 0.4 : 1,
            transition: "opacity 0.3s ease",
          }}>
            <QRCodeCanvas
              value={qrData.token}
              size={220}
              bgColor="#ffffff"
              fgColor="#000000"
              includeMargin={false}
            />
          </div>

          {/* Progress bar de tiempo */}
          <div style={{ width: "100%", maxWidth: 260 }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              marginBottom: 6, fontSize: 12,
            }}>
              <span style={{ color: isUrgent ? "#fca5a5" : "#9ca3af" }}>
                {isUrgent ? "⚠️ Renovando pronto..." : "⏱️ Código válido"}
              </span>
              <span style={{
                fontWeight: 700,
                color: isUrgent ? "#fca5a5" : "#86efac",
              }}>
                {timeLeft}s
              </span>
            </div>

            <div style={{
              height: 6, borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
            }}>
              <div style={{
                height: "100%", borderRadius: 999,
                width: `${pct}%`,
                background: isUrgent
                  ? "linear-gradient(90deg, #ef4444, #fca5a5)"
                  : "linear-gradient(90deg, #22c55e, #16a34a)",
                transition: "width 1s linear, background 0.3s ease",
              }} />
            </div>
          </div>

          {/* Info */}
          <div style={{
            background: "rgba(34,197,94,0.08)",
            border: "1px solid rgba(34,197,94,0.2)",
            borderRadius: 10, padding: "10px 14px",
            fontSize: 12, color: "#86efac",
            textAlign: "center", maxWidth: 260,
          }}>
            🔒 El código cambia cada 5 minutos automáticamente
          </div>
        </div>
      )}
    </div>
  );
}