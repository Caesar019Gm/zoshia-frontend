// src/App.jsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import PlansPage from "./pages/PlansPage";
import CheckinsPage from "./pages/CheckinsPage";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import ReportsPage from "./pages/ReportsPage";
import MemberDetailPage from "./pages/MemberDetailPage";
import ScanCheckinPage from "./pages/ScanCheckinPage";
import StaffUsersPage from "./pages/StaffUsersPage";
import TicketPreviewPage from "./pages/TicketPreviewPage";
import NewSalePage from "./pages/NewSalePage";
import GymSettingsPage from "./pages/GymSettingsPage";
import PrivateRoute from "./components/PrivateRoute"; // (ahorita no lo usas, pero no estorba)
import BillingSuccessPage from "./pages/BillingSuccessPage";
import "./App.css";



function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Dashboard (solo owner) */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <DashboardPage />
            </Layout>
          </ProtectedRoute>
        }
      />
       <Route
        path="/my-gym"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <GymSettingsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Miembros */}
      <Route
        path="/members"
        element={
          <ProtectedRoute roles={["owner", "staff"]}>
            <Layout>
              <MembersPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/members/:id"
        element={
          <ProtectedRoute roles={["owner", "staff"]}>
            <Layout>
              <MemberDetailPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Planes (solo owner) */}
      <Route
        path="/plans"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <PlansPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Staff (solo owner) */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <StaffUsersPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Checkins (solo owner) */}
      <Route
        path="/checkins"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <CheckinsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Scan check-in (owner y staff) */}
      <Route
        path="/scan-checkin"
        element={
          <ProtectedRoute roles={["owner", "staff"]}>
            <Layout>
              <ScanCheckinPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Reportes (solo owner) */}
      <Route
        path="/reports"
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout>
              <ReportsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Ticket preview (owner y staff) */}
      <Route
        path="/ticket-preview"
        element={
          <ProtectedRoute roles={["owner", "staff"]}>
            <Layout>
              <TicketPreviewPage />
            </Layout>
          </ProtectedRoute>
        }
      />
        <Route
          path="/new-sale"
          element={
            <ProtectedRoute roles={["owner", "staff"]}>
              <Layout>
                <NewSalePage />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing-success"
          element={
            <ProtectedRoute roles={["owner"]}>
              <Layout>
                <BillingSuccessPage />
              </Layout>
            </ProtectedRoute>
          }
        />

      {/* Redirección por defecto */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
