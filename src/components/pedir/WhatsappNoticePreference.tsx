"use client";

import { useEffect, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const QUESTION = "¿Querés recibir un aviso por WhatsApp cuando tengas una receta, certificado u orden médica disponible en DocYa?";

export function useWhatsappNoticeAvailability() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(API + "/paciente/avisos-whatsapp/disponible", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted && data?.available === true) setAvailable(true);
      }).catch(() => {});
    return () => controller.abort();
  }, []);
  return available;
}

export function WhatsappNoticeChoice({ value, onChange }: { value?: boolean; onChange: (value: boolean) => void }) {
  return (
    <fieldset style={{ display: "grid", gap: 8 }}>
      <legend>{QUESTION}</legend>
      {[true, false].map(choice => (
        <label key={String(choice)} style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 36 }}>
          <input type="radio" name="avisos-whatsapp" checked={value === choice} onChange={() => onChange(choice)} />
          {choice ? "Sí" : "No"}
        </label>
      ))}
    </fieldset>
  );
}

export default function WhatsappNoticePreference({ token }: { token?: string }) {
  const [phone, setPhone] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setPhone(undefined);
    if (!token) return;
    const controller = new AbortController();
    fetch(API + "/paciente/avisos-whatsapp", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store", signal: controller.signal,
    }).then(r => r.ok ? r.json() : null).then(data => {
      if (!controller.signal.aborted && data?.available && data.accepted === null) setPhone(data.phone);
    }).catch(() => {});
    return () => controller.abort();
  }, [token]);

  async function choose(accepted: boolean) {
    if (!phone || !token || busy) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(API + "/paciente/avisos-whatsapp", {
        method: "PUT",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ phone, accepted }),
      });
      if (!response.ok) throw new Error("preference");
      setPhone(undefined);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!phone) return null;
  return (
    <section className="card" aria-label="Avisos por WhatsApp" style={{ padding: 18, marginBottom: 18 }}>
      <p>{QUESTION}</p>
      <p>Número de tu cuenta: <strong>{phone}</strong></p>
      <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void choose(true)}>Sí</button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => void choose(false)}>No</button>
      </div>
      {error && <p role="alert">No pudimos guardar tu elección. Intentá de nuevo.</p>}
    </section>
  );
}
