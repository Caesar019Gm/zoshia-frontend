  // src/pages/ScanCheckinPage.jsx
  import React, { useState, useEffect, useRef, useCallback } from "react";
  import apiClient from "../api/client";
  import { Scanner } from "@yudiel/react-qr-scanner";
  import { useHardwareQrKeyboard } from "../hooks/useHardwareQrKeyboard";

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
    if (Number.isNaN(d.getTime())) return "—";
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
    for (let i = 0; i < times; i++) playOnce(start + i * (duration + gap));
  }

  export default function ScanCheckinPage() {
    const [mode, setMode] = useState("entry");
    const [autoSwitch, setAutoSwitch] = useState(true);

  const switchToEntry = useCallback(() => {
    setMode("entry");
  }, []);

    const mountedRef = useRef(true);
    useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
    // antes de setStatusAuto / setSending:
    const [status, setStatus] = useState(null);
    const [sending, setSending] = useState(false);

    const sendingRef = useRef(false);      // ✅ AQUÍ
    const lastTokenRef = useRef("");
    const lastTsRef = useRef(0);
    const hideTimerRef = useRef(null);

    const AUTO_OK_MS = 6000;
    const AUTO_WARN_MS = 4500;
    const AUTO_ERR_MS = 5500;

    const setStatusAuto = useCallback((payload, ms) => {
    if (!mountedRef.current) return;

    setStatus(payload);

    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);

    hideTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setStatus(null);
    }, ms);
  }, []);


    // ✅ cleanup al desmontar (recomendado)
  useEffect(() => {
    const saved = localStorage.getItem("autoSwitch");
    if (saved !== null) setAutoSwitch(saved === "1");
  }, []);

  // Agrega estos 2 useEffect junto a los de autoSwitch:
useEffect(() => {
  const saved = localStorage.getItem("scanMode");
  if (saved && ["entry", "exit", "auto"].includes(saved)) setMode(saved);
}, []);

useEffect(() => {
  localStorage.setItem("scanMode", mode);
}, [mode]);

  useEffect(() => {
    localStorage.setItem("autoSwitch", autoSwitch ? "1" : "0");
  }, [autoSwitch]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);



    const sendScan = useCallback(
      async (token) => {
        const value = String(token || "").trim();
        if (!value) return;

        // ✅ lock inmediato (evita doble submit por scanner)
        if (sendingRef.current) return;
        sendingRef.current = true;
        if (mountedRef.current) {
        setSending(true);
        setStatus(null);
      }


        // anti-repetición 2s
        const now = Date.now();
        if (value === lastTokenRef.current && now - lastTsRef.current < 2000) {
          sendingRef.current = false;
          if (mountedRef.current) setSending(false);
          return;
        }
        lastTokenRef.current = value;
        lastTsRef.current = now;

      const endpoint = mode === "exit" ? "/checkout" : "/checkin";
      const body = mode === "auto"
        ? { qrToken: value, mode: "auto" }
        : { qrToken: value };

        try {
          const res = await apiClient.post(endpoint, body);
          const data = res.data;
         
          const DUP_MS = 2200;
          if (data?.duplicate) {
  setStatusAuto({
    type: "info",
    title: data.type === "exit" ? "SALIDA YA REGISTRADA" : "ENTRADA YA REGISTRADA",
    message: "Escaneo duplicado (ya estaba registrado).",
  }, DUP_MS);
  beep({ times: 1, frequency: 520 });
  return;
}
          

          if (mode === "exit" || data.type === "exit") {
  setStatusAuto(
    { type: "ok", title: "SALIDA REGISTRADA", member: data.member || null, info: null },
    AUTO_OK_MS
  );
  beep({ times: 1, frequency: 880 });
  if (autoSwitch) {
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      switchToEntry();
    }, 250);
  }
  return;
}


          const daysLeftRaw = data?.daysLeft;
          const daysLeft =
            daysLeftRaw === null || daysLeftRaw === undefined ? null : Number(daysLeftRaw);

          const isExpired = daysLeft !== null && !Number.isNaN(daysLeft) && daysLeft < 0;
          const expiringSoon =
            daysLeft !== null && !Number.isNaN(daysLeft) && daysLeft >= 0 && daysLeft <= 3;

          const type = isExpired ? "error" : expiringSoon ? "warning" : "ok";

          setStatusAuto(
            {
              type,
              title: isExpired
                ? "VENCIDA"
                : expiringSoon
                ? "ACCESO PERMITIDO (POR VENCER)"
                : "ENTRADA REGISTRADA",
              member: data.member || null,
              info: {
                membership: data.membership,
                startDate: data.membershipStartDate,
                endDate: data.membershipEndDate,
                daysLeft: data.daysLeft,
              },
            },
            type === "ok" ? AUTO_OK_MS : type === "warning" ? AUTO_WARN_MS : AUTO_ERR_MS
          );

          if (type === "ok") beep({ times: 1, frequency: 880 });
          else if (type === "warning") beep({ times: 2, frequency: 740 });
          else beep({ times: 1, frequency: 220, duration: 0.14 });
        } catch (err) {
          const code = err?.response?.data?.error;
          const DUP_MS = 2200;

          if (mode === "entry" && code === "already_checked_in_today") {
            setStatusAuto({ type: "info", title: "ENTRADA YA REGISTRADA", message: "Este miembro ya registró entrada hoy." }, DUP_MS);
            beep({ times: 1, frequency: 520 });
          } else if ((mode === "exit" || mode === "auto") && code === "already_checked_out_today") {
  setStatusAuto({ 
    type: "info", 
    title: "SALIDA YA REGISTRADA", 
    message: "Este miembro ya registró entrada y salida hoy." 
  }, DUP_MS);
  beep({ times: 1, frequency: 520 });
            
          } else if (mode === "exit" && code === "no_entry_today") {
            setStatusAuto({ type: "error", title: "SIN ENTRADA HOY", message: "No se puede registrar salida sin una entrada previa hoy." }, AUTO_ERR_MS);
            beep({ times: 1, frequency: 220, duration: 0.14 });
          } else if (code === "no_active_membership") {
            setStatusAuto({ type: "error", title: "SIN MEMBRESÍA ACTIVA", message: "El miembro no tiene una membresía activa." }, AUTO_ERR_MS);
            beep({ times: 1, frequency: 220, duration: 0.14 });
          } else if (code === "no_remaining_sessions") {
            setStatusAuto({ type: "error", title: "SIN SESIONES", message: "Esta membresía ya no tiene sesiones disponibles." }, AUTO_ERR_MS);
            beep({ times: 1, frequency: 220, duration: 0.14 });
          } else if (code === "member_not_found_or_inactive") {
            setStatusAuto({ type: "error", title: "MIEMBRO NO VÁLIDO", message: "Miembro no encontrado o inactivo para este gimnasio." }, AUTO_ERR_MS);
            beep({ times: 1, frequency: 220, duration: 0.14 });
           } else if (code === "too_soon_for_exit") {
  const secs = err?.response?.data?.secondsSinceEntry || "";
  const mins = err?.response?.data?.minMinutes || 2;
  setStatusAuto({
    type: "info",
    title: "ENTRADA YA REGISTRADA",
    message: `Espera ${mins} min para registrar salida${secs ? ` (entraste hace ${secs}s)` : ""}.`,
  }, AUTO_WARN_MS);
  beep({ times: 1, frequency: 520 });
} else {
          setStatusAuto({ type: "error", title: "ERROR", message: "No se pudo registrar el evento desde el QR." }, AUTO_ERR_MS);
          beep({ times: 1, frequency: 220, duration: 0.14 });
        }
          
          
        } finally {
        sendingRef.current = false;
        if (mountedRef.current) setSending(false);
      }
      },
      [mode, autoSwitch, switchToEntry, setStatusAuto]
    );



    // ✅ Lector HID (teclado) -> reusa la misma función
    const onHidToken = useCallback(
      (token) => {
        if (!token) return;
        sendScan(token);
      },
      [sendScan]
    );

    useHardwareQrKeyboard({
      enabled: !sending,
      onToken: onHidToken,
    });

    // ✅ Cámara
    const handleCameraScan = useCallback(
      (results) => {
        if (!results || results.length === 0) return;
        const value = results[0]?.rawValue;
        if (value) sendScan(value);
      },
      [sendScan]
    );

    const panelBg =
    status?.type === "ok"
      ? "rgba(16, 185, 129, 0.12)"
      : status?.type === "warning"
      ? "rgba(245, 158, 11, 0.14)"
      : status?.type === "info"
      ? "rgba(59, 130, 246, 0.14)"
      : "rgba(239, 68, 68, 0.12)";

  const panelColor =
    status?.type === "ok"
      ? "#bbf7d0"
      : status?.type === "warning"
      ? "#fde68a"
      : status?.type === "info"
      ? "#bfdbfe"
      : "#fecaca";


    return (
      <div className="page-wrap">
      <h1 className="page-title">
    {mode === "entry" ? "Entrada" : mode === "exit" ? "Salida" : "⚡ Modo Automático"}
  </h1>
  <p className="page-subtitle">
    {mode === "entry"
      ? "Escanea el QR del miembro para registrar su entrada."
      : mode === "exit"
      ? "Escanea el QR del miembro para registrar su salida."
      : "1er escaneo = Entrada · Freeze 2 min · 2do escaneo = Salida automática"}
  </p>

      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 12 }}>
  <button type="button" onClick={() => setMode("entry")} disabled={sending}
    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.14)",
      background: mode === "entry" ? "rgba(16,185,129,0.18)" : "rgba(255,255,255,0.06)",
      color: "#fff", fontWeight: 800, cursor: sending ? "not-allowed" : "pointer" }}>
    ✅ ENTRADA
  </button>
  <button type="button" onClick={() => setMode("exit")} disabled={sending}
    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.14)",
      background: mode === "exit" ? "rgba(59,130,246,0.18)" : "rgba(255,255,255,0.06)",
      color: "#fff", fontWeight: 800, cursor: sending ? "not-allowed" : "pointer" }}>
    🏁 SALIDA
  </button>
  <button type="button" onClick={() => setMode("auto")} disabled={sending}
    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid rgba(255,255,255,0.14)",
      background: mode === "auto" ? "rgba(245,158,11,0.18)" : "rgba(255,255,255,0.06)",
      color: "#fff", fontWeight: 800, cursor: sending ? "not-allowed" : "pointer" }}>
    ⚡ AUTO
  </button>
</div>

  <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
    <button
      type="button"
      onClick={() => setAutoSwitch((v) => !v)}
      disabled={sending}
      style={{
        padding: "8px 12px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.14)",
        background: autoSwitch ? "rgba(16,185,129,0.18)" : "rgba(255,255,255,0.06)",
        color: "#fff",
        fontWeight: 800,
        cursor: sending ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
      title="Si está activo, después de registrar SALIDA vuelve automáticamente a ENTRADA."
    >
      <span style={{ opacity: 0.9 }}>Auto-switch</span>
      <span style={{ opacity: 0.9 }}>{autoSwitch ? "ON" : "OFF"}</span>
    </button>
  </div>


        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ width: "100%", maxWidth: 480, margin: "0 auto" }}>
            <Scanner
              onScan={handleCameraScan}
              scanDelay={800}
              paused={sending}
              components={{ audio: true, torch: true }}
              styles={{
                container: { width: "100%" },
                video: { borderRadius: 16, width: "100%" },
              }}
            />
          </div>

          {sending && <p style={{ marginTop: 12 }}>Enviando {mode === "entry" ? "entrada" : "salida"}…</p>}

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
      ? "OK"
      : status.type === "warning"
      ? "AVISO"
      : status.type === "info"
      ? "INFO"
      : "ERROR")}

              </div>

              {status.type === "ok" && (
                <div
                  style={{
                    marginTop: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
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

                  <div style={{ lineHeight: 1.15 }}>
                    <div style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}>
                      {status.member?.fullName ? status.member.fullName : "Miembro"}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)" }}>
                      {status.member?.fullName
                        ? "Datos del miembro habilitados"
                        : "Mejora a Premium para ver nombre y foto"}
                    </div>
                  </div>
                </div>
              )}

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
                    {status.info.daysLeft === null || status.info.daysLeft === undefined
                      ? "—"
                      : `${status.info.daysLeft} día(s)`}
                  </div>
                </div>
              )}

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
