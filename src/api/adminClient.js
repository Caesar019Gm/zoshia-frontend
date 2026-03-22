// src/api/adminClient.js
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:4000";

const adminClient = axios.create({ baseURL });

// Agrega el token admin en cada request
adminClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("adminToken");
    if (token) config.headers["x-admin-token"] = token;
    return config;
  },
  (error) => Promise.reject(error)
);

// Si el backend dice 401/403 → regresa al login admin
adminClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      localStorage.removeItem("adminToken");
      window.location.href = "/admin/login";
    }
    return Promise.reject(error);
  }
);

export default adminClient;