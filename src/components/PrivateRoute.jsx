// src/components/PrivateRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Uso:
 * <PrivateRoute roles={['owner', 'staff']}>
 *   <MembersPage />
 * </PrivateRoute>
 *
 * - Si no hay usuario => manda a /login
 * - Si hay user pero su rol NO está en roles => lo manda a /dashboard
 * - Si todo ok => renderiza children
 */
export default function PrivateRoute({ children, roles }) {
  const { user } = useAuth();

  // No logueado
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Si se pasan roles y el del usuario no está incluido
  if (roles && Array.isArray(roles) && roles.length > 0) {
    const userRole = user.role; // asegúrate de que en el AuthContext guardas role
    if (!roles.includes(userRole)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
}