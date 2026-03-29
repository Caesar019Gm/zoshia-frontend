// src/App.jsx
import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import AdminLayout from "./components/admin/AdminLayout";
import AdminRoute from "./components/admin/AdminRoute";
import "./App.css";

// ─── Lazy imports ────────────────────────────────────────────────
const LoginPage = lazy(() => import("./pages/LoginPage"));
const KioskPage = lazy(() => import("./pages/KioskPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const MembersPage = lazy(() => import("./pages/MembersPage"));
const MemberDetailPage = lazy(() => import("./pages/MemberDetailPage"));
const PlansPage = lazy(() => import("./pages/PlansPage"));
const CheckinsPage = lazy(() => import("./pages/CheckinsPage"));
const ScanCheckinPage = lazy(() => import("./pages/ScanCheckinPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const StaffUsersPage = lazy(() => import("./pages/StaffUsersPage"));
const TicketPreviewPage = lazy(() => import("./pages/TicketPreviewPage"));
const NewSalePage = lazy(() => import("./pages/NewSalePage"));
const GymSettingsPage = lazy(() => import("./pages/GymSettingsPage"));
const BillingSuccessPage = lazy(() => import("./pages/BillingSuccessPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const StaffQRPage = lazy(() => import("./pages/StaffQRPage"));
// StaffAttendancePage ← ya no se necesita, vive dentro de StaffUsersPage
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminGymsPage = lazy(() => import("./pages/admin/AdminGymsPage"));

// ─── Loading fallback ─────────────────────────────────────────────
const PageLoader = () => (
  <div style={{
    minHeight: "100vh", display: "grid", placeItems: "center",
    background: "#020617", color: "#6b7280", fontSize: 14,
  }}>
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>⚡</div>
      <div>Cargando...</div>
    </div>
  </div>
);


function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/kiosk" element={<KioskPage />} />
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/gyms" element={<AdminGymsPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={["owner"]}><Layout /></ProtectedRoute>}>
  {/* /staff-attendance ← ya no existe, la asistencia está dentro de /staff */}
  <Route path="/dashboard" element={<DashboardPage />} />
  <Route path="/plans" element={<PlansPage />} />
  <Route path="/reports" element={<ReportsPage />} />
  <Route path="/staff" element={<StaffUsersPage />} />
  <Route path="/my-gym" element={<GymSettingsPage />} />
  <Route path="/billing-success" element={<BillingSuccessPage />} />
</Route>

        <Route element={<ProtectedRoute roles={["owner", "staff"]}><Layout /></ProtectedRoute>}>
          <Route path="/my-qr" element={<StaffQRPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/members/:id" element={<MemberDetailPage />} />
          <Route path="/checkins" element={<CheckinsPage />} />
          <Route path="/scan-checkin" element={<ScanCheckinPage />} />
          <Route path="/ticket-preview" element={<TicketPreviewPage />} />
          <Route path="/new-sale" element={<NewSalePage />} />
        </Route>

        {localStorage.getItem("kiosk_mode") === "1" && (
          <Route path="*" element={<Navigate to="/kiosk" replace />} />
        )}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;