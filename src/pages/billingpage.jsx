// src/pages/BillingPage.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// ✅ DESPUÉS (correcto)
const PLANS = [
  { key: "basic", label: "Básico", price: 249, tagline: "Ideal para empezar" },
  { key: "pro", label: "Pro", price: 499, tagline: "Exporta Excel + features pro" },
  { key: "premium", label: "Premium", price: 699, tagline: "Sin límites + todo" },
];

export default function BillingPage() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payingPlan, setPayingPlan] = useState(null);
  const [error, setError] = useState("");

  const currentPlan = status?.plan || null;

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiClient.get("/billing/status");
      setStatus(res.data);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar el estado de tu plan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOwner) loadStatus();
  }, [isOwner, loadStatus]);

  const handleCheckout = async (plan) => {
    try {
      setPayingPlan(plan);
      setError("");

      const res = await apiClient.post("/billing/checkout", { plan });

      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }
      setError("No se recibió la URL de pago.");
    } catch (err) {
      console.error(err);
      const msg = err?.response?.data?.error || "Ocurrió un error creando la sesión de pago.";
      setError(msg);
    } finally {
      setPayingPlan(null);
    }
  };

  // ✅ Admin: si hay subs -> portal, si no -> te quedas aquí (checkout_required)
  const handleManage = async () => {
    try {
      setError("");
      const res = await apiClient.post("/billing/manage");

      if (res.data?.action === "portal" && res.data.url) {
        window.location.href = res.data.url;
        return;
      }

      if (res.data?.action === "checkout_required") {
        // ya estás en /billing, solo informa
        setError("Aún no tienes una suscripción activa. Elige un plan para activarla.");
        return;
      }

      setError("Respuesta inesperada del servidor.");
    } catch (err) {
      console.error(err);
      setError("No se pudo abrir el portal de Stripe.");
    }
  };

  const headerSubtitle = useMemo(() => {
    if (!status) return "";
    const planText = currentPlan ? currentPlan : "Sin plan";
    return `Tu gimnasio está ${status.isActive ? "activo" : "inactivo"} con el plan ${planText}.`;
  }, [status, currentPlan]);

  if (!isOwner) {
    return (
      <div className="page-wrap">
        <h1 className="page-title">Suscripción</h1>
        <p className="page-subtitle">Solo el Owner puede administrar la suscripción.</p>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <h1 className="page-title">Suscripción</h1>
      <p className="page-subtitle">{headerSubtitle}</p>

      {loading && <div className="card" style={{ marginTop: 16 }}>Cargando estado…</div>}

      {!loading && (
        <>
          {error && (
            <div className="card" style={{ marginTop: 16, border: "1px solid rgba(248,113,113,.35)" }}>
              <div style={{ color: "#fecaca", fontSize: 14 }}>
                <strong>Info:</strong> {error}
              </div>
            </div>
          )}

          <div className="card" style={{ marginTop: 16 }}>
            <h2 style={{ marginTop: 0 }}>Tu plan</h2>

            {status && (
              <div style={{ fontSize: 14, color: "#e5e7eb" }}>
                <p style={{ margin: 0 }}>
                  <strong>Gimnasio:</strong> {status.name}
                </p>
                <p style={{ margin: "6px 0 0" }}>
                  <strong>Plan actual:</strong> {currentPlan || "Sin plan (prueba)"}
                </p>

                {status.trialEndsAt && (
                  <p style={{ margin: "6px 0 0", color: "#9ca3af" }}>
                    <strong>Prueba termina:</strong> {formatDate(status.trialEndsAt)}
                  </p>
                )}
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <button className="secondary-btn" onClick={handleManage} disabled={!!payingPlan}>
                Administrar suscripción (Migrar)
              </button>
            </div>
          </div>

          <div
            className="card"
            style={{
              marginTop: 16,
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            }}
          >
            {PLANS.map((p) => {
              const isCurrent = currentPlan === p.key;
              const isPayingThis = payingPlan === p.key;

              return (
                <div
                  key={p.key}
                  style={{
                    border: "1px solid rgba(148,163,184,.22)",
                    borderRadius: 16,
                    padding: 14,
                    background: "rgba(15,23,42,.55)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{p.label}</div>
                      <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>{p.tagline}</div>
                    </div>

                    {isCurrent && (
                      <span className="excel-badge" style={{ height: "fit-content" }}>
                        ACTUAL
                      </span>
                    )}
                  </div>

                  <div style={{ marginTop: 10, fontSize: 20, fontWeight: 800 }}>
                    ${p.price} <span style={{ fontSize: 12, color: "#9ca3af" }}>MXN / mes</span>
                  </div>

                  <button
                    className={isCurrent ? "secondary-btn" : "excel-btn"}
                    style={{ width: "100%", marginTop: 12, justifyContent: "center" }}
                    disabled={!!payingPlan || isCurrent}
                    onClick={() => handleCheckout(p.key)}
                    title={isCurrent ? "Ya estás en este plan" : "Ir a Stripe Checkout"}
                  >
                    {isCurrent ? "Plan actual" : isPayingThis ? "Redirigiendo a Stripe…" : "Elegir plan"}
                  </button>
                </div>
              );
            })}
          </div>

          {payingPlan && <div className="card" style={{ marginTop: 16 }}>Redirigiendo a Stripe…</div>}
        </>
      )}
    </div>
  );
}
