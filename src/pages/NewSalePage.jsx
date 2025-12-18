// src/pages/NewSalePage.jsx
import React, { useState, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import apiClient from "../api/client";

function formatCurrencyMXN(value) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 🔹 Cálculo de cambio (solo visual)
  const change = useMemo(() => {
    const raw = String(cashGiven ?? "").trim();
    if (raw === "") return null;

    const cg = Number(raw);
    if (!Number.isFinite(cg)) return null;
    if (cg < planPriceMXN) return null;

    return (cg - planPriceMXN).toFixed(2);
  }, [planPriceMXN, cashGiven]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!membershipId || !planPriceCents) {
      setError("Faltan datos de la membresía.");
      return;
    }

    // ✅ BLOQUEO: efectivo menor al monto
    if (paymentMethod === "cash") {
      const raw = String(cashGiven ?? "").trim();
      const cg = Number(raw);

      if (raw === "" || !Number.isFinite(cg)) {
        setError("Ingresa el efectivo recibido.");
        return;
      }

      if (cg < planPriceMXN) {
        setError("El efectivo recibido es menor al monto.");
        return;
      }
    }

    try {
      setLoading(true);

      let finalNotes = notes;

if (paymentMethod === "cash") {
  const cg = Number(String(cashGiven ?? "").trim());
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
        membershipId,          // ✅ ID real (backend)
        amountCents: planPriceCents,
        paymentMethod,         // cash | transfer | card
        notes: finalNotes,
      };

      const res = await apiClient.post("/sales", payload);
      const sale = res.data;

      navigate(`/ticket-preview?saleId=${sale.id}`);
    } catch (err) {
      console.error(err);
      setError("No se pudo registrar el pago.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <h1 className="page-title">Registrar pago</h1>
      <p className="page-subtitle">
        Captura el pago de la membresía y genera el ticket.
      </p>

      {error && <p style={{ color: "salmon", marginTop: 8 }}>{error}</p>}

      <form
        onSubmit={handleSubmit}
        className="card"
        style={{ maxWidth: 480, marginTop: 16 }}
      >
        <div className="form-grid" style={{ gridTemplateColumns: "1fr" }}>
          {/* ✅ SOLO nombre de la membresía */}
          <label>
            Membresia
            <input value={planNameParam || "—"} readOnly disabled />
          </label>

          <label>
            Monto (MXN)
            <input value={planPriceMXN.toFixed(2)} readOnly disabled />
          </label>

          <label>
            Metodo de pago
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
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
                  type="number"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value)}
                  min={planPriceMXN}
                  step="0.01"
                />
              </label>

              <div>
                <p style={{ fontWeight: "bold" }}>
                  Cambio:{" "}
                  {change !== null ? formatCurrencyMXN(Number(change)) : "—"}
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

        <button
          type="submit"
          className="primary-btn"
          style={{ marginTop: 16 }}
          disabled={loading}
        >
          {loading ? "Guardando..." : "Registrar pago"}
        </button>
      </form>
    </div>
  );
}

export default NewSalePage;
