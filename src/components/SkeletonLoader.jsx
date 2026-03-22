// src/components/SkeletonLoader.jsx
import React from "react";

// Animación shimmer global — agrégala en App.css
// ya la vamos a agregar después

function SkeletonBlock({ width = "100%", height = 16, borderRadius = 8, style = {} }) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        background: "linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.5s infinite",
        ...style,
      }}
    />
  );
}

// Skeleton para las 4 tarjetas del dashboard
export function SkeletonCards() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
      gap: 16,
      marginTop: 16,
    }}>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="card">
          <SkeletonBlock width="60%" height={13} style={{ marginBottom: 12 }} />
          <SkeletonBlock width="40%" height={36} style={{ marginBottom: 8 }} />
          <SkeletonBlock width="70%" height={12} />
        </div>
      ))}
    </div>
  );
}

// Skeleton para una tabla
export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div style={{ marginTop: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} height={14} style={{ flex: 1 }} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: 12, marginBottom: 10 }}>
          {Array.from({ length: cols }).map((_, j) => (
            <SkeletonBlock
              key={j}
              height={13}
              style={{ flex: 1, opacity: 1 - i * 0.12 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// Skeleton para una card genérica con texto
export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <SkeletonBlock width="50%" height={18} style={{ marginBottom: 16 }} />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBlock
          key={i}
          width={i === lines - 1 ? "60%" : "100%"}
          height={13}
          style={{ marginBottom: 10 }}
        />
      ))}
    </div>
  );
}

// Skeleton para las gráficas del dashboard
export function SkeletonCharts() {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))",
      gap: 16,
      marginTop: 16,
    }}>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="card">
          <SkeletonBlock width="45%" height={15} style={{ marginBottom: 8 }} />
          <SkeletonBlock width="65%" height={11} style={{ marginBottom: 16 }} />
          <SkeletonBlock width="100%" height={200} borderRadius={12} />
        </div>
      ))}
    </div>
  );
}

export default SkeletonBlock;