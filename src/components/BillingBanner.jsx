// src/components/BillingBanner.jsx
import React, { useState } from "react";
import apiClient from "../api/client";

const PAID_PLANS = new Set(["basic", "pro", "premium"]);

function BillingBanner({ status }) {
  if (!status) return null;

  const { isActive, planName, trialEndsAt, trialExpired } = status;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isTrialPlan = typeof planName === "string" && planName.startsWith("trial");
  const isPaidPlan = PAID_PLANS.has(planName); // ✅ starter NO entra aquí

  const startCheckout = async (plan) => {
    try {
      setLoading(true);
      setError("");
      const res = await apiClient.post("/billing/checkout", { plan });

      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }
      setError("No se recibió la URL de pago.");
    } catch (err) {
      console.error(err);
      setError("Error al conectar con el sistema de pagos.");
    } finally {
      setLoading(false);
    }
  };

  const managePlan = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await apiClient.post("/billing/manage");

      if (res.data?.action === "portal" && res.data.url) {
        window.location.href = res.data.url;
        return;
      }

      if (res.data?.action === "checkout_required") {
        window.location.href = "/billing";
        return;
      }

      setError("Respuesta inesperada del servidor.");
    } catch (err) {
      console.error(err);
      setError("No se pudo administrar la suscripción.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Caso 1: plan pagado real (basic/pro/premium) => mostrar info + MIGRAR (portal)
  if (isActive && isPaidPlan && !trialExpired && !isTrialPlan) {
    return (
      <div className="billing-banner billing-banner--ok">
        <p className="page-subtitle" style={{ marginBottom: 10 }}>
          Tu gimnasio está <strong>activo</strong> con el plan{" "}
          <strong>{planName}</strong>.
        </p>

        <div className="billing-banner__buttons">
          <button disabled={loading} onClick={managePlan} className="secondary-btn">
            Administrar plan (Migrar)
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </div>
    );
  }

  // ✅ Caso 2: trial activo => elegir plan (Checkout)
  if (!trialExpired && (trialEndsAt || isTrialPlan)) {
    return (
      <div className="billing-banner billing-banner--trial">
        <p>
          Tienes un periodo de prueba activo hasta{" "}
          <strong>{new Date(trialEndsAt).toLocaleDateString("es-MX")}</strong>.
        </p>

        <p>Elige un plan para que tu acceso no se interrumpa:</p>

        <div className="billing-banner__buttons">
          <button disabled={loading} onClick={() => startCheckout("basic")}>
            {loading ? "Procesando…" : "Básico"}
          </button>
          <button disabled={loading} onClick={() => startCheckout("pro")}>
            {loading ? "Procesando…" : "Pro"}
          </button>
          <button disabled={loading} onClick={() => startCheckout("premium")}>
            {loading ? "Procesando…" : "Premium"}
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </div>
    );
  }

  // ✅ Caso 3: starter o sin plan => mostrar CTA + botón “Administrar plan”
  // (admin abre /billing/manage -> como no hay subs, te manda a /billing)
  return (
    <div className="billing-banner billing-banner--danger">
      <p>
        Tu plan actual es <strong>{planName || "sin plan"}</strong>. Para
        continuar con acceso completo, activa una suscripción.
      </p>

      <div className="billing-banner__buttons">
        <button disabled={loading} onClick={() => startCheckout("basic")}>
          {loading ? "Procesando…" : "Básico"}
        </button>
        <button disabled={loading} onClick={() => startCheckout("pro")}>
          {loading ? "Procesando…" : "Pro"}
        </button>
        <button disabled={loading} onClick={() => startCheckout("premium")}>
          {loading ? "Procesando…" : "Premium"}
        </button>

        <button disabled={loading} onClick={managePlan} className="secondary-btn">
          Administrar plan (Migrar)
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}
    </div>
  );
}

export default BillingBanner;
