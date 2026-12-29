"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getCountries } from "libphonenumber-js";
import { useI18n } from "@/lib/i18n/context";
import styles from "./PatientDataCorrection.module.css";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");

type Identity = {
  full_name: string | null; tipo_documento: string | null; numero_documento: string | null;
  pais: string | null; fecha_nacimiento: string | null;
};
type Status = { complete: boolean; data: Identity; request: { status: "pending" | "approved" | "rejected"; after: Identity } | null };

const COPY = {
  es: {
    title: "Mis datos", name: "Nombre y apellido", document: "Documento", number: "Número", birth: "Fecha de nacimiento",
    dni: "DNI", passport: "Pasaporte", other: "Otro", country: "País que emitió el pasaporte", choose: "Seleccioná un país",
    empty: "Sin cargar", usage: "Con estos datos salen tus recetas y certificados.",
    edit: "Corregir mis datos", send: "Enviar para revisar", sending: "Enviando…", cancel: "Cancelar",
    help: "Escribilos como figuran en tu documento. DocYa los revisa antes de cambiarlos.",
    family: "¿La consulta es para un familiar? No cambies tus datos: al pedir atención, elegí «otra persona».",
    pending: "Estamos revisando tu pedido. Te avisamos por correo cuando esté listo.", asked: "Pediste cambiar a:",
    rejected: "No pudimos aprobar tu último pedido. Revisá los datos y mandalos de nuevo, o escribinos por WhatsApp.",
    loadError: "No pudimos cargar tus datos.", retry: "Reintentar", error: "No pudimos enviar el pedido. Probá de nuevo.",
    session: "Tu sesión venció. Volvé a iniciar sesión.",
  },
  en: {
    title: "My details", name: "Full name", document: "ID document", number: "Number", birth: "Date of birth",
    dni: "DNI", passport: "Passport", other: "Other", country: "Passport issuing country", choose: "Select a country",
    empty: "Not provided", usage: "These details appear on your prescriptions and certificates.",
    edit: "Correct my details", send: "Send for review", sending: "Sending…", cancel: "Cancel",
    help: "Enter them as shown on your ID. DocYa reviews them before making the change.",
    family: "Is the visit for a relative? Keep your own details: choose “someone else” when you request care.",
    pending: "We are reviewing your request. We will email you when it is ready.", asked: "You asked to change to:",
    rejected: "We could not approve your last request. Check the details and send them again, or message us on WhatsApp.",
    loadError: "We could not load your details.", retry: "Try again", error: "We could not send your request. Please try again.",
    session: "Your session has expired. Please sign in again.",
  },
} as const;

const showDate = (value: string | null) => value ? value.split("-").reverse().join("/") : null;

export default function PatientDataCorrection({ token, onName }: { token?: string; onName?: (name: string) => void }) {
  const { locale } = useI18n();
  const copy = COPY[locale === "en" ? "en" : "es"];
  const [status, setStatus] = useState<Status>();
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState<Record<keyof Identity, string>>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [today] = useState(() => new Date().toLocaleDateString("sv-SE"));

  const countries = useMemo(() => {
    // The stored country stays in Spanish, as everywhere else in DocYa.
    const names = new Intl.DisplayNames(["es"], { type: "region" });
    return getCountries().map(code => names.of(code) || code).sort((a, b) => a.localeCompare(b, "es"));
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setFailed(false);
    try {
      const response = await fetch(`${API}/paciente/datos-personales`, {
        headers: { Authorization: "Bearer " + token }, cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const next: Status = await response.json();
      setStatus(next);
      if (next.data.full_name) onName?.(next.data.full_name);
    } catch {
      setFailed(true);
    }
  }, [token, onName]);

  useEffect(() => { void load(); }, [load]);

  if (!token) return null;
  if (failed) return <section className={styles.card}><p role="alert">{copy.loadError}</p>
    <button type="button" className={styles.secondary} onClick={() => void load()}>{copy.retry}</button></section>;
  if (!status) return null;

  const kindLabel = (kind: string | null) => kind === "pasaporte" ? copy.passport : kind === "otro" ? copy.other : copy.dni;
  const rows = (data: Identity) => [
    [copy.name, data.full_name],
    [copy.document, data.numero_documento && `${kindLabel(data.tipo_documento)} ${data.numero_documento}${data.tipo_documento === "pasaporte" && data.pais ? ` · ${data.pais}` : ""}`],
    [copy.birth, showDate(data.fecha_nacimiento)],
  ] as const;
  const pending = status.request?.status === "pending" ? status.request : null;
  const current = rows(status.data);
  const requested = pending ? rows(pending.after).filter(([, value], index) => value !== current[index][1]) : [];

  const open = () => {
    const { data } = status;
    setError("");
    setForm({
      full_name: data.full_name ?? "", tipo_documento: data.tipo_documento ?? "dni", numero_documento: data.numero_documento ?? "",
      pais: data.tipo_documento === "pasaporte" ? data.pais ?? "" : "", fecha_nacimiento: data.fecha_nacimiento ?? "",
    });
  };
  const change = (field: keyof Identity) => (event: { target: { value: string } }) =>
    setForm(value => value && { ...value, [field]: event.target.value });

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!form || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`${API}/paciente/datos-personales/correccion`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ ...form, pais: form.tipo_documento === "dni" ? "Argentina" : form.pais }),
      });
      if (!response.ok) {
        const detail = (await response.json().catch(() => ({})))?.detail;
        setError(response.status === 401 ? copy.session : locale === "es" && typeof detail === "string" ? detail : copy.error);
        return;
      }
      setForm(undefined);
      await load();
    } catch {
      setError(copy.error);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="mis-datos">
      <h2 id="mis-datos">{copy.title}</h2>
      {form ? (
        <form className={styles.form} onSubmit={send}>
          <p className={styles.muted}>{copy.help}</p>
          <label>{copy.name}<input required maxLength={120} autoComplete="name" value={form.full_name} onChange={change("full_name")} /></label>
          <div className={styles.document}>
            <label>{copy.document}<select value={form.tipo_documento} onChange={change("tipo_documento")}>
              <option value="dni">{copy.dni}</option><option value="pasaporte">{copy.passport}</option><option value="otro">{copy.other}</option>
            </select></label>
            <label>{copy.number}<input required maxLength={30} inputMode={form.tipo_documento === "dni" ? "numeric" : "text"} value={form.numero_documento} onChange={change("numero_documento")} /></label>
          </div>
          {form.tipo_documento === "pasaporte" && <label>{copy.country}<select required value={form.pais} onChange={change("pais")}>
            <option value="">{copy.choose}</option>
            {form.pais && !countries.includes(form.pais) && <option value={form.pais}>{form.pais}</option>}
            {countries.map(country => <option key={country} value={country}>{country}</option>)}
          </select></label>}
          <label>{copy.birth}<input required type="date" min="1900-01-01" max={today} value={form.fecha_nacimiento} onChange={change("fecha_nacimiento")} /></label>
          <p className={styles.note}>{copy.family}</p>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <button type="submit" className={styles.primary} disabled={sending}>{sending ? copy.sending : copy.send}</button>
          <button type="button" className={styles.secondary} disabled={sending} onClick={() => setForm(undefined)}>{copy.cancel}</button>
        </form>
      ) : (
        <>
          <dl className={styles.rows}>{current.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || copy.empty}</dd></div>)}</dl>
          {pending ? (
            <div role="status" className={styles.note}>
              <p>{copy.pending}</p>
              <p>{copy.asked} <strong>{requested.map(([, value]) => value).join(" · ")}</strong></p>
            </div>
          ) : (
            <>
              <p className={styles.muted}>{copy.usage}</p>
              {status.request?.status === "rejected" && <p role="status" className={styles.note}>{copy.rejected}</p>}
              {status.complete && <button type="button" className={styles.secondary} onClick={open}>{copy.edit}</button>}
            </>
          )}
        </>
      )}
    </section>
  );
}
