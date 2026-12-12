"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import AddressInput from "@/components/pedir/AddressInput";
import { partnerApi, PortalError, services, type CareService, type Patient, type Portal } from "./api";
import VisitMap, { type Point } from "./visit-map";
import styles from "./portal.module.css";

export default function RequestForm({ portal, patient, onClearPatient, onCreated }: {
  portal: Portal;
  patient?: Patient;
  onClearPatient: () => void;
  onCreated: (caseId: string) => void;
}) {
  const [service, setService] = useState<CareService>(portal.medico_domicilio > 0 || !portal.teleconsulta ? "medico_domicilio" : "teleconsulta");
  const [address, setAddress] = useState("");
  const [provincia, setProvincia] = useState("");
  const [localidad, setLocalidad] = useState("");
  const [point, setPoint] = useState<Point | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pendingRequest = useRef<{ data: string; id: string } | null>(null);
  const home = service === "medico_domicilio";

  const updateAddress = useCallback((next: string) => {
    setAddress(next);
    setPoint(null);
  }, []);

  const selectAddress = useCallback((next: string, lat?: number, lng?: number, province?: string, city?: string) => {
    setAddress(next);
    if (lat !== undefined && lng !== undefined) setPoint([lat, lng]);
    if (province) setProvincia(province);
    if (city) setLocalidad(city);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (home && (!address.trim() || !point)) {
      setError("Completá la dirección y seleccionala en las sugerencias o marcala en el mapa.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const payload = {
      ...(patient ? { patient_id: patient.id } : {
        patient: Object.fromEntries(["full_name", "telefono", "pais", "tipo_documento", "numero_documento", "fecha_nacimiento", "sexo", "email"]
          .map((field) => [field, form.get(field)])),
      }),
      service,
      motivo: form.get("motivo"),
      referencia_externa: form.get("referencia_externa"),
      consentimiento_confirmado: form.get("consentimiento") === "on",
      ...(home && point ? { direccion: address, provincia, localidad, lat: point[0], lng: point[1], indicaciones_domicilio: form.get("indicaciones") } : {}),
    };
    const data = JSON.stringify(payload);
    if (pendingRequest.current?.data !== data) pendingRequest.current = { data, id: crypto.randomUUID() };
    setError("");
    setBusy(true);
    try {
      const { case_id } = await partnerApi<{ case_id: string }>("requests", { ...payload, request_id: pendingRequest.current.id });
      pendingRequest.current = null;
      onCreated(case_id);
    } catch (failure) {
      if (failure instanceof PortalError && failure.status < 500) pendingRequest.current = null;
      setError(failure instanceof Error ? failure.message : "No se pudo enviar la solicitud.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.card} onSubmit={submit}>
      <h2>Nueva solicitud</h2>
      <fieldset className={styles.formSections} disabled={busy}>
        <label>Prestación<select value={service} onChange={(event) => setService(event.target.value as CareService)}>
          <option value="medico_domicilio">{services.medico_domicilio}</option>
          {(portal.teleconsulta > 0 || !home) && <option value="teleconsulta">{services.teleconsulta}</option>}
        </select></label>
        {patient ? (
          <div className={styles.selection}><strong>{patient.name}</strong><button type="button" className={styles.textButton} onClick={onClearPatient}>Cargar otro paciente</button></div>
        ) : (
          <div className={styles.fieldGroup}>
            <h3 className={styles.full}>Datos del paciente</h3>
            <label>Nombre y apellido<input name="full_name" minLength={2} maxLength={150} required /></label>
            <label>Teléfono de contacto<input name="telefono" type="tel" minLength={5} maxLength={40} required /></label>
            <label>Tipo de documento<select name="tipo_documento" defaultValue="pasaporte">
              <option value="pasaporte">Pasaporte</option><option value="dni">DNI</option><option value="ci">Cédula</option><option value="otro">Otro</option>
            </select></label>
            <label>Número de documento<input name="numero_documento" minLength={3} maxLength={50} required /></label>
            <label>País del documento<input name="pais" minLength={2} maxLength={2} pattern="[A-Za-z]{2}" placeholder="AR, BR, US…" required /></label>
            <label>Fecha de nacimiento<input name="fecha_nacimiento" type="date" required /></label>
            <label>Sexo<select name="sexo" defaultValue="" required><option value="" disabled>Seleccionar</option>
              <option value="femenino">Femenino</option><option value="masculino">Masculino</option><option value="otro">Otro</option>
            </select></label>
            <label>Correo del paciente (opcional)<input name="email" type="email" maxLength={254} /></label>
          </div>
        )}
        {home && <div className={styles.fieldGroup}>
          <h3 className={styles.full}>Domicilio de atención</h3>
          <div className={styles.full}>
            <AddressInput dark={false} value={address} ariaLabel="Dirección de atención" placeholder="Calle y número o dirección del hotel" onChange={updateAddress} onPlaceSelect={selectAddress} />
          </div>
          <label>Provincia<input value={provincia} onChange={(event) => setProvincia(event.target.value)} maxLength={100} required /></label>
          <label>Localidad<input value={localidad} onChange={(event) => setLocalidad(event.target.value)} maxLength={100} required /></label>
          <label className={styles.full}>Indicaciones de llegada (opcional)<input name="indicaciones" placeholder="Hotel, habitación, piso o recepción" maxLength={500} /></label>
          <div className={styles.full}>
            <p className={styles.muted}>{point ? "Ubicación marcada. Podés ajustarla en el mapa." : "Marcá en el mapa dónde tiene que ir el médico."}</p>
            <VisitMap point={point} onPick={setPoint} />
          </div>
        </div>}
        <div className={styles.fieldGroup}>
          <label className={styles.full}>Motivo de la atención<textarea name="motivo" maxLength={1000} rows={3} required /></label>
          <label className={styles.full}>Referencia del caso (opcional)<input name="referencia_externa" maxLength={150} /></label>
        </div>
        <label className={styles.check}><input name="consentimiento" type="checkbox" required />El paciente autorizó esta solicitud de atención.</label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {portal[service] <= 0 && <p className={styles.muted}>Sin créditos disponibles para esta prestación. Contactá a DocYa para recargar.</p>}
        <button className={styles.primary} disabled={portal[service] <= 0 || busy}><Send size={17} />{busy ? "Publicando…" : "Publicar solicitud · 1 crédito"}</button>
      </fieldset>
    </form>
  );
}
