// src/components/CloudinaryUpload.jsx
import React, { useState, useRef } from "react";

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export default function CloudinaryUpload({ onUpload, currentPhotoUrl }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentPhotoUrl || null);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    // Validaciones
    if (!file.type.startsWith("image/")) {
      setError("Solo se permiten imágenes.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no puede pesar más de 5MB.");
      return;
    }

    try {
      setUploading(true);
      setError("");

      // Preview inmediato
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(file);

      // Subir a Cloudinary
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", UPLOAD_PRESET);
      formData.append("folder", "gym-members");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      );

      if (!res.ok) throw new Error("Error subiendo imagen");

      const data = await res.json();
      const url = data.secure_url;

      setPreview(url);
      onUpload(url);
    } catch (err) {
      console.error(err);
      setError("No se pudo subir la imagen. Intenta de nuevo.");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => !uploading && inputRef.current?.click()}
        style={{
          width: 120,
          height: 120,
          borderRadius: "50%",
          border: "2px dashed rgba(148,163,184,0.4)",
          display: "grid",
          placeItems: "center",
          cursor: uploading ? "not-allowed" : "pointer",
          overflow: "hidden",
          background: "rgba(15,23,42,0.55)",
          position: "relative",
          transition: "border-color 0.15s",
        }}
        onMouseEnter={(e) => {
          if (!uploading) e.currentTarget.style.borderColor = "#22c55e";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "rgba(148,163,184,0.4)";
        }}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt="Foto del miembro"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
            {/* Overlay al hacer hover */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.5)",
                display: "grid",
                placeItems: "center",
                opacity: 0,
                transition: "opacity 0.15s",
                color: "white",
                fontSize: 12,
                fontWeight: 700,
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = 0}
            >
              Cambiar
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 12 }}>
            {uploading ? (
              <div>Subiendo...</div>
            ) : (
              <>
                <div style={{ fontSize: 28 }}>📷</div>
                <div style={{ marginTop: 4 }}>Subir foto</div>
              </>
            )}
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files[0])}
      />

      {uploading && (
        <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 6 }}>
          Subiendo imagen...
        </p>
      )}

      {error && (
        <p style={{ fontSize: 12, color: "#fecaca", marginTop: 6 }}>
          {error}
        </p>
      )}
    </div>
  );
}