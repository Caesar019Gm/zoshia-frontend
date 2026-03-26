// src/components/OnboardingTour.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const STORAGE_KEY = "zoshia_onboarding_completed";
const STORAGE_STEP_KEY = "zoshia_onboarding_step";

const STEPS = [
  {
    id: "welcome",
    emoji: "👋",
    title: "¡Bienvenido a Zoshia Tech!",
    description:
      "Tu sistema de gestión está listo. En menos de 5 minutos tendrás todo configurado para empezar a operar.",
    cta: "Empezar →",
    action: null,
    tip: null,
  },
  {
    id: "plan",
    emoji: "📋",
    title: "Crea tu primer plan",
    description:
      "Los planes definen el precio y duración de las membresías que ofreces. Por ejemplo: Mensual ($500 MXN · 30 días).",
    cta: "Ir a Planes →",
    action: "/plans",
    tip: "💡 Puedes crear varios planes: mensual, trimestral, por sesiones, etc.",
  },
  {
    id: "member",
    emoji: "👥",
    title: "Agrega tu primer miembro",
    description:
      "Registra a tus clientes con nombre, teléfono y email. El sistema genera automáticamente su código QR único.",
    cta: "Ir a Miembros →",
    action: "/members",
    tip: "💡 Cada miembro recibe un QR personal para escanear en recepción.",
  },
  {
    id: "payment",
    emoji: "💳",
    title: "Registra un pago",
    description:
      "Asigna una membresía a tu miembro y registra el cobro. Puedes cobrar en efectivo, transferencia o tarjeta.",
    cta: "Ver Miembros →",
    action: "/members",
    tip: "💡 Al registrar el pago se genera un ticket térmico automáticamente.",
  },
  {
    id: "qr",
    emoji: "📱",
    title: "Prueba el scanner QR",
    description:
      "Abre el scanner, escanea el QR de tu miembro y el sistema registra la entrada al instante. Compatible con cámara y lector físico.",
    cta: "Ir al Scanner →",
    action: "/scan-checkin",
    tip: "💡 El scanner funciona con cualquier lector HID USB — no necesitas cámara.",
  },
];

export default function OnboardingTour() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem(STORAGE_KEY);
    if (completed) return;

    const savedStep = Number(localStorage.getItem(STORAGE_STEP_KEY) || 0);
    setStep(savedStep);

    // Pequeño delay para que no aparezca en el mismo instante que el dashboard
    const timer = setTimeout(() => setVisible(true), 800);
    return () => clearTimeout(timer);
  }, []);

  const saveStep = (s) => {
    setStep(s);
    localStorage.setItem(STORAGE_STEP_KEY, String(s));
  };

  const handleClose = () => {
    setClosing(true);
    setTimeout(() => {
      setVisible(false);
      setClosing(false);
      localStorage.setItem(STORAGE_KEY, "true");
      localStorage.removeItem(STORAGE_STEP_KEY);
    }, 200);
  };

  const handleNext = () => {
    const current = STEPS[step];

    if (current.action) {
      navigate(current.action);
    }

    if (step < STEPS.length - 1) {
      saveStep(step + 1);
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    if (step > 0) saveStep(step - 1);
  };

  const handleSkip = () => handleClose();

  if (!visible) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <>
      {/* Overlay */}
      <div
        onClick={handleSkip}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.75)",
          zIndex: 10000,
          backdropFilter: "blur(4px)",
          opacity: closing ? 0 : 1,
          transition: "opacity 0.2s ease",
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: closing
            ? "translate(-50%, -48%) scale(0.97)"
            : "translate(-50%, -50%) scale(1)",
          zIndex: 10001,
          width: "min(520px, 94vw)",
          background: "rgba(2,6,23,0.98)",
          border: "1px solid rgba(148,163,184,0.25)",
          borderRadius: 20,
          boxShadow: "0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(34,197,94,0.1)",
          overflow: "hidden",
          opacity: closing ? 0 : 1,
          transition: "all 0.2s ease",
        }}
      >
        {/* Progress bar */}
        <div style={{ height: 3, background: "rgba(255,255,255,0.06)" }}>
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: "linear-gradient(90deg, #22c55e, #16a34a)",
              transition: "width 0.3s ease",
            }}
          />
        </div>

        {/* Header */}
        <div style={{
          padding: "20px 24px 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 600 }}>
            Paso {step + 1} de {STEPS.length}
          </div>
          <button
            onClick={handleSkip}
            style={{
              background: "transparent", border: "none",
              color: "#6b7280", cursor: "pointer",
              fontSize: 18, padding: 4, lineHeight: 1,
            }}
            title="Saltar tour"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: "24px 28px" }}>
          {/* Emoji + título */}
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 56, marginBottom: 12, lineHeight: 1 }}>
              {current.emoji}
            </div>
            <h2 style={{
              margin: 0, fontSize: 22, fontWeight: 900,
              color: "#e5e7eb", lineHeight: 1.2,
            }}>
              {current.title}
            </h2>
          </div>

          {/* Descripción */}
          <p style={{
            margin: "0 0 20px", fontSize: 15,
            color: "#9ca3af", lineHeight: 1.7,
            textAlign: "center",
          }}>
            {current.description}
          </p>

          {/* Tip */}
          {current.tip && (
            <div style={{
              background: "rgba(34,197,94,0.08)",
              border: "1px solid rgba(34,197,94,0.2)",
              borderRadius: 12, padding: "12px 14px",
              marginBottom: 20,
              fontSize: 13, color: "#86efac", lineHeight: 1.5,
            }}>
              {current.tip}
            </div>
          )}

          {/* Dots indicator */}
          <div style={{
            display: "flex", justifyContent: "center",
            gap: 8, marginBottom: 24,
          }}>
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => saveStep(i)}
                style={{
                  width: i === step ? 20 : 8,
                  height: 8,
                  borderRadius: 999,
                  background: i === step
                    ? "#22c55e"
                    : i < step
                    ? "rgba(34,197,94,0.4)"
                    : "rgba(255,255,255,0.12)",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  transition: "all 0.2s ease",
                }}
              />
            ))}
          </div>

          {/* Botones */}
          <div style={{ display: "flex", gap: 10 }}>
            {step > 0 && (
              <button
                onClick={handlePrev}
                style={{
                  flex: 1, padding: "11px", borderRadius: 12,
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#e5e7eb", fontWeight: 700,
                  cursor: "pointer", fontSize: 14,
                }}
              >
                ← Anterior
              </button>
            )}

            <button
              onClick={handleNext}
              style={{
                flex: 2, padding: "11px", borderRadius: 12,
                border: "none",
                background: "linear-gradient(180deg, #22c55e, #16a34a)",
                color: "#022c22", fontWeight: 900,
                cursor: "pointer", fontSize: 15,
                boxShadow: "0 8px 20px rgba(34,197,94,0.25)",
              }}
            >
              {isLast ? "¡Listo, empezar! 🚀" : current.cta}
            </button>
          </div>

          {/* Skip */}
          {!isLast && (
            <div style={{ textAlign: "center", marginTop: 12 }}>
              <button
                onClick={handleSkip}
                style={{
                  background: "transparent", border: "none",
                  color: "#6b7280", cursor: "pointer",
                  fontSize: 12, textDecoration: "underline",
                }}
              >
                Saltar tour
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}