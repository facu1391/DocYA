"use client";

import { useState } from "react";
import { ChevronDown, Download, FileText } from "lucide-react";
import { partnerApi, services, type Consultation } from "./api";
import styles from "./portal.module.css";

const statusLabels: Record<string, string> = {
  pendiente: "Buscando médico",
  buscando_medico: "Buscando médico",
  aceptada: "Médico asignado",
  asignada: "Médico asignado",
  en_camino: "En camino",
  en_domicilio: "En el domicilio",
  en_videollamada: "En atención",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
};

const creditLabels = { reserved: "Reservado", used: "Consumido", released: "Devuelto" };
const formatDate = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

type ClinicalDocument = { id: number; tipo: string; datos: Record<string, unknown> };

function DocumentValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) return <ul>{value.map((item, index) => <li key={index}><DocumentValue value={item} /></li>)}</ul>;
  if (value && typeof value === "object") {
    return <dl>{Object.entries(value).map(([name, entry]) => <div key={name}><dt>{name.replaceAll("_", " ")}</dt><dd><DocumentValue value={entry} /></dd></div>)}</dl>;
  }
  return value == null ? null : String(value);
}

function Documents({ caseId }: { caseId: string }) {
  const [documents, setDocuments] = useState<ClinicalDocument[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `consultations/${caseId}/documents`;

  async function open() {
    setBusy(true);
    setError("");
    try {
      setDocuments((await partnerApi<{ documents: ClinicalDocument[] }>(path)).documents);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudieron abrir los documentos.");
    } finally {
      setBusy(false);
    }
  }

  async function download(item: ClinicalDocument) {
    setError("");
    try {
      const response = await fetch(`/api/partners/${path}/${item.id}?kind=${encodeURIComponent(item.tipo)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("El documento ya no está disponible. Actualizá la consulta.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `docya-${caseId}-${item.id}.${item.tipo === "Informe clínico" ? "txt" : "html"}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo descargar el documento.");
    }
  }

  return <div className={styles.documents}>
    <button className={styles.secondary} type="button" disabled={busy} onClick={() => documents ? setDocuments(undefined) : void open()}>
      <FileText size={17} />{documents ? "Ocultar documentos" : "Ver documentos"}
    </button>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {documents?.length === 0 && <p className={styles.muted}>Todavía no hay documentos para esta atención.</p>}
    {documents?.map((item) => <section className={styles.document} key={`${item.tipo}-${item.id}`}>
      <h4>{item.tipo}</h4>
      <DocumentValue value={item.datos} />
      <button type="button" className={styles.textButton} onClick={() => void download(item)}><Download size={16} />Descargar</button>
    </section>)}
  </div>;
}

export default function Consultations({ items, showPatient = true }: { items: Consultation[]; showPatient?: boolean }) {
  if (!items.length) return <p className={styles.empty}>Todavía no hay atenciones.</p>;

  return <div className={styles.consultations}>{items.map((item) => (
    <details key={item.id} className={styles.consultation}>
      <summary>
        <span><strong>{showPatient ? item.patient_name : services[item.service]}</strong>
          <small>{formatDate.format(new Date(item.creado_en))}{showPatient && ` · ${services[item.service]}`}</small>
        </span>
        <span className={styles.status} data-status={item.estado}>{statusLabels[item.estado] || item.estado.replaceAll("_", " ")}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className={styles.consultationDetail}>
        <dl>
          <div><dt>Motivo</dt><dd>{item.motivo}</dd></div>
          {item.service === "medico_domicilio" && item.direccion && <div><dt>Dirección</dt><dd>{item.direccion}</dd></div>}
          {item.clinician_name && <div><dt>Profesional</dt><dd>{item.clinician_name}</dd></div>}
          {item.referencia_externa && <div><dt>Referencia</dt><dd>{item.referencia_externa}</dd></div>}
          <div><dt>Crédito</dt><dd>{creditLabels[item.credit_state]}</dd></div>
          {item.fin_atencion && <div><dt>Finalizada</dt><dd>{formatDate.format(new Date(item.fin_atencion))}</dd></div>}
        </dl>
        {item.documents_available ? <Documents caseId={item.id} /> : item.estado === "finalizada" && <p className={styles.muted}>Documentos pendientes de habilitación por DocYa.</p>}
      </div>
    </details>
  ))}</div>;
}
