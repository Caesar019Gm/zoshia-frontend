// src/pages/MembersPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import toast from 'react-hot-toast';
import { SkeletonTable } from "../components/SkeletonLoader";

function formatDate(isoOrDate) {
  if (!isoOrDate) return "—";

  // Si viene como YYYY-MM-DD (date), lo parseamos seguro sin shift de zona horaria
  if (typeof isoOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    const [y, m, d] = isoOrDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("es-MX", {
      year: "2-digit",
      month: "2-digit",
      day: "2-digit",
    });
  }

  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return "—";

  return dt.toLocaleDateString("es-MX", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  });
}

function genderLabel(g) {
  switch (g) {
    case "male":
      return "Hombre";
    case "female":
      return "Mujer";
    case "non_binary":
      return "No binario";
    case "prefer_not_to_say":
      return "Prefiero no decir";
    default:
      return "—";
  }
}

function MembersPage() {
  const { user } = useAuth();
  const gymId = user?.gymId; // solo para esperar a que esté listo

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    birthDate: "", // YYYY-MM-DD
    gender: "", // male|female|non_binary|prefer_not_to_say
  });

  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(null);

  const fetchMembers = async () => {
    if (!gymId) return;
    try {
      setLoading(true);
      setError("");
      // ✅ Ya NO mandamos gymId por query: el backend usa el gymId del token
      const res = await api.get(`/members`);
      setMembers(res.data);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los miembros.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymId]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // 🔢 Teléfono: sólo dígitos y límite de longitud
    if (name === "phone") {
      const digits = value.replace(/\D/g, "").slice(0, 15);
      setForm((f) => ({ ...f, phone: digits }));
      return;
    }

    // 🧑‍🦱 Nombre completo: recortar espacios y limitar longitud
    if (name === "fullName") {
      const clean = value.replace(/\s+/g, " ").replace(/^\s/, "");
      setForm((f) => ({ ...f, fullName: clean.slice(0, 80) }));
      return;
    }

    // 📧 Email: limitar longitud
    if (name === "email") {
      setForm((f) => ({ ...f, email: value.slice(0, 80) }));
      return;
    }

    // 🗓️ birthDate viene como "YYYY-MM-DD" directo (date input)
    // 🧬 gender viene del select
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  if (!form.fullName.trim()) return;

  const toastId = toast.loading("Creando miembro...");

  try {
    setSaving(true);
    setError("");

    const res = await api.post("/members", {
      fullName: form.fullName,
      email: form.email || null,
      phone: form.phone || null,
      birthDate: form.birthDate || null,
      gender: form.gender || null,
    });

    setMembers((prev) => [res.data, ...prev]);
    setForm({ fullName: "", email: "", phone: "", birthDate: "", gender: "" });
    toast.success("¡Miembro creado correctamente!", { id: toastId });
  } catch (err) {
    console.error(err);
    const msg = err?.response?.data?.error === "members_limit_reached"
      ? "Alcanzaste el límite de miembros de tu plan."
      : "No se pudo crear el miembro.";
    toast.error(msg, { id: toastId });
    setError(msg);
  } finally {
    setSaving(false);
  }
};

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return members;

    return members.filter((m) => {
      const text =
        (m.fullName || "") +
        " " +
        (m.email || "") +
        " " +
        (m.phone || "") +
        " " +
        (m.qrToken || "");
      return text.toLowerCase().includes(term);
    });
  }, [members, search]);

  return (
    <div className="page-wrap">
      <header className="page-header">
        <h1 className="page-title">Miembros</h1>
        <p className="page-subtitle">Gestiona las personas registradas.</p>
      </header>

      {error && <p className="error-text">{error}</p>}

      {/* Formulario nuevo miembro */}
      <section className="card">
        <h2>Nuevo miembro</h2>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Nombre completo
            <input
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Juan Pérez"
              required
              minLength={2}
              maxLength={80}
            />
          </label>

          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="juan@test.com"
              maxLength={80}
            />
          </label>

          <label>
            Teléfono
            <input
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="\d{7,15}"
              value={form.phone}
              onChange={handleChange}
              placeholder="7221234567"
              maxLength={15}
            />
          </label>

          <label>
            Fecha de nacimiento
            <input
              name="birthDate"
              type="date"
              value={form.birthDate}
              onChange={handleChange}
            />
          </label>

          <label>
            Género
            <select name="gender" value={form.gender} onChange={handleChange}>
              <option value="">—</option>
              <option value="male">Hombre</option>
              <option value="female">Mujer</option>
              <option value="non_binary">No binario</option>
              <option value="prefer_not_to_say">Prefiero no decir</option>
            </select>
          </label>

          <button
            type="submit"
            className="primary-btn"
            disabled={
              saving ||
              !form.fullName.trim() ||
              (form.email && !form.email.includes("@"))
            }
          >
            {saving ? "Guardando..." : "Crear miembro"}
          </button>
        </form>
      </section>

      {/* Lista de miembros */}
      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "center",
          }}
        >
          <h2>Miembros registrados</h2>

          <input
            type="text"
            placeholder="Buscar por nombre, email, teléfono o token…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              maxWidth: 320,
              padding: "6px 10px",
              borderRadius: 6,
              border: "1px solid #4b5563",
              background: "#020617",
              color: "#e5e7eb",
            }}
          />
        </div>

          {loading ? (
      <SkeletonTable rows={6} cols={5} />
    ) : filteredMembers.length === 0 ? (
          <p style={{ marginTop: 12 }}>No hay miembros que coincidan.</p>
        ) : (
          <div className="table-wrapper" style={{ marginTop: 12 }}>
            <table className="table" style={{ marginTop: 12 }}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Nacimiento</th>
                  <th>Edad</th>
                  <th>Género</th>
                  <th>QR Token</th>
                  <th>Estado</th>
                  <th>Creado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map((m, index) => (
                  <tr key={m.id}>
                    <td>{index + 1}</td>
                    <td>{m.fullName}</td>
                    <td>{m.email || "—"}</td>
                    <td>{m.phone || "—"}</td>
                    <td>{m.birthDate ? formatDate(m.birthDate) : "—"}</td>
                    <td>{Number.isFinite(m.age) ? m.age : "—"}</td>
                    <td>{genderLabel(m.gender)}</td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                      {m.qrToken}
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(m.qrToken);
                          setCopied(m.id);
                          setTimeout(() => setCopied(null), 1500);
                        }}
                        style={{
                          marginLeft: 8,
                          padding: "2px 6px",
                          fontSize: 11,
                          borderRadius: 4,
                          border: "1px solid #3b82f6",
                          background: "#1e293b",
                          color: copied === m.id ? "#4ade80" : "#93c5fd",
                          cursor: "pointer",
                        }}
                      >
                        {copied === m.id ? "✓ Copiado" : "Copiar"}
                      </button>
                    </td>
                    <td>
                      {m.memberStatus !== "active"
                        ? "Bloqueado"
                        : m.accessStatus === "active"
                          ? "Activo"
                          : "Sin membresía"}
                    </td>
                    <td>{formatDate(m.createdAt)}</td>
                    <td>
                      <Link
                        to={`/members/${m.id}`}
                        className="secondary-btn"
                        style={{ padding: "4px 10px", fontSize: 13 }}
                      >
                        Ver historial
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default MembersPage;
