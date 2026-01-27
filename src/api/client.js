//src/api/client.js
import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:4000";

  console.log("API BASE URL USADO POR AXIOS:", baseURL);

const client = axios.create({ baseURL });

// Antes de cada request, añadimos el token si existe
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

export default client;
