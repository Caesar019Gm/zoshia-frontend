// src/hooks/useHardwareQrKeyboard.js
import { useEffect, useRef } from "react";

function isEditableTarget(target) {
  if (!target) return false;
  const el = target;
  const tag = (el.tagName || "").toLowerCase();
  return tag === "input" || tag === "textarea" || el.isContentEditable === true;
}

const UUID_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

// Normaliza el “guion raro” y limpia basura.
// OJO: no “corrige” letras; solo normaliza separadores y filtra caracteres.
function normalizeCandidate(str) {
  return String(str || "")
    .trim()
    .replace(/['’`]/g, "-") // algunos lectores mandan apóstrofe por guion
    .replace(/[–—]/g, "-")  // dashes unicode
    .replace(/[^0-9a-fA-F-]/g, ""); // limpia todo lo demás
}

export function useHardwareQrKeyboard({ onToken, enabled = true }) {
  const buffer = useRef("");
  const lastAt = useRef(0);
  const timer = useRef(null);
  const isScanning = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const clearTimer = () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };

    const reset = () => {
      buffer.current = "";
      lastAt.current = 0;
      isScanning.current = false;
      clearTimer();
    };

    const emitToken = (forcedRaw) => {
      const raw = forcedRaw ?? buffer.current ?? "";
      const cleaned = normalizeCandidate(raw);

      reset();

      if (!cleaned) return;

      const m = cleaned.match(UUID_RE);
      onToken(m ? m[0] : cleaned);
    };

    const scheduleFlush = () => {
      clearTimer();
      timer.current = setTimeout(() => {
        const cleaned = normalizeCandidate(buffer.current);
        // Si parece token “real”, emite. Si es muy corto, descarta.
        if (cleaned.length >= 8) emitToken(cleaned);
        else reset();
      }, 250); // un poco más agresivo que 350ms, pero estable
    };

    const handleKey = (e) => {
      // Ignora combos
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Solo nos interesan teclas “imprimibles” y fin de scan
      const isEndKey =
        e.key === "Enter" || e.key === "Tab" || e.code === "NumpadEnter";

      // DEBUG opcional
      // if (e.key.length === 1 || isEndKey) console.log("[HID KEY]", e.key, e.code);

      // Si ya detectamos scanning, bloquea inputs
      if (isScanning.current) {
        e.preventDefault();
        e.stopPropagation();
      }

      if (isEndKey) {
        if (buffer.current.length) {
          e.preventDefault();
          e.stopPropagation();
          emitToken();
        } else {
          reset();
        }
        return;
      }

      // Caracter imprimible
      if (e.key.length !== 1) return;

      const now = Date.now();
      const delta = lastAt.current ? now - lastAt.current : 0;

      // Si hubo pausa grande, empezamos token nuevo
      if (lastAt.current && delta > 250) buffer.current = "";

      // Acumula
      buffer.current += e.key;
      lastAt.current = now;

      // Detecta “scanner mode” temprano
      // (teclas muy rápidas + ya hay algo de longitud)
      if (!isScanning.current && delta > 0 && delta < 45 && buffer.current.length >= 3) {
        isScanning.current = true;

        // Si estaba en un input, lo bloquea desde ya
        if (isEditableTarget(e.target)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }

      // 🔥 Paso pro: si ya hay un UUID completo, dispara inmediato
      const normalized = normalizeCandidate(buffer.current);
      const m = normalized.match(UUID_RE);
      if (m) {
        // forzamos exactamente el UUID y emitimos ya
        buffer.current = m[0];
        emitToken(m[0]);
        return;
      }

      // Fallback: flush por timeout
      scheduleFlush();
    };

    window.addEventListener("keydown", handleKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKey, { capture: true });
      reset();
    };
  }, [onToken, enabled]);
}
