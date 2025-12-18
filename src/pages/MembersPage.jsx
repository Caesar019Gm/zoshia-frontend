// src/pages/MembersPage.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

function formatDate(iso) {
if (!iso) return "—";
const d = new Date(iso);
return d.toLocaleDateString("es-MX", {
year: "2-digit",
month: "2-digit",
day: "2-digit",
});
}

function MembersPage() {
const { user } = useAuth();
const [members, setMembers] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

const [form, setForm] = useState({
fullName: "",
email: "",
phone: "",
});
const [saving, setSaving] = useState(false);

const [search, setSearch] = useState("");
const [copied, setCopied] = useState(null); // 👈 para feedback de “Copiado”

const gymId = user?.gymId; // lo usamos para GET

const fetchMembers = async () => {
if (!gymId) return;
try {
setLoading(true);
setError("");
const res = await api.get(`/members`, {
params: { gymId },
});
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
    const digits = value.replace(/\D/g, "").slice(0, 15); // máx 15 dígitos
    setForm((f) => ({ ...f, phone: digits }));
    return;
  }

  // 🧑‍🦱 Nombre completo: recortar espacios y limitar longitud
  if (name === "fullName") {
    const clean = value
      .replace(/\s+/g, " ")   // espacios múltiples → 1 espacio
      .replace(/^\s/, "");    // sin espacio al inicio

    setForm((f) => ({ ...f, fullName: clean.slice(0, 80) })); // máx 80 chars
    return;
  }

  // 📧 Email: sólo limitar longitud
  if (name === "email") {
    setForm((f) => ({ ...f, email: value.slice(0, 80) }));
    return;
  }

  setForm((f) => ({ ...f, [name]: value }));
};


const handleSubmit = async (e) => {
e.preventDefault();
if (!form.fullName.trim()) return;


try {
  setSaving(true);
  setError("");

  const res = await api.post("/members", {
    fullName: form.fullName,
    email: form.email || null,
    phone: form.phone || null,
  });

  setMembers((prev) => [res.data, ...prev]);
  setForm({ fullName: "", email: "", phone: "" });
} catch (err) {
  console.error(err);
  setError("No se pudo crear el miembro.");
} finally {
  setSaving(false);
}



};

// 🔍 Filtro de búsqueda
const filteredMembers = members.filter((m) => {
const term = search.toLowerCase();
if (!term) return true;
const text =
(m.fullName || "") +
" " +
(m.email || "") +
" " +
(m.phone || "");
return text.toLowerCase().includes(term);
});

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
        inputMode="numeric"      // teclado numérico en móvil
        pattern="\d{7,15}"       // 7 a 15 dígitos
        value={form.phone}
        onChange={handleChange}
        placeholder="7221234567"
        maxLength={15}
      />
    </label>

    <button
      type="submit"
      disabled={
        saving ||
        !form.fullName.trim() ||    // sin nombre no deja
        (form.email && !form.email.includes("@")) // validación muy básica extra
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
        placeholder="Buscar por nombre, email o teléfono…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          maxWidth: 260,
          padding: "6px 10px",
          borderRadius: 6,
          border: "1px solid #4b5563",
          background: "#020617",
          color: "#e5e7eb",
        }}
      />
    </div>

    {loading ? (
      <p style={{ marginTop: 12 }}>Cargando...</p>
    ) : filteredMembers.length === 0 ? (
      <p style={{ marginTop: 12 }}>No hay miembros que coincidan.</p>
    ) : (
      <div className="table-wrapper"
      style={{marginTop: 12}}>
      <table className="table" style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Email</th>
            <th>Teléfono</th>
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
              <td>{m.status}</td>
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