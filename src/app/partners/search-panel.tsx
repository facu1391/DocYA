"use client";

import { useState } from "react";
import { MapPin, Video } from "lucide-react";
import { partnerApi, PortalError, services, type Consultation } from "./api";
import VisitMap, { type Point } from "./visit-map";
import styles from "./portal.module.css";

export default function SearchPanel({ item, items, onSelect, onCancelled, onRefresh }: {
  item: Consultation;
  items: Consultation[];
  onSelect: (id: string) => void;
  onCancelled: (id: string, creditState: Consultation["credit_state"]) => void;
  onRefresh: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const point: Point | null = item.lat != null && item.lng != null ? [item.lat, item.lng] : null;

  async function cancel() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await partnerApi<{ credit_state: Consultation["credit_state"] }>(`consultations/${item.id}/cancel`, {});
      onCancelled(item.id, result.credit_state);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo cancelar la búsqueda.");
      if (failure instanceof PortalError && (failure.status === 409 || failure.status === 401)) onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.searchCard} aria-label="Búsqueda de médico">
    <div className={styles.searchContent}>
      <div className={styles.searchStatus}><span aria-hidden="true" />Búsqueda activa</div>
      <h2>Buscando médico</h2>
      <p className={styles.searchContext}>{item.patient_name} · {services[item.service]}</p>
      {item.service === "medico_domicilio" && item.direccion && <p className={styles.searchAddress}><MapPin size={17} />{item.direccion}</p>}
      <p className={styles.muted}>El estado se actualiza automáticamente cuando un médico acepta.</p>
      {items.length > 1 && <label className={styles.searchSelect}>Búsqueda en curso
        <select disabled={busy} value={item.id} onChange={(event) => onSelect(event.target.value)}>
          {items.map((search) => <option value={search.id} key={search.id}>{search.patient_name} · {services[search.service]}</option>)}
        </select>
      </label>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {confirming ? <div className={styles.cancelPrompt}>
        <p>¿Cancelar la búsqueda? El crédito reservado volverá a tu cupo.</p>
        <div className={styles.searchActions}>
          <button type="button" className={styles.cancelSearch} onClick={() => void cancel()} disabled={busy}>{busy ? "Cancelando…" : "Confirmar cancelación"}</button>
          <button type="button" className={styles.secondary} onClick={() => setConfirming(false)} disabled={busy}>Seguir buscando</button>
        </div>
      </div> : <button type="button" className={styles.cancelSearch} onClick={() => setConfirming(true)}>Cancelar búsqueda</button>}
    </div>
    {point && item.service === "medico_domicilio" ? <VisitMap point={point} /> :
      <div className={styles.trackingMap} aria-hidden="true">
        <div className={styles.searchBeacon}><span /><span /><i>{item.service === "teleconsulta" ? <Video size={24} /> : <MapPin size={24} />}</i></div>
      </div>}
  </section>;
}
