// src/pages/admin/AdminDashboardPage.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import adminClient from "../../api/adminClient";

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function daysUntil(iso) {
  if (!iso) return null;
  const diff = new Date(iso) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function AdminDashboardPage() {
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await adminClient.get("/admin/gyms");
        setGyms(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar los gimnasios.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const total = gyms.length;
  const activos = gyms.filter((g) => g.is_active).length;
  const inactivos = gyms.filter((g) => !g.is_active).length;
  const vencenEstaSemana = gyms.filter((g) => {
    const days = daysUntil(g.manual_access_until);
    return days !== null && days >= 0 && days <= 7;
  }).length;

  const gymsPorVencer = gyms.filter((g) => {
    const days = daysUntil(g.manual_access_until);
    return days !== null && days >= 0 && days <= 7;
  });

  return (
    <div>
      <h1 className="page-title">Dashboard Admin</h1>
      <p className="page-subtitle">Vista general de todos los gimnasios.</p>

      {/* Métricas */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginTop: 24,
        }}
      >
        {[
          { label: "Total gyms", value: total, color: "#e5e7eb" },
          { label: "Activos", value: activos, color: "#86efac" },
          { label: "Inactivos", value: inactivos, color: "#fca5a5" },
          { label: "Vencen esta semana", value: vencenEstaSemana, color: "#fde68a" },
        ].map((m) => (
          <div key={m.label} className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 8 }}>
              {m.label}
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: m.color }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>

      {/* Alerta gyms por vencer */}
      {!loading && gymsPorVencer.length > 0 && (
        <div
          className="card"
          style={{
            marginTop: 24,
            border: "1px solid rgba(251,191,36,0.35)",
            background: "rgba(251,191,36,0.06)",
          }}
        >
          <h2 style={{ color: "#fde68a", marginTop: 0 }}>
            ⚠️ Vencen en los próximos 7 días
          </h2>
          {gymsPorVencer.map((g) => (
            <div
              key={g.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 0",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>{g.name}</div>
                <div style={{ fontSize: 13, color: "#9ca3af" }}>
                  {g.owner_email || "—"} · Plan: {g.manual_plan || g.plan_name || "—"}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: "#fde68a", fontWeight: 700 }}>
                  {daysUntil(g.manual_access_until)} días
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  {formatDate(g.manual_access_until)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabla de todos los gyms */}
      <div className="card" style={{ marginTop: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0 }}>Todos los gimnasios</h2>
          <Link to="/admin/gyms" className="secondary-btn">
            Ver detalle completo →
          </Link>
        </div>

        {loading && <p>Cargando...</p>}
        {error && <p style={{ color: "#fecaca" }}>{error}</p>}

        {!loading && gyms.length === 0 && (
          <p style={{ color: "#9ca3af" }}>No hay gimnasios registrados.</p>
        )}

        {!loading && gyms.length > 0 && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Owner</th>
                  <th>Plan</th>
                  <th>Estado</th>
                  <th>Vence</th>
                  <th>Días</th>
                  <th>Miembros</th>
                </tr>
              </thead>
              <tbody>
                {gyms.map((g) => {
                  const days = daysUntil(g.manual_access_until || g.trial_ends_at);
                  const isUrgent = days !== null && days <= 7 && days >= 0;
                  const isExpired = days !== null && days < 0;

                  return (
                    <tr key={g.id}>
                      <td style={{ color: "#9ca3af" }}>{g.id}</td>
                      <td style={{ fontWeight: 600 }}>{g.name}</td>
                      <td style={{ fontSize: 13, color: "#9ca3af" }}>
                        {g.owner_email || "—"}
                      </td>
                      <td>{g.plan_name || g.manual_plan || "—"}</td>
                      <td>
                        <span
                          style={{
                            padding: "3px 10px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                            background: g.is_active
                              ? "rgba(34,197,94,0.15)"
                              : "rgba(239,68,68,0.15)",
                            color: g.is_active ? "#86efac" : "#fca5a5",
                          }}
                        >
                          {g.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td
                        style={{
                          color: isExpired
                            ? "#fca5a5"
                            : isUrgent
                            ? "#fde68a"
                            : "#e5e7eb",
                        }}
                      >
                        {formatDate(g.manual_access_until || g.trial_ends_at)}
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: isExpired
                            ? "#fca5a5"
                            : isUrgent
                            ? "#fde68a"
                            : "#86efac",
                        }}
                      >
                        {days === null ? "—" : isExpired ? "Vencido" : `${days}d`}
                      </td>
                      <td>{g.total_members ?? 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}