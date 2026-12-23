"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Maximize2, RotateCw, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPatientNumber, getPatientCredential, type PatientCredentialData } from "@/lib/pedir/patientCredential";
import styles from "./PatientCredential.module.css";

type Props = { token: string; locale: "es" | "en"; dark: boolean };
type State = { status: "loading" | "error" | "unavailable" | "ready"; data?: PatientCredentialData };

const COPY = {
  es: {
    kind: "Credencial digital", since: "Paciente desde", view: "Ver credencial", number: "N.º de paciente", name: "Nombre y apellido",
    title: "Mi credencial DocYa", close: "Cerrar", loading: "Cargando tu credencial", error: "No pudimos cargar tu credencial.", retry: "Reintentar",
    note: "Te identifica como paciente de DocYa. No es una cobertura médica ni reemplaza tu documento de identidad.",
  },
  en: {
    kind: "Digital credential", since: "Patient since", view: "View credential", number: "Patient number", name: "Full name",
    title: "My DocYa credential", close: "Close", loading: "Loading your credential", error: "We couldn’t load your credential.", retry: "Try again",
    note: "It identifies you as a DocYa patient. It is not health insurance and does not replace your ID document.",
  },
};

/** Curvas finas del fondo: arcos paralelos que nacen en la esquina inferior derecha. */
function Curves() {
  return <svg className={styles.curves} viewBox="0 0 400 252" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    {Array.from({ length: 11 }, (_, i) => (
      <path key={i} d={`M${150 + i * 17} 270 C ${205 + i * 15} ${190 - i * 3}, ${268 + i * 11} ${168 - i * 9}, 420 ${128 - i * 15}`} opacity={0.5 - i * 0.035} />
    ))}
  </svg>;
}

function CredentialFace({ data, locale, expanded = false }: { data: PatientCredentialData; locale: "es" | "en"; expanded?: boolean }) {
  const t = COPY[locale];
  const number = formatPatientNumber(data.patientNumber);
  return <span className={`${styles.face} ${expanded ? styles.expanded : ""}`} data-long={data.fullName.length > 26 || undefined}>
    <Curves />
    <span className={styles.top}>
      <Image src="/docya-logo-blanco.webp" alt="DocYa" width={840} height={275} unoptimized className={styles.logo} />
      <span className={styles.kind}>{t.kind}</span>
    </span>
    <span className={styles.identity}>
      {expanded && <span className={styles.label}>{t.name}</span>}
      <span className={styles.name}>{data.fullName}</span>
    </span>
    <span className={styles.bottom}>
      <span className={styles.data}>
        {expanded && <span className={styles.label}>{t.number}</span>}
        <span className={styles.number}>{number}</span>
      </span>
      {data.registeredYear && <span className={`${styles.data} ${styles.since}`}>
        {expanded ? <><span className={styles.label}>{t.since}</span><span className={styles.year}>{data.registeredYear}</span></> : `${t.since} ${data.registeredYear}`}
      </span>}
      {!expanded && <span className={styles.view}>{t.view}<Maximize2 size={13} strokeWidth={2.2} aria-hidden="true" /></span>}
    </span>
  </span>;
}

export default function PatientCredential({ token, locale, dark }: Props) {
  const t = COPY[locale];
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    getPatientCredential(token)
      .then(data => { if (active) setState(data ? { status: "ready", data } : { status: "unavailable" }); })
      .catch(() => { if (active) setState({ status: "error" }); });
    return () => { active = false; };
  }, [token, attempt]);

  if (state.status === "loading") return <div className={styles.slot} role="status">
    <span className="sr-only">{t.loading}</span>
    <span className={`${styles.face} ${styles.skeleton}`} aria-hidden="true">
      <span className={styles.top}><i style={{ width: "34%", height: 26 }} /><i style={{ width: "26%", height: 9 }} /></span>
      <span className={styles.identity}><i style={{ width: "72%", height: 20 }} /></span>
      <span className={styles.bottom}><i style={{ width: "30%", height: 15 }} /><i style={{ width: "28%", height: 11 }} /></span>
    </span>
  </div>;

  if (state.status === "error") return <div className={styles.slot}>
    <div className={`${styles.face} ${styles.failed}`} role="alert">
      <span>{t.error}</span>
      <button type="button" onClick={retry}><RotateCw size={15} aria-hidden="true" />{t.retry}</button>
    </div>
  </div>;

  if (!state.data) return null;

  return <div className={styles.slot}>
    <Dialog>
      <DialogTrigger className={styles.trigger}><CredentialFace data={state.data} locale={locale} /></DialogTrigger>
      <DialogContent showCloseButton={false} className={styles.dialog} style={{
        background: dark ? "#0c232b" : "#ffffff", color: dark ? "#e9f2f2" : "#142e35", borderColor: dark ? "#28414a" : "#d6e2e5",
      }}>
        <div className={styles.dialogHeader}>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogClose className={styles.close} aria-label={t.close}><X size={20} aria-hidden="true" /></DialogClose>
        </div>
        <CredentialFace data={state.data} locale={locale} expanded />
        <DialogDescription className={styles.note} style={{ color: dark ? "#a5b9bd" : "#586e76" }}>{t.note}</DialogDescription>
      </DialogContent>
    </Dialog>
  </div>;
}
