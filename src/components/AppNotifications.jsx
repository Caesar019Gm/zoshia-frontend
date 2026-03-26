// src/components/AppNotifications.jsx
import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";

export default function AppNotifications() {
  const [expiring, setExpiring] = useState([]);
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiClient.get("/dashboard/expiring-memberships");
      setExpiring(res.data || []);
    } catch {
      // silencioso — no es crítico
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || dismissed || expiring.length === 0) return null;

  const urgent = expiring.filter((m) => m.days_left <= 1);
  const warning = expiring.filter((m) => m.days_left > 1 && m.days_left <= 3);

  return (
    <div style={{
      margin: "0 0 16px",
      padding: 16,
      borderRadius: 14,
      border: "1px solid rgba(251,191,36,0.3)",
      background: "rgba(251,191,36,0.06)",
      position: "relative",
    }}>
      {/* Botón cerrar */}
      <button
        onClick={() => setDismissed(true)}
        style={{
          position: "absolute", top: 12, right: 12,
          background: "transparent", border: "none",
          color: "#9ca3af", cursor: "pointer", fontSize: 16, padding: 4,
        }}
        title="Cerrar"
      >
        ✕
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={{ fontSize: 20 }}>⚠️</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#fde68a" }}>
            {expiring.length} membresía{expiring.length !== 1 ? "s" : ""} por vencer
          </div>
          <div style={{ fontSize: 12, color: "#9ca3af" }}>
            {urgent.length > 0 && `${urgent.length} vence${urgent.length !== 1 ? "n" : ""} hoy · `}
            {warning.length > 0 && `${warning.length} vence${warning.length !== 1 ? "n" : ""} en 2-3 días`}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {expiring.slice(0, 4).map((m) => (
          <Link
            key={m.member_id}
            to={`/members/${m.member_id}`}
            style={{ textDecoration: "none" }}
          >
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 10px", borderRadius: 10,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.06)",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}
            onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#e5e7eb" }}>
                  {m.member_name}
                </div>
                <div style={{ fontSize: 11, color: "#9ca3af" }}>
                  {m.member_code} · {m.plan_name}
                </div>
              </div>
              <div style={{
                fontSize: 13, fontWeight: 800,
                color: m.days_left === 0 ? "#fca5a5" : m.days_left <= 1 ? "#fca5a5" : "#fde68a",
              }}>
                {m.days_left === 0 ? "¡Hoy!" : `${m.days_left}d`}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {expiring.length > 4 && (
        <div style={{ marginTop: 8, textAlign: "center" }}>
          <Link
            to="/members"
            style={{ fontSize: 12, color: "#22c55e", textDecoration: "none", fontWeight: 600 }}
          >
            Ver los {expiring.length - 4} restantes →
          </Link>
        </div>
      )}
    </div>
  );
}