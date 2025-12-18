// src/pages/DashboardPage.jsx
import React, { useEffect, useState } from "react";
import apiClient from "../api/client";
import BillingBanner from "../components/BillingBanner";

function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  useEffect(() => {
  const load = async () => {
    try {
      const res = await apiClient.get("/dashboard/summary", {
        params: { t: Date.now() }, // cache-buster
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
      <p className="page-subtitle">Resumen rápido </p>

      {/* 🔹 Banner de facturación / trial */}
      {!loading && summary?.gymStatus && (
        <BillingBanner status={summary.gymStatus} />
      )}

      {loading && <p>Cargando resumen...</p>}
      {!loading && error && <p>{error}</p>}

      {!loading && summary && (
        <div className="cards-grid">
          <div className="card">
            <h3>Miembros totales</h3>
            <p className="card-number">{summary.totalMembers}</p>
            <span className="card-caption">
              Personas registradas en el sistema
            </span>
          </div>

          <div className="card">
            <h3>Membresías activas</h3>
            <p className="card-number">{summary.activeMemberships}</p>
            <span className="card-caption">Con acceso hoy al gym</span>
          </div>

          <div className="card">
            <h3>Membresías futuras</h3>
            <p className="card-number">{summary.futureMemberships}</p>
            <span className="card-caption">Pagadas pero aún no inician</span>
          </div>

          <div className="card">
            <h3>Check-ins de hoy</h3>
            <p className="card-number">{summary.todayCheckins}</p>
            <span className="card-caption">Entradas registradas hoy</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
