// src/pages/admin/AdminGymsPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import adminClient from "../../api/adminClient";
import toast from 'react-hot-toast';
import { WHATSAPP_NUMBER } from "../../config/constants";


function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function daysUntil(iso) {
  if (!iso) return null;
  const diff = new Date(iso) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function AdminGymsPage() {
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  

  // Estado del modal de activación
  const [modal, setModal] = useState(null); // { gym }
  const [activateForm, setActivateForm] = useState({
    plan: "premium",
    days: "30",
    amountMxn: "",
    method: "transfer",
    notes: "",
  });
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState("");

  // Estado del modal de nuevo gym
  const [newGymModal, setNewGymModal] = useState(false);
  const [newGymForm, setNewGymForm] = useState({
    
    gymName: "",
    ownerName: "",
    ownerEmail: "",
    ownerPassword: "",
    plan: "basic",
    days: "30",
  });
  const [creatingGym, setCreatingGym] = useState(false);
  const [newGymError, setNewGymError] = useState("");
  const [newGymSuccess, setNewGymSuccess] = useState(null);
  const pendingGyms = gyms.filter(g => !g.approved);
  const approvedGyms = gyms.filter(g => g.approved);

  const handleApprove = async (gym) => {
  const toastId = toast.loading(`Aprobando ${gym.name}...`);
  try {
    await adminClient.post(`/admin/gyms/${gym.id}/approve`);
    toast.success(`¡${gym.name} aprobado! Email de bienvenida enviado.`, { id: toastId });
    await loadGyms();
  } catch (err) {
    toast.error("No se pudo aprobar el gym.", { id: toastId });
  }
};

  const loadGyms = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await adminClient.get("/admin/gyms");
      setGyms(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los gimnasios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGyms();
  }, [loadGyms]);

  // Activar / renovar gym
const handleActivate = async (e) => {
  e.preventDefault();
  if (!modal?.gym) return;

  const toastId = toast.loading("Activando gym...");

  try {
    setActivating(true);
    setActivateError("");

    await adminClient.post(`/admin/gyms/${modal.gym.id}/manual-activate`, {
      plan: activateForm.plan,
      days: Number(activateForm.days),
      amountMxn: activateForm.amountMxn ? Number(activateForm.amountMxn) : null,
      method: activateForm.method,
      notes: activateForm.notes || null,
    });

    toast.success(`¡${modal.gym.name} renovado correctamente!`, { id: toastId });
    setModal(null);
    await loadGyms();
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.message || err?.response?.data?.error;
    toast.error(msg || "No se pudo activar el gym.", { id: toastId });
    setActivateError(msg || "No se pudo activar el gym.");
  } finally {
    setActivating(false);
  }
};

  // Desactivar gym
  const handleDesactivate = async (gym) => {
  const toastId = toast.loading("Desactivando gym...");

  try {
    await adminClient.post(`/admin/gyms/${gym.id}/manual-deactivate`);
    toast.success(`${gym.name} desactivado.`, { id: toastId });
    await loadGyms();
  } catch (err) {
    console.error(err);
    toast.error("No se pudo desactivar el gym.", { id: toastId });
  }
};

  // Crear nuevo gym + owner
  const handleCreateGym = async (e) => {
  e.preventDefault();
  setNewGymError("");
  setNewGymSuccess(null);

  const toastId = toast.loading("Creando gym...");

  try {
    setCreatingGym(true);

    const gymRes = await adminClient.post("/admin/gyms", {
      name: newGymForm.gymName.trim(),
    });
    const gymId = gymRes.data.gym.id;

    await adminClient.post("/admin/owners", {
      gymId,
      fullName: newGymForm.ownerName.trim(),
      email: newGymForm.ownerEmail.trim().toLowerCase(),
      password: newGymForm.ownerPassword,
      role: "owner",
    });

    await adminClient.post(`/admin/gyms/${gymId}/manual-activate`, {
      plan: newGymForm.plan,
      days: Number(newGymForm.days),
      amountMxn: null,
      method: "transfer",
      notes: "Alta inicial",
    });

    toast.success(`¡${newGymForm.gymName} creado exitosamente!`, { id: toastId });

    setNewGymSuccess({
      gymId,
      gymName: newGymForm.gymName,
      email: newGymForm.ownerEmail,
      password: newGymForm.ownerPassword,
    });

    setNewGymForm({
      gymName: "",
      ownerName: "",
      ownerEmail: "",
      ownerPassword: "",
      plan: "basic",
      days: "30",
    });

    await loadGyms();
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.message || err?.response?.data?.error;
    toast.error(msg || "No se pudo crear el gym.", { id: toastId });
    setNewGymError(msg || "No se pudo crear el gym.");
  } finally {
    setCreatingGym(false);
  }
};

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">Gimnasios</h1>
          <p className="page-subtitle">
            Gestiona todos los gyms del sistema.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setNewGymModal(true);
            setNewGymError("");
            setNewGymSuccess(null);
          }}
        >
          + Nuevo gym
        </button>
      </div>

      {error && <p style={{ color: "#fecaca", marginTop: 12 }}>{error}</p>}

      

      

      
       {!loading && pendingGyms.length > 0 && (
  <div className="card" style={{
    marginTop: 24,
    border: "1px solid rgba(245,158,11,0.35)",
    background: "rgba(245,158,11,0.06)",
  }}>
    <h2 style={{ color: "#fde68a", marginTop: 0 }}>
      ⏳ Pendientes de aprobación ({pendingGyms.length})
    </h2>
    {pendingGyms.map((g) => (
      <div key={g.id} style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "14px 0", borderBottom: "1px solid rgba(255,255,255,0.06)",
        flexWrap: "wrap", gap: 12,
      }}>
        <div>
          <div style={{ fontWeight: 700, color: "#e5e7eb" }}>{g.name}</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>{g.owner_email || "—"}</div>
        </div>
        
        <div style={{ display: "flex", gap: 8 }}>
          <a
          
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola, vi que te registraste en Zoshia Tech para "${g.name}". ¿Tienes 5 minutos?`)}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ padding: "8px 14px", borderRadius: 12, background: "#25d366", color: "white", fontWeight: 700, fontSize: 13, textDecoration: "none" }}
          >
            📲 WA
          </a>
          <button className="primary-btn" style={{ padding: "8px 14px", fontSize: 13 }} onClick={() => handleApprove(g)}>
            ✅ Aprobar
          </button>
        </div>
      </div>
    ))}
  </div>
)}
      {/* Tabla de gyms */}
      <div className="card" style={{ marginTop: 24 }}>
        {loading ? (
          <p>Cargando gimnasios...</p>
        ) : gyms.length === 0 ? (
          <p style={{ color: "#9ca3af" }}>No hay gimnasios registrados.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Owner</th>
                  <th>Plan</th>
                  <th>Estado</th>
                  <th>Vence</th>
                  <th>Días</th>
                  <th>Miembros</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {gyms.map((g) => {
                  const days = daysUntil(
                    g.manual_access_until || g.trial_ends_at
                  );
                  const isUrgent = days !== null && days <= 7 && days >= 0;
                  const isExpired = days !== null && days < 0;

                  return (
                    <tr key={g.id}>
                      <td style={{ color: "#9ca3af" }}>{g.id}</td>
                      <td style={{ fontWeight: 600 }}>{g.name}</td>
                      <td style={{ fontSize: 12, color: "#9ca3af" }}>
                        {g.owner_email || "—"}
                      </td>
                      <td>{g.plan_name || g.manual_plan || "—"}</td>
                      <td>
                        <span
                          style={{
                            padding: "3px 10px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 700,
                            background: g.is_active
                              ? "rgba(34,197,94,0.15)"
                              : "rgba(239,68,68,0.15)",
                            color: g.is_active ? "#86efac" : "#fca5a5",
                          }}
                        >
                          {g.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td
                        style={{
                          color: isExpired
                            ? "#fca5a5"
                            : isUrgent
                            ? "#fde68a"
                            : "#e5e7eb",
                          fontSize: 13,
                        }}
                      >
                        {formatDate(
                          g.manual_access_until || g.trial_ends_at
                        )}
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          color: isExpired
                            ? "#fca5a5"
                            : isUrgent
                            ? "#fde68a"
                            : "#86efac",
                        }}
                      >
                        {days === null
                          ? "—"
                          : isExpired
                          ? "Vencido"
                          : `${days}d`}
                      </td>
                      <td>{g.total_members ?? 0}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="primary-btn"
                            style={{ padding: "4px 10px", fontSize: 12 }}
                            onClick={() => {
                              setModal({ gym: g });
                              setActivateForm({
                                plan: g.manual_plan || g.plan_name || "premium",
                                days: "30",
                                amountMxn: "",
                                method: "transfer",
                                notes: "",
                              });
                              setActivateError("");
                            }}
                          >
                            Renovar
                          </button>

                          {g.is_active && (
                            <button
                              className="secondary-btn"
                              style={{
                                padding: "4px 10px",
                                fontSize: 12,
                                color: "#fca5a5",
                                borderColor: "rgba(239,68,68,0.25)",
                              }}
                              onClick={() => handleDesactivate(g)}
                            >
                              Desactivar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal renovar/activar */}
      {modal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div
            className="card"
            style={{ width: "min(480px, 95vw)", maxHeight: "90vh", overflowY: "auto" }}
          >
            <h2 style={{ marginTop: 0 }}>
              Renovar — {modal.gym.name}
            </h2>

            <form onSubmit={handleActivate} className="form-grid"
              style={{ gridTemplateColumns: "1fr" }}
            >
              <label>
                Plan
                <select
                  value={activateForm.plan}
                  onChange={(e) =>
                    setActivateForm((p) => ({ ...p, plan: e.target.value }))
                  }
                >
                  <option value="basic">Basic</option>
                  <option value="pro">Pro</option>
                  <option value="premium">Premium</option>
                </select>
              </label>

              <label>
                Días de acceso
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={activateForm.days}
                  onChange={(e) =>
                    setActivateForm((p) => ({ ...p, days: e.target.value }))
                  }
                />
              </label>

              <label>
                Monto cobrado (MXN) — opcional
                <input
                  type="number"
                  min={0}
                  value={activateForm.amountMxn}
                  onChange={(e) =>
                    setActivateForm((p) => ({
                      ...p,
                      amountMxn: e.target.value,
                    }))
                  }
                  placeholder="Ej. 649"
                />
              </label>

              <label>
                Método de pago
                <select
                  value={activateForm.method}
                  onChange={(e) =>
                    setActivateForm((p) => ({ ...p, method: e.target.value }))
                  }
                >
                  <option value="transfer">Transferencia</option>
                  <option value="cash">Efectivo</option>
                  <option value="card">Tarjeta</option>
                </select>
              </label>

              <label>
                Notas — opcional
                <input
                  type="text"
                  value={activateForm.notes}
                  onChange={(e) =>
                    setActivateForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  placeholder="Ej. Renovación abril 2026"
                />
              </label>

              {activateError && (
                <p style={{ color: "#fecaca", margin: 0 }}>{activateError}</p>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={activating}
                  style={{ flex: 1 }}
                >
                  {activating ? "Activando..." : "Confirmar renovación"}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setModal(null)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal nuevo gym */}
      {newGymModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewGymModal(false);
          }}
        >
          <div
            className="card"
            style={{ width: "min(520px, 95vw)", maxHeight: "90vh", overflowY: "auto" }}
          >
            <h2 style={{ marginTop: 0 }}>Nuevo gimnasio</h2>

            {newGymSuccess ? (
              <div>
                <div
                  style={{
                    background: "rgba(34,197,94,0.12)",
                    border: "1px solid rgba(34,197,94,0.35)",
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 16,
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#86efac", marginBottom: 8 }}>
                    ✅ Gym creado exitosamente
                  </div>
                  <p style={{ margin: "4px 0", fontSize: 14 }}>
                    <strong>Gym:</strong> {newGymSuccess.gymName} (ID: {newGymSuccess.gymId})
                  </p>
                  <p style={{ margin: "4px 0", fontSize: 14 }}>
                    <strong>Email:</strong> {newGymSuccess.email}
                  </p>
                  <p style={{ margin: "4px 0", fontSize: 14 }}>
                    <strong>Password:</strong> {newGymSuccess.password}
                  </p>
                  <p style={{ margin: "8px 0 0", fontSize: 12, color: "#9ca3af" }}>
                    Guarda estos datos antes de cerrar.
                  </p>
                </div>

                <button
                  className="secondary-btn"
                  style={{ width: "100%" }}
                  onClick={() => {
                    setNewGymModal(false);
                    setNewGymSuccess(null);
                  }}
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleCreateGym}
                className="form-grid"
                style={{ gridTemplateColumns: "1fr" }}
              >
                <label>
                  Nombre del gym
                  <input
                    type="text"
                    value={newGymForm.gymName}
                    onChange={(e) =>
                      setNewGymForm((p) => ({ ...p, gymName: e.target.value }))
                    }
                    placeholder="Ej. FitZone Gym"
                    required
                  />
                </label>

                <label>
                  Nombre del owner
                  <input
                    type="text"
                    value={newGymForm.ownerName}
                    onChange={(e) =>
                      setNewGymForm((p) => ({
                        ...p,
                        ownerName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Juan Pérez"
                    required
                  />
                </label>

                <label>
                  Email del owner
                  <input
                    type="email"
                    value={newGymForm.ownerEmail}
                    onChange={(e) =>
                      setNewGymForm((p) => ({
                        ...p,
                        ownerEmail: e.target.value,
                      }))
                    }
                    placeholder="owner@gym.com"
                    required
                  />
                </label>

                <label>
                  Password inicial
                  <input
                    type="text"
                    value={newGymForm.ownerPassword}
                    onChange={(e) =>
                      setNewGymForm((p) => ({
                        ...p,
                        ownerPassword: e.target.value,
                      }))
                    }
                    placeholder="Mínimo 8 caracteres"
                    required
                    minLength={8}
                  />
                </label>

                <label>
                  Plan inicial
                  <select
                    value={newGymForm.plan}
                    onChange={(e) =>
                      setNewGymForm((p) => ({ ...p, plan: e.target.value }))
                    }
                  >
                    <option value="basic">Basic</option>
                    <option value="pro">Pro</option>
                    <option value="premium">Premium</option>
                  </select>
                </label>

                <label>
                  Días de acceso
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={newGymForm.days}
                    onChange={(e) =>
                      setNewGymForm((p) => ({ ...p, days: e.target.value }))
                    }
                  />
                </label>

                {newGymError && (
                  <p style={{ color: "#fecaca", margin: 0 }}>{newGymError}</p>
                )}

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={creatingGym}
                    style={{ flex: 1 }}
                  >
                    {creatingGym ? "Creando..." : "Crear gym"}
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setNewGymModal(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}