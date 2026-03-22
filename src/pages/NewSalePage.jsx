// src/pages/NewSalePage.jsx
import React, { useState, useMemo, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import apiClient from "../api/client";
import toast from 'react-hot-toast';

function formatCurrencyMXN(value) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
}

function todayYYYYMMDD() {
  return new Date().toISOString().slice(0, 10);
}

function NewSalePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // 🔹 Datos reales (internos)
  const membershipIdParam = searchParams.get("membershipId") || "";
  const amountCentsParam = searchParams.get("amountCents") || "0";

  // 🔹 Datos solo para UI (maquillaje)
  const planNameParam = searchParams.get("planName") || "";

  const membershipId = Number(membershipIdParam);
  const planPriceCents = Number(amountCentsParam);
  const planPriceMXN = planPriceCents / 100;

  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashGiven, setCashGiven] = useState("");
  const [notes, setNotes] = useState("");

  const idemKeyRef = useRef(
  (crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).toString()
);


  // ✅ NUEVO: fecha efectiva del pago (YYYY-MM-DD)
  const paidAtParam = searchParams.get("paidAt") || "";
const [paidAt, setPaidAt] = useState(paidAtParam);


  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 🔹 Cálculo de cambio (solo visual)
  const change = useMemo(() => {
    const raw = String(cashGiven ?? "").trim();
    if (raw === "") return null;

    const cg = Number(raw.replace(/,/g, ""));
    if (!Number.isFinite(cg)) return null;
    if (cg < planPriceMXN) return null;

    return (cg - planPriceMXN).toFixed(2);
  }, [planPriceMXN, cashGiven]);

  const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");

  if (!membershipId || !planPriceCents) {
    toast.error("Faltan datos de la membresía.");
    return;
  }

  if (paidAt) {
    const d = new Date(paidAt);
    if (Number.isNaN(d.getTime())) {
      toast.error("La fecha del pago no es válida.");
      return;
    }
    if (paidAt > todayYYYYMMDD()) {
      toast.error("No puedes registrar pagos con fecha futura.");
      return;
    }
  }

  if (paymentMethod === "cash") {
    const raw = String(cashGiven ?? "").trim();
    const cg = Number(raw.replace(/,/g, ""));

    if (raw === "" || !Number.isFinite(cg)) {
      toast.error("Ingresa el efectivo recibido.");
      return;
    }

    if (cg < planPriceMXN) {
      toast.error("El efectivo recibido es menor al monto.");
      return;
    }
  }

  const toastId = toast.loading("Registrando pago...");

  try {
    setLoading(true);

    let finalNotes = notes;

    if (paymentMethod === "cash") {
      const cg = Number(String(cashGiven ?? "").trim().replace(/,/g, ""));
      if (Number.isFinite(cg)) {
        const extraCash = `Efectivo recibido: $${cg.toFixed(2)} MXN`;
        finalNotes = finalNotes ? `${finalNotes} | ${extraCash}` : extraCash;
      }
      if (change !== null) {
        const extraChange = `Cambio entregado: $${change} MXN`;
        finalNotes = finalNotes ? `${finalNotes} | ${extraChange}` : extraChange;
      }
    }

    const payload = {
      membershipId,
      amountCents: planPriceCents,
      paymentMethod,
      notes: finalNotes,
      paidAt: paidAt ? paidAt : undefined,
      idempotencyKey: idemKeyRef.current,
    };

    const res = await apiClient.post("/sales", payload);
    const sale = res.data;

    toast.success("¡Pago registrado correctamente!", { id: toastId });
    navigate(`/ticket-preview?saleId=${sale.id}`);
  } catch (err) {
    console.error("POST /sales failed:", err);

    const status = err?.response?.status;
    const data = err?.response?.data;

    let msg = "No se pudo registrar el pago.";
    if (data?.message) msg = data.message;
    else if (data?.error) msg = `Error: ${data.error}`;

   toast.error(msg, { id: toastId });
    setError(msg);
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="page-content">
      <h1 className="page-title">Registrar pago</h1>
      <p className="page-subtitle">Captura el pago de la membresía y genera el ticket.</p>

      {error && <p style={{ color: "salmon", marginTop: 8 }}>{error}</p>}

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 480, marginTop: 16 }}>
        <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
          {/* ✅ SOLO nombre de la membresía */}
          <label>
            Membresía
            <input value={planNameParam || "—"} readOnly disabled />
          </label>

          <label>
            Monto (MXN)
            <input value={planPriceMXN.toFixed(2)} readOnly disabled />
          </label>

          <label>
          Fecha del pago (opcional)
          <input
            type="date"
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            max={todayYYYYMMDD()}
          />
        </label>

          

    

          <label>
            Método de pago
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="cash">Efectivo</option>
              <option value="transfer">Transferencia</option>
              <option value="card">Tarjeta</option>
            </select>
          </label>

          {paymentMethod === "cash" && (
            <>
              <label>
                Efectivo recibido
                <input
                  type="text"
                  inputMode="decimal"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value)}
                  placeholder="Ej. 2000"
                />
              </label>

              <div>
                <p style={{ fontWeight: "bold" }}>
                  Cambio: {change !== null ? formatCurrencyMXN(Number(change)) : "—"}
                </p>
                <p style={{ fontSize: 11, color: "#6b7280" }}>
                  Este cálculo es solo de ayuda visual; no afecta los reportes.
                </p>
              </div>
            </>
          )}

          <label>
            Notas (opcional)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Ej. Mensualidad, promo, inscripción, etc."
            />
          </label>
        </div>

        <button type="submit" className="primary-btn" style={{ marginTop: 16 }} disabled={loading}>
          {loading ? "Guardando..." : "Registrar pago"}
        </button>
        
      </form>
    </div>
  );
}

export default NewSalePage;
