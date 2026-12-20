"use client";

import { useEffect, useState } from "react";
import type { CountryCode } from "libphonenumber-js";
import InternationalPhoneInput, { normalizePhoneNumber } from "@/components/common/InternationalPhoneInput";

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
  const [needsPhone, setNeedsPhone] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("AR");
  const [choice, setChoice] = useState<boolean>();
  const [phoneError, setPhoneError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setPhone(undefined);
    setNeedsPhone(false);
    if (!token) return;
    const controller = new AbortController();
    fetch(API + "/paciente/avisos-whatsapp", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store", signal: controller.signal,
    }).then(r => r.ok ? r.json() : null).then(data => {
      if (!controller.signal.aborted && data?.available && data.accepted === null) {
        setNeedsPhone(data.needs_phone === true);
        setPhone(data.phone ?? undefined);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [token]);

  async function choose(accepted: boolean) {
    if (!token || busy) return;
    const selectedPhone = needsPhone ? normalizePhoneNumber(newPhone, country) : phone;
    if (!selectedPhone) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(API + "/paciente/avisos-whatsapp", {
        method: "PUT",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ phone: selectedPhone, accepted, correct_phone: needsPhone }),
      });
      if (!response.ok) throw new Error("preference");
      setPhone(undefined);
      setNeedsPhone(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!phone && !needsPhone) return null;
  return (
    <section className="card" aria-label="Avisos por WhatsApp" style={{ padding: 18, marginBottom: 18 }}>
      {needsPhone ? (
        <div style={{ display: "grid", gap: 12 }}>
          <h2>Actualizá tu número de WhatsApp</h2>
          <p>El teléfono de tu cuenta está incompleto o tiene un formato inválido. Elegí tu país e ingresá el número correcto.</p>
          <InternationalPhoneInput country={country} onCountryChange={setCountry} value={newPhone}
            onChange={setNewPhone} background="var(--background)" menuBackground="var(--popover)"
            border="var(--border)" color="var(--foreground)" muted="var(--muted-foreground)" />
          <WhatsappNoticeChoice value={choice} onChange={setChoice} />
          <button type="button" className="btn-primary" disabled={busy || choice === undefined}
            onClick={() => { if (choice !== undefined) void choose(choice); }}>Guardar número y elección</button>
          {phoneError && <p role="alert">Ingresá un número válido para el país seleccionado.</p>}
        </div>
      ) : (
        <>
          <p>{QUESTION}</p>
          <p>Número de tu cuenta: <strong>{phone}</strong></p>
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
            <button type="button" className="btn-primary" disabled={busy} onClick={() => void choose(true)}>Sí</button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => void choose(false)}>No</button>
          </div>
        </>
      )}
      {error && <p role="alert">No pudimos guardar tu elección. Intentá de nuevo.</p>}
    </section>
  );
}
