// src/App.jsx
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import MemberDetailPage from "./pages/MemberDetailPage";
import PlansPage from "./pages/PlansPage";
import CheckinsPage from "./pages/CheckinsPage";
import ScanCheckinPage from "./pages/ScanCheckinPage";
import ReportsPage from "./pages/ReportsPage";
import StaffUsersPage from "./pages/StaffUsersPage";
import TicketPreviewPage from "./pages/TicketPreviewPage";
import NewSalePage from "./pages/NewSalePage";
import GymSettingsPage from "./pages/GymSettingsPage";
import BillingSuccessPage from "./pages/BillingSuccessPage";

import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import "./App.css";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* OWNER shell */}
      <Route
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/staff" element={<StaffUsersPage />} />
        <Route path="/my-gym" element={<GymSettingsPage />} />
        <Route path="/billing-success" element={<BillingSuccessPage />} />
      </Route>

      {/* OWNER + STAFF shell */}
      <Route
        element={
          <ProtectedRoute roles={["owner", "staff"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/members" element={<MembersPage />} />
        <Route path="/members/:id" element={<MemberDetailPage />} />
        <Route path="/checkins" element={<CheckinsPage />} />
        <Route path="/scan-checkin" element={<ScanCheckinPage />} />
        <Route path="/ticket-preview" element={<TicketPreviewPage />} />
        <Route path="/new-sale" element={<NewSalePage />} />
      </Route>

      {/* Default */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
