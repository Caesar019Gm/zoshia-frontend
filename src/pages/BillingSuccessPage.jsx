// src/pages/BillingSuccessPage.jsx
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import apiClient from "../api/client";

export default function BillingSuccessPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      try {
        await apiClient.post("/billing/refresh");
        if (sessionId) {
          // endpoint opcional que te pongo abajo (sync)
          await apiClient.post("/billing/sync", { sessionId });
        }
      } catch (e) {
        console.error(e);
      } finally {
        navigate("/dashboard", { replace: true });
      }
    };
    run();
  }, [params, navigate]);

  return null;
}
