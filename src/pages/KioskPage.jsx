// src/pages/KioskPage.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Scanner } from "@yudiel/react-qr-scanner";
import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";
import apiClient from "../api/client";
import zoshiaLogo from "../assets/zoshia-logo.png";

const KIOSK_PIN_KEY = "kiosk_pin";
const DEFAULT_PIN = "123456";

function resolvePhotoUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (s.startsWith("http://") || s.startsWith("https://")) return s;
  return null;
}

function beep({ times = 1, duration = 0.08, gap = 0.06, frequency = 880, volume = 0.08 } = {}) {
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
  for (let i = 0; i < times; i++) playOnce(start + i * (duration + gap));
}

// ─── Modal de PIN ─────────────────────────────────────────────────
function PinModal({ onSuccess, onCancel, title = "Ingresa el PIN" }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handleDigit = (d) => {
    if (pin.length >= 6) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 6) {
      const saved = localStorage.getItem(KIOSK_PIN_KEY) || DEFAULT_PIN;
      if (next === saved) {
        onSuccess();
      } else {
        setError("PIN incorrecto");
        setTimeout(() => { setPin(""); setError(""); }, 800);
      }
    }
  };

  const handleDelete = () => setPin(p => p.slice(0, -1));

  // Soporte teclado físico
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key >= "0" && e.key <= "9") handleDigit(e.key);
      if (e.key === "Backspace") handleDelete();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [pin]);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300,
      background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "grid", placeItems: "center",
    }}>
      <div style={{
        background: "#0b1120", borderRadius: 24, padding: 32,
        border: "1px solid rgba(148,163,184,0.18)",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        width: "min(360px, 90vw)", textAlign: "center",
      }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>🔐</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#e5e7eb", marginBottom: 8 }}>{title}</div>

        {/* Dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 24 }}>
          {[0,1,2,3,4,5].map(i => (
            <div key={i} style={{
              width: 16, height: 16, borderRadius: "50%",
              background: i < pin.length ? "#22c55e" : "rgba(148,163,184,0.2)",
              border: "1px solid rgba(148,163,184,0.3)",
              transition: "background 0.15s",
            }} />
          ))}
        </div>

        {error && <div style={{ color: "#fca5a5", fontSize: 13, marginBottom: 12 }}>{error}</div>}

        {/* Teclado numérico */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16 }}>
          {[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map((d, i) => (
            <button key={i}
              onClick={() => d === "⌫" ? handleDelete() : d !== "" ? handleDigit(String(d)) : null}
              style={{
                padding: "18px 0", borderRadius: 14, fontSize: 20, fontWeight: 700,
                background: d === "⌫" ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.06)",
                border: d === "⌫" ? "1px solid rgba(239,68,68,0.25)" : "1px solid rgba(255,255,255,0.1)",
                color: d === "⌫" ? "#fca5a5" : "#e5e7eb",
                cursor: d === "" ? "default" : "pointer",
                opacity: d === "" ? 0 : 1,
              }}
            >
              {d}
            </button>
          ))}
        </div>

        {onCancel && (
          <button onClick={onCancel} style={{
            background: "transparent", border: "none",
            color: "#6b7280", fontSize: 13, cursor: "pointer",
          }}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Página principal del kiosco ──────────────────────────────────
export default function KioskPage() {
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(false);
  const [showExitPin, setShowExitPin] = useState(false);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [manualToken, setManualToken] = useState("");

  const sendingRef = useRef(false);
  const lastTokenRef = useRef("");
  const lastTsRef = useRef(0);
  const countdownRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  useEffect(() => {
    if (unlocked && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, [unlocked]);

  useEffect(() => {
    const kioskActive = localStorage.getItem("kiosk_mode") === "1";
    const token = localStorage.getItem("token");
    if (kioskActive) {
      setUnlocked(true);
    } else if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const resetStatus = useCallback(() => {
    if (!mountedRef.current) return;
    setStatus(null);
    setCountdown(null);
    if (countdownRef.current) clearInterval(countdownRef.current);
  }, []);

  const setStatusAuto = useCallback((payload) => {
    if (!mountedRef.current) return;
    setStatus(payload);
    setCountdown(5);
    if (countdownRef.current) clearInterval(countdownRef.current);
    let secs = 5;
    countdownRef.current = setInterval(() => {
      secs--;
      if (!mountedRef.current) { clearInterval(countdownRef.current); return; }
      if (secs <= 0) {
        clearInterval(countdownRef.current);
        resetStatus();
      } else {
        setCountdown(secs);
      }
    }, 1000);
  }, [resetStatus]);

  // Agregar esta función dentro del componente KioskPage, antes de sendScan
const refreshKioskToken = useCallback(async () => {
  const refreshToken = localStorage.getItem("kiosk_refresh_token");
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return false;

    const data = await res.json();
    if (!data.token) return false;

    localStorage.setItem("kiosk_token", data.token);
    if (data.refreshToken) {
      localStorage.setItem("kiosk_refresh_token", data.refreshToken);
    }

    return true;
  } catch {
    return false;
  }
}, []);

  const sendScan = useCallback(async (token) => {
  const value = String(token || "").trim();
  if (!value) return;
  if (sendingRef.current) return;
  sendingRef.current = true;
  if (mountedRef.current) { setSending(true); setStatus(null); }

  const now = Date.now();
  if (value === lastTokenRef.current && now - lastTsRef.current < 2000) {
    sendingRef.current = false;
    if (mountedRef.current) setSending(false);
    return;
  }
  lastTokenRef.current = value;
  lastTsRef.current = now;

  const doRequest = () => apiClient.post(
    "/checkin",
    { qrToken: value, mode: "auto" },
    { headers: { Authorization: `Bearer ${localStorage.getItem("kiosk_token")}` } }
  );

  try {
    let res;
    try {
      res = await doRequest();
    } catch (firstErr) {
      // ✅ Si expiró el token, intentar refresh y reintentar
      if (firstErr?.response?.status === 401) {
        const refreshed = await refreshKioskToken();
        if (!refreshed) {
          setStatusAuto({
            type: "error",
            title: "❌ SESIÓN EXPIRADA",
            extraMsg: "Recarga la página y vuelve a activar el kiosco.",
          });
          beep({ times: 2, frequency: 220, duration: 0.14 });
          return;
        }
        // Reintento con nuevo token
        res = await doRequest();
      } else {
        throw firstErr; // cualquier otro error sigue al catch externo
      }
    }

    const data = res.data;
    const daysLeft = data?.daysLeft != null ? Number(data.daysLeft) : null;
    const expiringSoon = daysLeft !== null && !Number.isNaN(daysLeft) && daysLeft >= 0 && daysLeft <= 3;
    const type = expiringSoon ? "warning" : "ok";

    setStatusAuto({
      type,
      title: data.type === "exit"
        ? "✅ SALIDA REGISTRADA"
        : expiringSoon
        ? "⚠️ ACCESO PERMITIDO — MEMBRESÍA POR VENCER"
        : "✅ ENTRADA REGISTRADA",
      member: data.member || null,
      daysLeft,
      endDate: data.membershipEndDate,
      membership: data.membership,
    });

    beep({ times: 1, frequency: type === "ok" ? 880 : 740 });

  } catch (err) {
    const code = err?.response?.data?.error;

    // ─── Fallback a staff checkin ──────────────────────────────
    if (code === "member_not_found_or_inactive") {
      try {
        const staffRes = await apiClient.post("/staff/checkin",
          { qrToken: value },
          { headers: { Authorization: `Bearer ${localStorage.getItem("kiosk_token")}` }}
        );
        const staffType = staffRes.data?.type;
        setStatusAuto({
          type: "ok",
          title: staffType === "exit" ? "✅ STAFF — SALIDA REGISTRADA" : "✅ STAFF — ENTRADA REGISTRADA",
          member: null,
        });
        beep({ times: 1, frequency: 880 });
        return;
      } catch (staffErr) {
        const staffCode = staffErr?.response?.data?.error;
        if (staffCode === "too_soon_for_exit") {
          const mins = staffErr?.response?.data?.minutesSinceEntry;
          setStatusAuto({
            type: "info",
            title: "✅ ENTRADA YA REGISTRADA",
            member: null,
            extraMsg: `Espera 5 minutos para registrar salida${mins ? ` (llevas ${mins} min)` : ""}.`,
          });
          beep({ times: 1, frequency: 520 });
        } else if (staffCode === "already_checked_in_today") {
          setStatusAuto({ type: "info", title: "ℹ️ STAFF YA REGISTRADO HOY", member: null });
          beep({ times: 1, frequency: 520 });
        } else {
          setStatusAuto({ type: "error", title: "❌ STAFF NO VÁLIDO", member: null });
          beep({ times: 1, frequency: 220, duration: 0.14 });
        }
        return;
      }
    }

    if (code === "too_soon_for_exit") {
      const secs = err?.response?.data?.secondsSinceEntry || "";
      const mins = err?.response?.data?.minMinutes || 2;
      setStatusAuto({
        type: "info",
        title: "✅ ENTRADA YA REGISTRADA",
        member: null,
        extraMsg: `Espera ${mins} min para registrar salida${secs ? ` (entraste hace ${secs}s)` : ""}.`,
      });
      beep({ times: 1, frequency: 520 });
      return;
    }

    const errorMap = {
      already_checked_in_today: { title: "ℹ️ YA REGISTRADO HOY", type: "info" },
      already_checked_out_today: { title: "ℹ️ SALIDA YA REGISTRADA", type: "info" },
      no_active_membership: { title: "❌ SIN MEMBRESÍA ACTIVA", type: "error" },
      no_remaining_sessions: { title: "❌ SIN SESIONES", type: "error" },
    };
    const errData = errorMap[code] || { title: "❌ ERROR", type: "error" };
    setStatusAuto({ ...errData, member: null });
    beep({ times: 1, frequency: errData.type === "error" ? 220 : 520, duration: 0.14 });

  } finally {
    sendingRef.current = false;
    if (mountedRef.current) setSending(false);
  }
}, [setStatusAuto, refreshKioskToken]);

  const handleCameraScan = useCallback((results) => {
    if (!results?.length) return;
    const value = results[0]?.rawValue;
    if (value) sendScan(value);
  }, [sendScan]);

  useHardwareQrKeyboard({ enabled: unlocked && !sending, onToken: sendScan });

  const handleManualSubmit = () => {
    if (!manualToken.trim()) return;
    sendScan(manualToken.trim());
    setManualToken("");
  };

  // ─── Pantalla de desbloqueo ───────────────────────────────────
  if (!unlocked) {
    return (
      <div style={{
        minHeight: "100vh", display: "grid", placeItems: "center",
        background: "#020617",
      }}>
        <PinModal
          title="PIN para activar modo kiosco"
          onSuccess={() => {
            const currentToken = localStorage.getItem("token");
            const currentRefresh = localStorage.getItem("refreshToken"); // ← nuevo
            if (currentToken) localStorage.setItem("kiosk_token", currentToken);
            if (currentRefresh) localStorage.setItem("kiosk_refresh_token", currentRefresh); // ← nuevo
            localStorage.setItem("kiosk_mode", "1");
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("refreshToken");
            setUnlocked(true);
            }}
          onCancel={() => navigate(-1)}
        />
      </div>
    );
  }

  const panelBg = status?.type === "ok" ? "rgba(16,185,129,0.15)"
    : status?.type === "warning" ? "rgba(245,158,11,0.15)"
    : status?.type === "info" ? "rgba(59,130,246,0.15)"
    : "rgba(239,68,68,0.15)";

  const panelColor = status?.type === "ok" ? "#bbf7d0"
    : status?.type === "warning" ? "#fde68a"
    : status?.type === "info" ? "#bfdbfe"
    : "#fecaca";

  const panelBorder = status?.type === "ok" ? "rgba(34,197,94,0.4)"
    : status?.type === "warning" ? "rgba(245,158,11,0.4)"
    : status?.type === "info" ? "rgba(59,130,246,0.4)"
    : "rgba(239,68,68,0.4)";

  return (
    <div style={{
      minHeight: "100vh", background: "#020617",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: 24, position: "relative",
    }}>

      {/* Botón salir */}
      <button
        onClick={() => setShowExitPin(true)}
        style={{
          position: "fixed", top: 16, right: 16, zIndex: 50,
          background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 10, color: "#6b7280", cursor: "pointer",
          padding: "8px 14px", fontSize: 12, fontWeight: 600,
        }}
      >
        ⚙️ Salir
      </button>

      {/* Logo y título */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <img src={zoshiaLogo} alt="Logo" style={{ width: 56, height: 56, objectFit: "contain", marginBottom: 12 }} />
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: "#f9fafb" }}>
          Bienvenido
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 14, color: "#6b7280" }}>
          Escanea tu código QR para registrar tu asistencia
        </p>
      </div>

      {/* Scanner */}
      <div style={{
        width: "min(400px, 90vw)", borderRadius: 20,
        overflow: "hidden", border: "2px solid rgba(34,197,94,0.3)",
        boxShadow: "0 0 40px rgba(34,197,94,0.1)",
        marginBottom: 16,
      }}>
        <Scanner
          onScan={handleCameraScan}
          scanDelay={800}
          paused={sending}
          components={{ audio: false, torch: false }}
          styles={{
            container: { width: "100%" },
            video: { width: "100%" },
          }}
        />
      </div>

      {/* Input manual */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, width: "min(400px, 90vw)" }}>
        <input
          value={manualToken}
          onChange={e => setManualToken(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleManualSubmit()}
          placeholder="O ingresa tu número de teléfono..."
          style={{ flex: 1, borderRadius: 10, padding: "10px 14px", fontSize: 14 }}
        />
        <button
          onClick={handleManualSubmit}
          disabled={!manualToken.trim() || sending}
          className="primary-btn"
          style={{ padding: "10px 16px", borderRadius: 10 }}
        >
          →
        </button>
      </div>

      {/* Panel de resultado */}
      {status && (
        <div style={{
          width: "min(400px, 90vw)", padding: 20, borderRadius: 16,
          background: panelBg, border: `1px solid ${panelBorder}`,
          color: panelColor, textAlign: "center",
          animation: "checkin-pop 0.2s ease-out",
        }}>
          <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 0.5, marginBottom: 8 }}>
            {status.title}
          </div>

          {status.extraMsg && (
            <div style={{ fontSize: 13, marginBottom: 8, color: "rgba(255,255,255,0.75)" }}>
              {status.extraMsg}
            </div>
          )}

          {status.member?.fullName && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 8 }}>
              {status.member.photoUrl ? (
                <img src={resolvePhotoUrl(status.member.photoUrl)} alt=""
                  style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(255,255,255,0.2)" }} />
              ) : (
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", display: "grid", placeItems: "center", fontSize: 18, fontWeight: 900, color: "#86efac" }}>
                  {status.member.fullName[0].toUpperCase()}
                </div>
              )}
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#f9fafb" }}>{status.member.fullName}</div>
                {status.membership && <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{status.membership}</div>}
              </div>
            </div>
          )}

          {status.daysLeft !== null && status.daysLeft !== undefined && (
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", marginBottom: 4 }}>
              Faltan <strong>{status.daysLeft}</strong> día(s)
            </div>
          )}

          {countdown !== null && (
            <div style={{ marginTop: 10, fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              Volviendo en {countdown}s...
            </div>
          )}
        </div>
      )}

      {sending && (
        <div style={{ marginTop: 12, fontSize: 13, color: "#6b7280" }}>
          Verificando...
        </div>
      )}

      {/* Modal salir */}
      {showExitPin && (
        <PinModal
          title="PIN para salir del kiosco"
          onSuccess={() => {
            localStorage.removeItem("kiosk_mode");
            localStorage.removeItem("kiosk_token");
            localStorage.removeItem("kiosk_refresh_token"); // ← nuevo
            if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
            navigate("/login");
            }}
          onCancel={() => setShowExitPin(false)}
        />
      )}
    </div>
  );
}