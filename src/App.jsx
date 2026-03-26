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
import LandingPage from "./pages/LandingPage";
import RegisterPage from "./pages/RegisterPage";
import TermsPage from "./pages/TermsPage";
import PrivacyPage from "./pages/PrivacyPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

// Admin
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminGymsPage from "./pages/admin/AdminGymsPage";
import AdminLayout from "./components/admin/AdminLayout";
import AdminRoute from "./components/admin/AdminRoute";
import StaffQRPage from "./pages/StaffQRPage";
import StaffAttendancePage from "./pages/StaffAttendancePage";

import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import "./App.css";

function App() {
  return (
    <Routes>
      {/* Login normal */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Login admin */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Panel admin protegido */}
      <Route
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/gyms" element={<AdminGymsPage />} />
      </Route>

      {/* OWNER shell */}
      <Route
        element={
          <ProtectedRoute roles={["owner"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/staff-attendance" element={<StaffAttendancePage />} />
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
        <Route path="/my-qr" element={<StaffQRPage />} />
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