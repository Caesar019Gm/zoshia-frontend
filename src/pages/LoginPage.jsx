// src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('owner@test.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // 👇 login devuelve el user
      const loggedUser = await login(email, password);

      if (loggedUser.role === 'staff') {
        // staff → directo a escanear QR
        navigate('/scan-checkin');
      } else {
        // owner → dashboard
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setError('Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#020617',
      color: 'white',
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: 360,
          padding: 24,
          borderRadius: 16,
          background: '#020617',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
          border: '1px solid rgba(148,163,184,0.4)',
        }}
      >
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Omenawi Gym POS</h1>
        <p style={{ color: '#94a3b8', marginBottom: 20 }}>Inicia sesión para entrar al panel.</p>

        <label style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #1f2937',
            background: '#020617',
            color: 'white',
            marginBottom: 12,
          }}
        />

        <label style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #1f2937',
            background: '#020617',
            color: 'white',
            marginBottom: 16,
          }}
        />

        {error && (
          <div style={{
            background: 'rgba(248,113,113,0.15)',
            color: '#fecaca',
            padding: 8,
            borderRadius: 8,
            fontSize: 13,
            marginBottom: 12,
          }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 999,
            border: 'none',
            background: loading ? '#4b5563' : '#22c55e',
            color: '#0b1120',
            fontWeight: 600,
            cursor: loading ? 'default' : 'pointer',
            marginTop: 4,
          }}
        >
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
