  // src/pages/TicketPreviewPage.jsx
  import React, { useEffect, useState, useRef } from "react";
  import { useSearchParams } from "react-router-dom";
  import apiClient from "../api/client";

  function formatCurrencyMXN(cents) {
    const value = (Number(cents) || 0) / 100;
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
    if (v === null || v === undefined) return "—";
    const s = String(v).trim();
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

    return Math.round(n * 100); // cents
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
      if (!Number.isFinite(saleId) || saleId <= 0) {
        setError("saleId inválido.");
        setLoading(false);
        return;
      }

      let alive = true;

      (async () => {
        try {
          setLoading(true);
          const resp = await apiClient.get(`/sales/${saleId}`);
          if (!alive) return;
          setSale(resp.data);
          setError("");
        } catch (err) {
          console.error(err);
          if (!alive) return;
          setError("No se pudo cargar la venta.");
        } finally {
          if (!alive) return;
          setLoading(false);
        }
      })();

      return () => {
        alive = false;
      };
    }, [searchParams]);

    const printingFromControlRef = useRef(false);

    const handlePrint = () => {
      const ticketEl = document.querySelector(".ticket-preview");
      if (!ticketEl) {
        alert("No hay ticket para imprimir.");
        return;
      }

      const ticketHtml = ticketEl.outerHTML;
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Ticket</title><style>
        @page{ size: 80mm auto; margin: 0 }
        html,body{ margin:0; padding:0; background:white; color:black }
        body{ font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
        .ticket-preview{ box-sizing:border-box; width:80mm; max-width:80mm; padding:3mm; background:white; color:black; font-size:10px }
        .ticket-rule{ white-space:pre; text-align:center; margin:2mm 0 }
        </style></head><body>${ticketHtml}</body></html>`;

      const w = window.open("", "_blank", "toolbar=0,location=0,menubar=0");
      if (!w) {
        alert("No se pudo abrir la ventana de impresión. Permite popups o usa el botón de imprimir.");
        return;
      }

      printingFromControlRef.current = true;
      w.document.open();
      w.document.write(html);
      w.document.close();

      const tidy = () => {
        try { w.focus(); w.print(); } catch (e) { console.error(e); }
        try { w.close(); } catch (e) { /* ignore */ }
        printingFromControlRef.current = false;
      };

      w.onload = () => setTimeout(tidy, 200);
      setTimeout(tidy, 700);
    };

    useEffect(() => {
      const onKey = (e) => {
        const pKey = e.key && e.key.toLowerCase && e.key.toLowerCase() === "p";
        if ((e.ctrlKey || e.metaKey) && pKey) {
          e.preventDefault();
          alert("Usa el botón 'Imprimir ticket' y desactiva 'Encabezados y pies de página' en el diálogo de impresión.");
        }
      };
      const onBeforePrint = () => {
        if (!printingFromControlRef.current) {
          alert("Usa el botón 'Imprimir ticket' y desactiva 'Encabezados y pies de página' en el diálogo de impresión.");
        }
      };
      window.addEventListener("keydown", onKey);
      window.addEventListener("beforeprint", onBeforePrint);
      return () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("beforeprint", onBeforePrint);
      };
    }, []);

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

    const gymName = safeText(sale.gymName) !== "—" ? sale.gymName : "";
    const dateStr = formatDateTimeMX(sale.createdAt);

    const start = sale.membershipStartDate ? String(sale.membershipStartDate).slice(0, 10) : null;
    const end = sale.membershipEndDate ? String(sale.membershipEndDate).slice(0, 10) : null;

    const durationStr = start && end ? `${start} - ${end}` : start ? start : "—";

    const cashReceivedCents =
      sale.paymentMethod === "cash" ? extractCashReceived(sale.notes) : null;

    return (
      <div className="page-content">
        <h1 className="page-title no-print">Preview del ticket</h1>

        {/* 
          NOTA: Para impresión térmica correcta (80mm):
          1. Desactiva "Encabezados y pies de página" en el diálogo de impresión
             - Chrome/Edge: Más parámetros > Encabezados y pies de página (OFF)
             - Firefox: Preparar página > ☐ Encabezados y pies de página
          2. Esto previene que el navegador agregue texto que rompa la térmica.
        */}

        <div className="ticket-preview">
    {sale.gymLogoUrl && String(sale.gymLogoUrl).trim() !== "" && (
      <img src={sale.gymLogoUrl} className="ticket-logo" />
    )}

    <h2 style={{ textAlign: "center", marginBottom: "0.25rem" }}>
      {gymName}
    </h2>

    <p style={{ textAlign: "center", marginTop: 0 }}>
      Comprobante de pago
    </p>

    <div className="ticket-rule">----------------------------------------------</div>

    <p>
      <strong>Folio:</strong> {sale.id ?? searchParams.get("saleId")}
    </p>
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
        <strong>Efectivo recibido:</strong> {formatCurrencyMXN(cashReceivedCents)}
      </p>
    )}

    <div className="ticket-rule">----------------------------------------------</div>

    <p>
      <strong>Total:</strong> {formatCurrencyMXN(sale.amountCents)}
    </p>

    {safeText(sale.notes) !== "—" && (
      <>
      <div className="ticket-rule">----------------------------------------------</div>
        <p>
          <strong>Notas:</strong> {safeText(sale.notes)}
        </p>
      </>
    )}

  <div className="ticket-rule">----------------------------------------------</div>
   <footer className="ticket-footer no-print">
  <div className="ticket-thanks">Gracias por su preferencia</div>
  <div className="ticket-gym">{gymName}</div>
</footer>
<pre className="ticket-footer-print">{`Gracias por su preferencia\n${gymName}`}</pre>


    
  
  </div>

        <div className="print-warning no-print" style={{ marginTop: "0.5rem", padding: "8px", background: "#fff3cd", color: "#92400e", borderRadius: "6px", fontSize: "13px" }}>
          IMPORTANTE: en Chrome/Edge desactiva 'Encabezados y pies de página' para evitar duplicados al imprimir.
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
