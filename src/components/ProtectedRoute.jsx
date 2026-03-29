// src/components/ProtectedRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();

    // ✅ Primero — kiosco
  if (localStorage.getItem("kiosk_mode") === "1") {
    return <Navigate to="/kiosk" replace />;
  }

  // No logueado → fuera
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Si se pasan roles y el usuario no está en esa lista → lo mandamos al dashboard
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  

  return children;
}


export default ProtectedRoute;