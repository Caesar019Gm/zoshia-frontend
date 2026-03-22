// src/components/DashboardCharts.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import apiClient from "../api/client";

const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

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
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [r1, r2, r3, r4] = await Promise.all([
        apiClient.get("/dashboard/revenue-by-month"),
        apiClient.get("/dashboard/checkins-by-weekday"),
        apiClient.get("/dashboard/new-members-by-month"),
        apiClient.get("/dashboard/memberships-status"),
      ]);

      setRevenue(r1.data || []);
      setWeekday(r2.data || []);
      setNewMembers(r3.data || []);
      setMembershipsStatus(r4.data || []);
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
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))",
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
        subtitle="Últimos 30 días"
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

      {/* 4. Estado de membresías */}
      <CardChart
        title="🏷️ Estado de membresías"
        subtitle="Distribución actual"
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

    </div>
  );
}