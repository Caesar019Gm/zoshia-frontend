// src/pages/ScanCheckinPage.jsx
import React, { useState, useEffect, useRef } from "react";
import apiClient from "../api/client";
import { Scanner } from "@yudiel/react-qr-scanner";

const API_BASE =
  (import.meta?.env?.VITE_API_BASE_URL || "").trim() || "http://localhost:4000";

function resolvePhotoUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  if (s.startsWith("/")) return `${API_BASE}${s}`;
  return `${API_BASE}/${s}`;
}

function formatDateOnly(isoOrDate) {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// ✅ Beep sin librerías (WebAudio)
function beep({
  times = 1,
  duration = 0.08,
  gap = 0.06,
  frequency = 880,
  volume = 0.08,
} = {}) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = beep._ctx || (beep._ctx = new AudioCtx());

  const playOnce = (t0) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = frequency;

    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.linearRampToValueAtTime(0, t0 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  };

  if (ctx.state === "suspended") ctx.resume().catch(() => {});

  const start = ctx.currentTime + 0.02;
  for (let i = 0; i < times; i++) {
    playOnce(start + i * (duration + gap));
  }
}

export default function ScanCheckinPage() {
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);

  // buffer para lector físico (teclado)
  const buffer = useRef("");
  const lastTokenRef = useRef("");
  const lastTsRef = useRef(0);

  // timer para auto-hide
  const hideTimerRef = useRef(null);

  const AUTO_OK_MS = 6000;
  const AUTO_WARN_MS = 4500;
  const AUTO_ERR_MS = 5500;

  const setStatusAuto = (payload, ms) => {
    setStatus(payload);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setStatus(null), ms);
  };

  async function sendCheckin(token) {
    const value = String(token || "").trim();
    if (!value || sending) return;

    // anti-repetición 2s (cámara y a veces lector)
    const now = Date.now();
    if (value === lastTokenRef.current && now - lastTsRef.current < 2000) return;
    lastTokenRef.current = value;
    lastTsRef.current = now;

    setSending(true);
    setStatus(null);

    try {
      const res = await apiClient.post("/checkin", { qrToken: value });
      const data = res.data;

      setStatusAuto(
        {
          type: "ok",
          title: "ACCESO PERMITIDO",
          member: data.member || null,
          info: {
            membership: data.membership,
            startDate: data.membershipStartDate,
            endDate: data.membershipEndDate,
            daysLeft: data.daysLeft,
          },
        },
        AUTO_OK_MS
      );

      // ✅ beep OK
      beep({ times: 1, frequency: 880 });
    } catch (err) {
      console.error(err);
      const code = err?.response?.data?.error;

      if (code === "already_checked_in_today") {
        setStatusAuto(
          {
            type: "warning",
            title: "YA REGISTRADO HOY",
            message: "Este miembro ya registró una entrada el día de hoy.",
          },
          AUTO_WARN_MS
        );
        // ✅ beep warning
        beep({ times: 2, frequency: 740 });
      } else if (code === "no_active_membership") {
        setStatusAuto(
          {
            type: "error",
            title: "SIN MEMBRESÍA ACTIVA",
            message: "El miembro no tiene una membresía activa.",
          },
          AUTO_ERR_MS
        );
        beep({ times: 1, frequency: 220, duration: 0.14 });
      } else if (code === "membership_expired") {
        setStatusAuto(
          {
            type: "error",
            title: "MEMBRESÍA EXPIRADA",
            message: "La membresía de este miembro ya expiró.",
          },
          AUTO_ERR_MS
        );
        beep({ times: 1, frequency: 220, duration: 0.14 });
      } else if (code === "no_remaining_sessions") {
        setStatusAuto(
          {
            type: "error",
            title: "SIN SESIONES",
            message: "Esta membresía ya no tiene sesiones disponibles.",
          },
          AUTO_ERR_MS
        );
        beep({ times: 1, frequency: 220, duration: 0.14 });
      } else if (code === "member_not_found_or_inactive") {
        setStatusAuto(
          {
            type: "error",
            title: "MIEMBRO NO VÁLIDO",
            message: "Miembro no encontrado o inactivo para este gimnasio.",
          },
          AUTO_ERR_MS
        );
        beep({ times: 1, frequency: 220, duration: 0.14 });
      } else {
        setStatusAuto(
          {
            type: "error",
            title: "ERROR",
            message: "No se pudo registrar el check-in desde el QR.",
          },
          AUTO_ERR_MS
        );
        beep({ times: 1, frequency: 220, duration: 0.14 });
      }
    } finally {
      setSending(false);
    }
  }

  // ✅ 1) Lector físico (como teclado)
  useEffect(() => {
    const handleKey = (e) => {
      // el lector manda caracteres + Enter al final
      if (e.key === "Enter") {
        const token = buffer.current.replace(/\r?\n/g, "");
        buffer.current = "";
        if (token) sendCheckin(token);
        return;
      }

      // solo acumulamos caracteres imprimibles
      if (e.key.length === 1) {
        buffer.current += e.key;
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []); // montar 1 vez

  // ✅ 2) Escaneo con cámara
  async function handleCameraScan(results) {
    if (!results || results.length === 0) return;
    const value = results[0].rawValue;
    await sendCheckin(value);
  }

  const panelBg =
    status?.type === "ok"
      ? "rgba(16, 185, 129, 0.12)"
      : status?.type === "warning"
      ? "rgba(245, 158, 11, 0.14)"
      : "rgba(239, 68, 68, 0.12)";

  const panelColor =
    status?.type === "ok"
      ? "#bbf7d0"
      : status?.type === "warning"
      ? "#fde68a"
      : "#fecaca";

  return (
    <div className="page-wrap">
      <h1 className="page-title">Check-in con cámara o lector</h1>
      <p className="page-subtitle">
        Escanea el código QR del miembro con la cámara o con el lector USB.
      </p>

      <div className="card" style={{ marginTop: 16 }}>
        {/* Cámara */}
        <div style={{ width: "100%", maxWidth: 480, margin: "0 auto" }}>
          <Scanner
            onScan={handleCameraScan}
            scanDelay={800}
            components={{ audio: true, torch: true }}
            styles={{
              container: { width: "100%" },
              video: { borderRadius: 16, width: "100%" },
            }}
          />
        </div>

        {/* Input fantasma (foco) */}
        <input
          autoFocus
          style={{
            position: "absolute",
            opacity: 0,
            pointerEvents: "none",
            height: 0,
            width: 0,
          }}
        />

        {sending && <p style={{ marginTop: 12 }}>Enviando check-in…</p>}

        {status && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.10)",
              background: panelBg,
              color: panelColor,
            }}
          >
            <div style={{ fontWeight: 900, letterSpacing: 0.5 }}>
              {status.title ||
                (status.type === "ok"
                  ? "ACCESO PERMITIDO"
                  : status.type === "warning"
                  ? "AVISO"
                  : "ACCESO DENEGADO")}
            </div>

            {/* Header miembro SOLO cuando es OK */}
            {status.type === "ok" && (
              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                {/* Foto */}
                {status.member?.photoUrl ? (
                  <img
                    src={resolvePhotoUrl(status.member.photoUrl)}
                    alt="Foto del miembro"
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 999,
                      objectFit: "cover",
                      border: "2px solid rgba(255,255,255,0.18)",
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 999,
                      display: "grid",
                      placeItems: "center",
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "rgba(255,255,255,0.75)",
                      fontWeight: 900,
                      letterSpacing: 1,
                      fontSize: 12,
                    }}
                    title="Foto disponible en Premium"
                  >
                    {status.member?.fullName ? "PREMIUM" : "PRO"}
                  </div>
                )}

                {/* Nombre */}
                <div style={{ lineHeight: 1.15 }}>
                  <div
                    style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}
                  >
                    {status.member?.fullName ? status.member.fullName : "Miembro"}
                  </div>
                  <div
                    style={{ fontSize: 12, color: "rgba(255,255,255,0.75)" }}
                  >
                    {status.member?.fullName
                      ? "Datos del miembro habilitados"
                      : "Mejora a Premium para ver nombre y foto"}
                  </div>
                </div>
              </div>
            )}

            {/* Info OK */}
            {status.type === "ok" && status.info && (
              <div style={{ marginTop: 8, fontSize: 14, color: "#e5e7eb" }}>
                <div>
                  <b>Plan:</b> {status.info.membership || "—"}
                </div>
                <div>
                  <b>Inició:</b> {formatDateOnly(status.info.startDate)}
                </div>
                <div>
                  <b>Vence:</b>{" "}
                  {status.info.endDate
                    ? formatDateOnly(status.info.endDate)
                    : "Sin vencimiento"}
                </div>
                <div>
                  <b>Faltan:</b>{" "}
                  {status.info.daysLeft === null ||
                  status.info.daysLeft === undefined
                    ? "—"
                    : `${status.info.daysLeft} día(s)`}
                </div>
              </div>
            )}

            {/* Mensaje WARNING/ERROR */}
            {status.message && (
              <div style={{ marginTop: 8, fontSize: 14, color: "#fff" }}>
                {status.message}
              </div>
            )}
          </div>
        )}

        <p style={{ marginTop: 16, fontSize: 13, color: "#9ca3af" }}>
          Favor de mostrar tu código QR.
        </p>
      </div>
    </div>
  );
}
