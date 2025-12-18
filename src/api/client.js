// src/api/client.js
import axios from "axios";

const client = axios.create({
  baseURL: "http://localhost:4000",
});

// Antes de cada request, añadimos el token si existe
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default client;
