// src/pages/PrivacyPage.jsx
import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/zoshia-logo.png";

export default function PrivacyPage() {
  return (
    <div style={{
      background: "#020617", color: "#e5e7eb",
      fontFamily: "system-ui, sans-serif", minHeight: "100vh",
    }}>
      {/* Navbar */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 50,
        borderBottom: "1px solid rgba(148,163,184,0.12)",
        background: "rgba(2,6,23,0.85)", backdropFilter: "blur(12px)",
        padding: "0 24px",
      }}>
        <div style={{
          maxWidth: 800, margin: "0 auto", height: 64,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "#e5e7eb" }}>
            <img src={logo} alt="Zoshia Tech" style={{ width: 32, height: 32, objectFit: "contain" }} />
            <span style={{ fontWeight: 900, fontSize: 16 }}>Zoshia Tech</span>
          </Link>
          <Link to="/terms" style={{ fontSize: 13, color: "#22c55e", textDecoration: "none", fontWeight: 600 }}>
            Términos de Servicio →
          </Link>
        </div>
      </nav>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "48px 24px" }}>
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Política de Privacidad</h1>
        <p style={{ color: "#6b7280", fontSize: 14, marginBottom: 40 }}>
          Última actualización: {new Date().toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}
        </p>

        {[
          {
            title: "1. Responsable del tratamiento",
            content: `Zoshia Tech, operado por persona física con actividad empresarial en México, es responsable del tratamiento de los datos personales que nos proporcionas. Puedes contactarnos en soporte@zoshiatech.com.`,
          },
          {
            title: "2. Datos que recopilamos",
            content: `Recopilamos los siguientes datos personales: Datos de registro (nombre, email, nombre del negocio), Datos de uso del servicio (check-ins, membresías, pagos), Datos técnicos (dirección IP, tipo de navegador, logs de acceso), Datos de pago procesados de forma segura por Stripe (no almacenamos datos de tarjetas). Los datos de los miembros de tu gimnasio son tu responsabilidad como titular del negocio.`,
          },
          {
            title: "3. Finalidad del tratamiento",
            content: `Usamos tus datos para: Proveer y mejorar el servicio de Zoshia Tech, Procesar pagos y gestionar suscripciones, Enviarte comunicaciones del servicio (facturas, avisos de vencimiento, actualizaciones), Cumplir obligaciones legales, Prevenir fraudes y garantizar la seguridad del servicio.`,
          },
          {
            title: "4. Base legal",
            content: `El tratamiento de tus datos se basa en: La ejecución del contrato de servicio que aceptas al registrarte, Tu consentimiento para comunicaciones de marketing, El cumplimiento de obligaciones legales aplicables en México.`,
          },
          {
            title: "5. Compartición de datos",
            content: `No vendemos tus datos personales. Compartimos datos únicamente con: Stripe (procesamiento de pagos), Resend (envío de emails transaccionales), Render (infraestructura cloud), Cloudinary (almacenamiento de imágenes). Todos nuestros proveedores cumplen con estándares de seguridad adecuados.`,
          },
          {
            title: "6. Retención de datos",
            content: `Conservamos tus datos mientras tengas una cuenta activa. Al cancelar tu cuenta, eliminamos tus datos personales en un plazo de 30 días, excepto los que debamos conservar por obligaciones legales (datos fiscales por 5 años según la ley mexicana).`,
          },
          {
            title: "7. Tus derechos (ARCO)",
            content: `De acuerdo con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), tienes derecho a: Acceso a tus datos personales, Rectificación de datos inexactos, Cancelación de tus datos, Oposición al tratamiento. Para ejercer estos derechos escríbenos a soporte@zoshiatech.com.`,
          },
          {
            title: "8. Cookies",
            content: `Usamos únicamente cookies técnicas necesarias para el funcionamiento del servicio (autenticación, sesión). No usamos cookies de seguimiento ni publicidad. No compartimos datos de navegación con terceros.`,
          },
          {
            title: "9. Seguridad",
            content: `Implementamos medidas de seguridad técnicas y organizativas para proteger tus datos: conexiones HTTPS, contraseñas hasheadas con bcrypt, tokens JWT, acceso restringido por roles, y auditoría de accesos. Ningún sistema es 100% seguro, pero nos comprometemos a notificarte en caso de cualquier brecha de seguridad.`,
          },
          {
            title: "10. Menores de edad",
            content: `Zoshia Tech no está dirigido a menores de 18 años. No recopilamos intencionalmente datos de menores. Si eres padre/tutor y crees que tu hijo nos proporcionó datos, contáctanos para eliminarlos.`,
          },
          {
            title: "11. Cambios a esta política",
            content: `Podemos actualizar esta política. Te notificaremos por email cambios importantes. La fecha de "última actualización" al inicio de este documento indica cuándo fue modificada por última vez.`,
          },
          {
            title: "12. Contacto",
            content: `Para preguntas sobre privacidad o para ejercer tus derechos ARCO: soporte@zoshiatech.com`,
          },
        ].map((section) => (
          <div key={section.title} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#e5e7eb", marginBottom: 12 }}>
              {section.title}
            </h2>
            <p style={{ fontSize: 14, color: "#9ca3af", lineHeight: 1.8 }}>
              {section.content}
            </p>
          </div>
        ))}

        <div style={{
          marginTop: 48, padding: 20, borderRadius: 12,
          background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.2)",
        }}>
          <p style={{ margin: 0, fontSize: 13, color: "#9ca3af" }}>
            Para ejercer tus derechos ARCO escríbenos a{" "}
            <a href="mailto:soporte@zoshiatech.com" style={{ color: "#22c55e" }}>
              soporte@zoshiatech.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}