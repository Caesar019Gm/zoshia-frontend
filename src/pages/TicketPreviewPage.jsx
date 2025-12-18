// src/pages/TicketPreviewPage.jsx
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import apiClient from "../api/client";

function formatCurrencyMXN(cents) {
  const value = (cents || 0) / 100;
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
}

function formatPaymentMethod(method) {
  switch (method) {
    case "cash":
      return "Efectivo";
    case "transfer":
      return "Transferencia";
    case "card":
      return "Tarjeta";
    default:
      return method || "—";
  }
}

function formatDateTimeMX(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function safeText(v) {
  const s = (v ?? "").toString().trim();
  return s ? s : "—";
}

// Extrae "Efectivo recibido: $500 MXN" desde notes
function extractCashReceived(notes) {
  const text = (notes ?? "").toString();
  const match = text.match(
    /Efectivo recibido:\s*\$?([0-9]+(?:\.[0-9]{1,2})?)\s*MXN/i
  );
  if (!match) return null;

  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;

  // regresamos CENTAVOS
  return Math.round(n * 100);
}

export default function TicketPreviewPage() {
  const [searchParams] = useSearchParams();
  const [sale, setSale] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const idParam = searchParams.get("saleId");
    if (!idParam) {
      setError("Falta el parámetro saleId en la URL.");
      setLoading(false);
      return;
    }

    const saleId = Number(idParam);
    if (!saleId) {
      setError("saleId inválido.");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        const resp = await apiClient.get(`/sales/${saleId}`);
        setSale(resp.data);
        setError("");
      } catch (err) {
        console.error(err);
        setError("No se pudo cargar la venta.");
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="page-content">
        <p>Cargando ticket...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <p style={{ color: "salmon" }}>{error}</p>
      </div>
    );
  }

  if (!sale) return null;

  const gymName = sale.gymName || "Dojo Omenawi";
  const dateStr = formatDateTimeMX(sale.createdAt);

  const durationStr =
    sale.membershipStartDate && sale.membershipEndDate
      ? `${String(sale.membershipStartDate).slice(0, 10)} - ${String(
          sale.membershipEndDate
        ).slice(0, 10)}`
      : sale.membershipStartDate
      ? String(sale.membershipStartDate).slice(0, 10)
      : "—";

  const cashReceivedCents =
    sale.paymentMethod === "cash" ? extractCashReceived(sale.notes) : null;

  return (
    <div className="page-content">
      <h1 className="page-title no-print">Preview del ticket</h1>

      <div className="ticket-preview">
        {sale.gymLogoUrl && sale.gymLogoUrl.trim() !== "" && (
          <img src={sale.gymLogoUrl} alt={gymName} className="ticket-logo" />
        )}

        <h2 style={{ textAlign: "center", marginBottom: "0.25rem" }}>
          {gymName}
        </h2>

        <p style={{ textAlign: "center", marginTop: 0 }}>
          Comprobante de pago
        </p>

        <hr />

        <p>
          <strong>Fecha:</strong> {dateStr}
        </p>
        <p>
          <strong>Cliente:</strong> {safeText(sale.memberName)}
        </p>
        <p>
          <strong>Membresia:</strong> {safeText(sale.planName)}
        </p>
        <p>
          <strong>Duracion:</strong> {durationStr}
        </p>
        <p>
          <strong>Metodo:</strong> {formatPaymentMethod(sale.paymentMethod)}
        </p>

        {sale.paymentMethod === "cash" && cashReceivedCents != null && (
          <p>
            <strong>Efectivo recibido:</strong>{" "}
            {formatCurrencyMXN(cashReceivedCents)}
          </p>
        )}

        <p>
          <strong>Monto:</strong> {formatCurrencyMXN(sale.amountCents)}
        </p>

        <p>
          <strong>Notas:</strong> {safeText(sale.notes)}
        </p>

        <hr />

        <p style={{ textAlign: "center", fontSize: "0.8rem" }}>
          Gracias por su preferencia
          <br />
          {gymName}
        </p>

        <p className="ticket-powered">
           Powered by Zoshia Tech
        </p>
      </div>

      <button
        onClick={handlePrint}
        style={{ marginTop: "1rem" }}
        className="no-print"
      >
        Imprimir ticket
      </button>
    </div>
  );
}
