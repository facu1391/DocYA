import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { partnerApi } from "./api";
import styles from "./portal.module.css";

export default function AccessRequest({ onBack }: { onBack: () => void }) {
  const [country, setCountry] = useState("AR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [received, setReceived] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await partnerApi("applications", Object.fromEntries(values));
      setReceived(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo enviar la solicitud.");
    } finally {
      setBusy(false);
    }
  }

  if (received) return (
    <section className={styles.loginForm}>
      <div className={styles.success} role="status">
        <CheckCircle2 size={22} aria-hidden="true" />
        <h2>Solicitud recibida</h2>
        <p>El acceso queda pendiente hasta que DocYa valide los datos de tu empresa.</p>
      </div>
      <button type="button" className={styles.secondary} onClick={onBack}><ArrowLeft size={17} />Volver al ingreso</button>
    </section>
  );

  return (
    <form className={styles.loginForm} onSubmit={submit}>
      <button type="button" className={styles.textButton} onClick={onBack} disabled={busy}><ArrowLeft size={17} />Volver al ingreso</button>
      <h2>Solicitar acceso</h2>
      <p className={styles.muted}>Completá los datos de tu empresa para que DocYa pueda validar tu solicitud.</p>
      <label>Razón social<input name="company_name" autoComplete="organization" minLength={2} maxLength={150} required /></label>
      <div className={styles.accessFields}>
        <label>País de registro<input name="tax_country" value={country} onChange={(event) => setCountry(event.target.value.toUpperCase())} minLength={2} maxLength={2} pattern="[A-Za-z]{2}" placeholder="Ej. AR" aria-describedby="country-code-help" required />
          <small id="country-code-help" className={styles.muted}>Código de dos letras. Ej. AR, BR, US.</small>
        </label>
        <label>{country === "AR" ? "CUIT" : "Identificación fiscal"}<input name="tax_id" minLength={3} maxLength={60} placeholder={country === "AR" ? "11 dígitos" : undefined} required /></label>
      </div>
      <label>Nombre del contacto<input name="contact_name" autoComplete="name" minLength={2} maxLength={150} required /></label>
      <label>Correo de acceso<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Teléfono de contacto (opcional)<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.primary} disabled={busy} type="submit">{busy ? "Enviando…" : "Enviar solicitud"}<ArrowRight size={18} /></button>
    </form>
  );
}
