import React, { forwardRef } from "react";

const Ticket = forwardRef(({ sale, membership, member }, ref) => {
  return (
    <div
      ref={ref}
      style={{
        width: "280px",
        padding: "10px",
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#000",
      }}
    >
      <h3 style={{ textAlign: "center" }}>🏋 Omenawi Gym</h3>
      <p style={{ textAlign: "center", margin: 0 }}>Comprobante de pago</p>
      <hr />

      <p>
        <strong>Cliente:</strong>{" "}
        {member?.fullName || member?.full_name || "N/A"}
      </p>
      <p>
        <strong>Membresía:</strong>{" "}
        {membership?.planName || membership?.plan_name || "N/A"}
      </p>
      <p>
        <strong>Duración:</strong>{" "}
        {membership?.startDate || membership?.start_date || "?"} →{" "}
        {membership?.endDate || membership?.end_date || "?"}
      </p>

      <hr />
      <p>
        <strong>Método:</strong> {sale?.payment_method || sale?.paymentMethod}
      </p>
      <p>
        <strong>Monto:</strong>{" "}
        $
        {((sale?.amount_cents || sale?.amountCents || 0) / 100).toFixed(2)} MXN
      </p>

      {sale?.notes && (
        <p>
          <strong>Notas:</strong> {sale.notes}
        </p>
      )}

      <hr />
      <p style={{ fontSize: "12px", textAlign: "center" }}>
        Gracias por su preferencia
        <br />
        Omenawi Gym ©
      </p>
    </div>
  );
});

export default Ticket;