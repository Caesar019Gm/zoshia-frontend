// src/pages/TermsPage.jsx
import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/zoshia-logo.png";

export default function TermsPage() {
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
          <Link to="/privacy" style={{ fontSize: 13, color: "#22c55e", textDecoration: "none", fontWeight: 600 }}>
            Política de Privacidad →
          </Link>
        </div>
      </nav>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "48px 24px" }}>
        <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>Términos de Servicio</h1>
        <p style={{ color: "#6b7280", fontSize: 14, marginBottom: 40 }}>
          Última actualización: {new Date().toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}
        </p>

        {[
          {
            title: "1. Aceptación de los términos",
            content: `Al registrarte y usar Zoshia Tech, aceptas estos Términos de Servicio. Si no estás de acuerdo con alguno de estos términos, no debes usar el servicio. Estos términos constituyen un acuerdo legal entre tú (el usuario) y Zoshia Tech, operado por persona física con actividad empresarial en México.`,
          },
          {
            title: "2. Descripción del servicio",
            content: `Zoshia Tech es un sistema de gestión para gimnasios y negocios de fitness que incluye: control de acceso con código QR, gestión de membresías, registro de pagos, dashboard de métricas y reportes. El servicio se ofrece bajo un modelo de suscripción mensual con período de prueba gratuita de 30 días.`,
          },
          {
            title: "3. Registro y cuenta",
            content: `Para usar Zoshia Tech debes crear una cuenta con información veraz y actualizada. Eres responsable de mantener la confidencialidad de tu contraseña y de todas las actividades que ocurran bajo tu cuenta. Debes notificarnos inmediatamente si sospechas uso no autorizado de tu cuenta.`,
          },
          {
            title: "4. Planes y pagos",
            content: `Zoshia Tech ofrece tres planes de suscripción: Básico ($249 MXN/mes), Pro ($499 MXN/mes) y Premium ($699 MXN/mes). Los pagos se procesan de forma segura a través de Stripe. El período de prueba gratuita de 30 días no requiere tarjeta de crédito. Puedes cancelar tu suscripción en cualquier momento desde tu panel de control.`,
          },
          {
            title: "5. Uso aceptable",
            content: `Te comprometes a usar Zoshia Tech únicamente para fines legales y de acuerdo con estos términos. No debes: intentar acceder sin autorización a sistemas o redes conectados al servicio, usar el servicio para actividades fraudulentas o ilegales, interferir con el funcionamiento del servicio, ni revender o redistribuir el acceso al servicio.`,
          },
          {
            title: "6. Datos y privacidad",
            content: `El tratamiento de los datos personales de tus miembros es tu responsabilidad como titular del negocio. Zoshia Tech actúa como encargado del tratamiento de datos. Consulta nuestra Política de Privacidad para más información sobre cómo manejamos los datos.`,
          },
          {
            title: "7. Disponibilidad del servicio",
            content: `Nos esforzamos por mantener una disponibilidad del 99.9% del servicio. Sin embargo, pueden existir interrupciones por mantenimiento programado o causas de fuerza mayor. No garantizamos que el servicio esté disponible de forma ininterrumpida.`,
          },
          {
            title: "8. Limitación de responsabilidad",
            content: `Zoshia Tech no será responsable por daños indirectos, incidentales o consecuentes que resulten del uso o la imposibilidad de uso del servicio. Nuestra responsabilidad total no excederá el monto pagado por el servicio en los últimos 3 meses.`,
          },
          {
            title: "9. Cancelación y terminación",
            content: `Puedes cancelar tu cuenta en cualquier momento. Al cancelar, conservarás acceso al servicio hasta el final del período de facturación actual. Nos reservamos el derecho de suspender o terminar cuentas que violen estos términos.`,
          },
          {
            title: "10. Modificaciones",
            content: `Nos reservamos el derecho de modificar estos términos en cualquier momento. Te notificaremos cambios importantes por email. El uso continuado del servicio después de los cambios constituye aceptación de los nuevos términos.`,
          },
          {
            title: "11. Ley aplicable",
            content: `Estos términos se rigen por las leyes de los Estados Unidos Mexicanos. Cualquier disputa se resolverá en los tribunales competentes de México.`,
          },
          {
            title: "12. Contacto",
            content: `Si tienes preguntas sobre estos términos, contáctanos en: soporte@zoshiatech.com`,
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
            ¿Tienes preguntas? Escríbenos a{" "}
            <a href="mailto:soporte@zoshiatech.com" style={{ color: "#22c55e" }}>
              soporte@zoshiatech.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}