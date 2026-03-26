// src/components/DashboardCharts.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import apiClient from "../api/client";
import { Link } from "react-router-dom";

const COLORS = ["#22c55e", "#ef4444", "#f59e0b", "#3b82f6", "#8b5cf6"];

function CardChart({ title, subtitle, children, loading }) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9ca3af" }}>
            {subtitle}
          </p>
        )}
      </div>
      {loading ? (
        <div style={{
          height: 200,
          display: "grid",
          placeItems: "center",
          color: "#9ca3af",
          fontSize: 13,
        }}>
          Cargando...
        </div>
      ) : children}
    </div>
  );
}

const tooltipStyle = {
  contentStyle: {
    background: "#0f172a",
    border: "1px solid rgba(148,163,184,0.25)",
    borderRadius: 10,
    color: "#e5e7eb",
    fontSize: 13,
  },
  cursor: { fill: "rgba(255,255,255,0.04)" },
};

export default function DashboardCharts() {
  const [revenue, setRevenue] = useState([]);
  const [weekday, setWeekday] = useState([]);
  const [newMembers, setNewMembers] = useState([]);
  const [membershipsStatus, setMembershipsStatus] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [revenueSummary, setRevenueSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [r1, r2, r3, r4, r5, r6] = await Promise.all([
        apiClient.get("/dashboard/revenue-by-month"),
        apiClient.get("/dashboard/checkins-by-weekday"),
        apiClient.get("/dashboard/new-members-by-month"),
        apiClient.get("/dashboard/memberships-status"),
        apiClient.get("/dashboard/expiring-memberships"),
        apiClient.get("/dashboard/revenue-summary"),
      ]);

      setRevenue(r1.data || []);
      setWeekday(r2.data || []);
      setNewMembers(r3.data || []);
      setMembershipsStatus(r4.data || []);
      setExpiring(r5.data || []);
      setRevenueSummary(r6.data || null);
    } catch (err) {
      console.error("Error cargando gráficas:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div>
      {/* Ingreso mes actual vs anterior */}
      {revenueSummary && (
        <div
          className="card"
          style={{
            marginTop: 16,
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            border: revenueSummary.diff >= 0
              ? "1px solid rgba(34,197,94,0.25)"
              : "1px solid rgba(239,68,68,0.25)",
            background: revenueSummary.diff >= 0
              ? "rgba(34,197,94,0.06)"
              : "rgba(239,68,68,0.06)",
          }}
        >
          <div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 4 }}>
              💵 Ingresos este mes
            </div>
            <div style={{ fontSize: 28, fontWeight: 900, color: "#e5e7eb" }}>
              ${(revenueSummary.current / 100).toLocaleString("es-MX")} MXN
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginTop: 4 }}>
              Mes anterior: ${(revenueSummary.last / 100).toLocaleString("es-MX")} MXN
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            {revenueSummary.pct !== null ? (
              <div style={{
                fontSize: 22,
                fontWeight: 900,
                color: revenueSummary.diff >= 0 ? "#86efac" : "#fca5a5",
              }}>
                {revenueSummary.diff >= 0 ? "↑" : "↓"} {Math.abs(revenueSummary.pct)}%
              </div>
            ) : (
              <div style={{ fontSize: 14, color: "#9ca3af" }}>
                Sin datos del mes anterior
              </div>
            )}
            <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
              vs mes anterior
            </div>
          </div>
        </div>
      )}

      {/* Grid de gráficas */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(440px, 100%), 1fr))",
        gap: 16,
        marginTop: 8,
      }}>

        {/* 1. Ingresos por mes */}
        <CardChart
          title="💰 Ingresos por mes"
          subtitle="Últimos 6 meses (MXN)"
          loading={loading}
        >
          {revenue.length === 0 ? (
            <p style={{ color: "#9ca3af", fontSize: 13 }}>Sin ventas registradas aún.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenue} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 12 }} />
                <YAxis
                  tick={{ fill: "#9ca3af", fontSize: 11 }}
                  tickFormatter={(v) => `$${(v / 100).toLocaleString("es-MX")}`}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v) => [`$${(v / 100).toLocaleString("es-MX")} MXN`, "Ingresos"]}
                />
                <Bar dataKey="total_cents" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardChart>

      {/* 2. Check-ins por día de semana */}
        <CardChart
        title="📅 Asistencia por día"
        subtitle={
            weekday.length > 0
            ? `Último 30 días · Día más concurrido: ${
                weekday.reduce((a, b) => (a.total > b.total ? a : b)).day
                } (${weekday.reduce((a, b) => (a.total > b.total ? a : b)).total} visitas)`
            : "Últimos 30 días"
        }
        loading={loading}
        >
          {weekday.length === 0 ? (
            <p style={{ color: "#9ca3af", fontSize: 13 }}>Sin check-ins registrados aún.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={weekday} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 12 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v) => [v, "Check-ins"]}
                />
                <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardChart>

        {/* 3. Miembros nuevos por mes */}
        <CardChart
          title="👥 Miembros nuevos"
          subtitle="Últimos 6 meses"
          loading={loading}
        >
          {newMembers.length === 0 ? (
            <p style={{ color: "#9ca3af", fontSize: 13 }}>Sin miembros registrados aún.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={newMembers} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 12 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v) => [v, "Miembros nuevos"]}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#22c55e"
                  strokeWidth={2.5}
                  dot={{ fill: "#22c55e", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardChart>

        {/* 4. Miembros con membresía activa */}
        <CardChart
          title="👥 Miembros con membresía activa"
          subtitle="Del total de miembros activos"
          loading={loading}
        >
          {membershipsStatus.length === 0 ? (
            <p style={{ color: "#9ca3af", fontSize: 13 }}>Sin membresías registradas aún.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={membershipsStatus}
                  dataKey="total"
                  nameKey="estado"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                >
                  {membershipsStatus.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v, name) => [v, name]}
                />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: "#e5e7eb", fontSize: 12 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </CardChart>

        {/* 5. Membresías que vencen esta semana */}
        {expiring.length > 0 && (
          <div
            className="card"
            style={{
              marginTop: 16,
              gridColumn: "1 / -1",
              border: "1px solid rgba(251,191,36,0.25)",
              background: "rgba(251,191,36,0.04)",
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                  ⚠️ Membresías que vencen esta semana
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9ca3af" }}>
                  {expiring.length} miembro{expiring.length !== 1 ? "s" : ""} por vencer
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {expiring.map((m) => (
                <Link
                  key={m.member_id}
                  to={`/members/${m.member_id}`}
                  style={{ textDecoration: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: 10,
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "#e5e7eb" }}>
                        {m.member_name}
                      </div>
                      <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>
                        {m.member_code} · {m.plan_name}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{
                        fontWeight: 800,
                        fontSize: 15,
                        color: m.days_left === 0 ? "#ef4444" : m.days_left <= 3 ? "#f59e0b" : "#fde68a",
                      }}>
                        {m.days_left === 0 ? "¡Vence hoy!" : `${m.days_left} día${m.days_left !== 1 ? "s" : ""}`}
                      </div>
                      <div style={{ fontSize: 12, color: "#9ca3af" }}>
                        {new Date(m.end_date).toLocaleDateString("es-MX")}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}