// src/pages/DashboardPage.jsx
import React, { useEffect, useState } from "react";
import apiClient from "../api/client";
import BillingBanner from "../components/BillingBanner";
import DashboardCharts from "../components/DashboardCharts";
import { SkeletonCards, SkeletonCharts, SkeletonCard } from "../components/SkeletonLoader";
import AppNotifications from "../components/AppNotifications";
import OnboardingTour from "../components/OnboardingTour";

function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiClient.get("/dashboard/summary", {
          params: { t: Date.now() },
        });
        setSummary(res.data);
      } catch (err) {
        console.error(err);
        setError("No se pudo cargar el resumen.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="dashboard-page">
      <h1 className="page-title">Panel del Negocio</h1>
      <p className="page-subtitle">Resumen rápido</p>

      {/* Banner de facturación / trial */}
      {!loading && summary?.gymStatus && (
        <BillingBanner status={summary.gymStatus} />
      )}

      {!loading && error && <p>{error}</p>}
      {!loading && <AppNotifications />}

    {/* ← AGREGA ESTO AQUÍ */}
    {loading && (
      <>
        <SkeletonCard lines={2} />
        <SkeletonCards />
        <SkeletonCharts />
      </>
    )}


      {!loading && summary && (
        <>
          {/* Tarjetas de resumen */}
          <div className="cards-grid" style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 16,
            marginTop: 16,
          }}>
            <div className="card">
              <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#9ca3af" }}>
                Miembros totales
              </h3>
              <p className="card-number" style={{ fontSize: 32, fontWeight: 900, margin: 0 }}>
                {summary.totalMembers}
              </p>
              <span className="card-caption">
                Personas registradas
              </span>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#9ca3af" }}>
                Membresías activas
              </h3>
              <p className="card-number" style={{ fontSize: 32, fontWeight: 900, margin: 0, color: "#86efac" }}>
                {summary.activeMemberships}
              </p>
              <span className="card-caption">Con acceso hoy</span>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#9ca3af" }}>
                Membresías futuras
              </h3>
              <p className="card-number" style={{ fontSize: 32, fontWeight: 900, margin: 0, color: "#93c5fd" }}>
                {summary.futureMemberships}
              </p>
              <span className="card-caption">Pagadas, aún no inician</span>
            </div>

            <div className="card">
              <h3 style={{ margin: "0 0 8px", fontSize: 13, color: "#9ca3af" }}>
                Check-ins hoy
              </h3>
              <p className="card-number" style={{ fontSize: 32, fontWeight: 900, margin: 0, color: "#fde68a" }}>
                {summary.todayCheckins}
              </p>
              <span className="card-caption">Entradas registradas hoy</span>
            </div>
          </div>

          {/* Gráficas */}
          <DashboardCharts />
          <OnboardingTour />
        </>
      )}
    </div>
  );
}

export default DashboardPage;