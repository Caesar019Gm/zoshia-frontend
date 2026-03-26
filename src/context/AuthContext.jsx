// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import client from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Cargar sesión desde localStorage al arrancar
  useEffect(() => {
  const token = localStorage.getItem("token");
  const rawUser = localStorage.getItem("user");
  if (token && rawUser) {
    try { setUser(JSON.parse(rawUser)); } catch { setUser(null); }
  }
  setLoadingInitial(false);
}, []);

// login — guarda refreshToken también
const login = async (email, password) => {
  const res = await client.post("/auth/login", { email, password });
  const { token, refreshToken, user } = res.data;

  localStorage.setItem("token", token);
  localStorage.setItem("refreshToken", refreshToken); // ← nuevo
  localStorage.setItem("user", JSON.stringify(user));

  setUser(user);
  return user;
};

  // logout — limpia todo y avisa al backend
const logout = async () => {
  try {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      await client.post("/auth/logout", { refreshToken }).catch(() => {});
    }
  } finally {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken"); // ← nuevo
    localStorage.removeItem("user");
    setUser(null);
  }
};

  const value = {
    user,
    isAuthenticated: !!user,
    login,
    logout,
  };

  if (loadingInitial) {
    // Puedes poner un spinner aquí si quieres
    return null;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
