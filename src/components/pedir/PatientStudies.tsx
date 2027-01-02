"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileText, FileUp, ImageIcon, Loader2, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  deletePatientStudy, getPatientStudies, patientStudyPage, prepareStudyFile, studyTitle, uploadPatientStudy,
  type PatientStudies as Studies, type PatientStudy,
} from "@/lib/pedir/patientStudies";
import { usePedirTheme } from "./theme";
import styles from "./PatientStudies.module.css";

const COPY = {
  es: {
    title: "¿Tenés estudios para mostrar?", owner: (name: string) => `Estudios de ${name}`,
    intro: (max: number) => `Subí análisis, informes o imágenes y tu médico los ve en la consulta. Fotos o PDF de hasta 10 MB, hasta ${max} archivos.`,
    consent: "Acepto compartir estos estudios con mi médico",
    consentDetail: (days: number) => `Solo los ve el médico que te atiende en esta teleconsulta, hasta ${days} días después. Se guardan cifrados.`,
    add: "Elegir fotos o PDF", photo: "Foto", ready: "Listo para tu médico", opened: "Tu médico ya lo abrió", uploading: "Subiendo…",
    remove: "Quitar", discard: "Descartar", retry: "Reintentar", full: (max: number) => `Ya cargaste ${max} estudios, el máximo por consulta.`,
    limit: (max: number) => `Podés cargar hasta ${max} estudios por consulta.`,
    tooBig: (name: string) => `“${name}” supera los 10 MB.`, unreadable: (name: string) => `No pudimos leer “${name}”. Subí una foto JPG o PNG, o un PDF.`,
    uploadError: "No pudimos subir el estudio. Probá de nuevo.", removeError: "No pudimos quitar el estudio. Probá de nuevo.",
    askRemove: "¿Quitar este estudio? Se borra y tu médico no va a poder verlo.",
    askHide: "¿Quitar este estudio? Tu médico ya lo abrió: deja de verse, pero DocYa lo conserva como respaldo de tu atención.",
    viewError: "No pudimos abrir el estudio.", previous: "Página anterior", next: "Página siguiente", viewer: "Así lo ve tu médico.",
  },
  en: {
    title: "Do you have test results to share?", owner: (name: string) => `Medical records for ${name}`,
    intro: (max: number) => `Upload lab results, reports or images and your doctor will see them during the consultation. Photos or PDFs up to 10 MB each, ${max} files at most.`,
    consent: "I agree to share these files with my doctor",
    consentDetail: (days: number) => `Only the doctor in this online consultation can see them, for up to ${days} days afterwards. They are stored encrypted.`,
    add: "Choose photos or PDF", photo: "Photo", ready: "Ready for your doctor", opened: "Your doctor has opened it", uploading: "Uploading…",
    remove: "Remove", discard: "Discard", retry: "Try again", full: (max: number) => `You have uploaded ${max} files, the maximum per consultation.`,
    limit: (max: number) => `You can upload up to ${max} files per consultation.`,
    tooBig: (name: string) => `“${name}” is larger than 10 MB.`, unreadable: (name: string) => `We couldn’t read “${name}”. Upload a JPG or PNG photo, or a PDF.`,
    uploadError: "We couldn’t upload the file. Please try again.", removeError: "We couldn’t remove the file. Please try again.",
    askRemove: "Remove this file? It will be deleted and your doctor won’t be able to see it.",
    askHide: "Remove this file? Your doctor has already opened it: it will no longer be shown, but DocYa keeps it as part of your care record.",
    viewError: "We couldn’t open the file.", previous: "Previous page", next: "Next page", viewer: "This is how your doctor sees it.",
  },
};

type Pending = { id: string; title: string; file: Blob; error?: string };

export default function PatientStudies({ consultaId, token, locale }: { consultaId: string; token: string; locale: "es" | "en" }) {
  const t = COPY[locale];
  const { text, muted, dark } = usePedirTheme();
  const [studies, setStudies] = useState<Studies | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [viewing, setViewing] = useState<PatientStudy | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const next = await getPatientStudies(consultaId, token);
      if (!next) return;
      setStudies(next);
      if (next.items.length) setConsent(true);
    } catch { /* La espera sigue igual aunque esto no cargue. */ }
  }, [consultaId, token]);

  useEffect(() => { void load(); }, [load]);

  if (!studies || (!studies.puede_subir && !studies.items.length)) return null;
  const current = studies;
  const available = current.max_archivos - current.items.length - pending.length;

  async function send(queue: Pending[]) {
    setBusy(true);
    setPending(queue.map(item => ({ ...item, error: undefined })));
    for (const item of queue) {
      try {
        await uploadPatientStudy(consultaId, token, { ...item, consent: current.consentimiento }, t.uploadError);
        await load();
        setPending(list => list.filter(other => other.id !== item.id));
      } catch (cause) {
        // Un corte de red llega como TypeError, con un texto que no ayuda.
        const error = cause instanceof Error && !(cause instanceof TypeError) ? cause.message : t.uploadError;
        setPending(list => list.map(other => other.id === item.id ? { ...other, error } : other));
      }
    }
    setBusy(false);
  }

  async function choose(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const problems: string[] = files.length > available ? [t.limit(current.max_archivos)] : [];
    const added: Pending[] = [];
    for (const file of files.slice(0, available)) {
      try {
        const ready = await prepareStudyFile(file, current.max_bytes);
        if (ready.size > current.max_bytes) problems.push(t.tooBig(file.name));
        else added.push({ id: crypto.randomUUID(), file: ready, title: studyTitle(file.name, file.type, current.items.length + pending.length + added.length + 1, t.photo) });
      } catch {
        problems.push(t.unreadable(file.name));
      }
    }
    setMessage(problems.join(" "));
    await send([...pending, ...added]);
  }

  async function remove(study: PatientStudy) {
    if (!window.confirm(study.visto ? t.askHide : t.askRemove)) return;
    setBusy(true);
    setMessage("");
    try {
      await deletePatientStudy(study.id, token, t.removeError);
      await load();
    } catch (cause) {
      setMessage(cause instanceof Error && !(cause instanceof TypeError) ? cause.message : t.removeError);
    }
    setBusy(false);
  }

  return (
    <section className={styles.card} aria-labelledby="patient-studies" style={{ color: text }}>
      <div>
        <h2 id="patient-studies">{current.items.length || pending.length ? t.owner(current.paciente) : t.title}</h2>
        <p style={{ color: muted, marginTop: 6 }}>{t.intro(current.max_archivos)}</p>
      </div>

      {(current.items.length > 0 || pending.length > 0) && <ul className={styles.list} aria-live="polite">
        {current.items.map(study => <li key={study.id} className={styles.item}>
          {study.tipo === "pdf" ? <FileText size={22} aria-hidden="true" /> : <ImageIcon size={22} aria-hidden="true" />}
          <button type="button" className={styles.name} onClick={() => setViewing(study)}>
            <strong>{study.titulo}</strong><small style={{ color: muted }}>{study.visto ? t.opened : t.ready}</small>
          </button>
          <button type="button" className={styles.icon} disabled={busy} aria-label={`${t.remove} ${study.titulo}`} onClick={() => void remove(study)}><Trash2 size={18} aria-hidden="true" /></button>
        </li>)}
        {pending.map(item => <li key={item.id} className={styles.item}>
          <FileUp size={22} aria-hidden="true" />
          <span className={styles.name}>
            <strong>{item.title}</strong><small style={{ color: item.error ? (dark ? "#ffa4a4" : "#b42318") : muted }}>{item.error || t.uploading}</small>
          </span>
          {item.error
            ? <button type="button" className={styles.icon} disabled={busy} aria-label={`${t.discard} ${item.title}`} onClick={() => setPending(list => list.filter(other => other.id !== item.id))}><X size={18} aria-hidden="true" /></button>
            : <span className={styles.icon}><Loader2 size={18} className={styles.spin} aria-hidden="true" /></span>}
        </li>)}
      </ul>}

      {!busy && pending.some(item => item.error) && <button type="button" className={styles.retry} onClick={() => void send(pending)}>{t.retry}</button>}

      {current.puede_subir && <>
        <label className={styles.consent}>
          <input type="checkbox" checked={consent} disabled={busy || current.items.length > 0} onChange={event => setConsent(event.target.checked)} />
          <span><strong>{t.consent}</strong><small style={{ color: muted }}>{t.consentDetail(current.dias_medico)}</small></span>
        </label>
        {available > 0
          ? <button type="button" className={styles.add} disabled={busy || !consent} onClick={() => input.current?.click()}><FileUp size={19} aria-hidden="true" />{t.add}</button>
          : <p style={{ color: muted }}>{t.full(current.max_archivos)}</p>}
        <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,application/pdf" onChange={event => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void choose(files);
        }} />
      </>}
      {message && <p role="alert" style={{ color: dark ? "#ffa4a4" : "#b42318" }}>{message}</p>}

      {viewing && <StudyViewer key={viewing.id} study={viewing} token={token} dark={dark} t={t} onClose={() => setViewing(null)} />}
    </section>
  );
}

function StudyViewer({ study, token, dark, t, onClose }: { study: PatientStudy; token: string; dark: boolean; t: typeof COPY.es; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let created: string | undefined;
    setUrl(undefined);
    setError(false);
    patientStudyPage(study.id, page, token)
      .then(blob => { if (active) setUrl(created = URL.createObjectURL(blob)); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; if (created) URL.revokeObjectURL(created); };
  }, [study.id, page, token]);

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent style={{ background: dark ? "#0c232b" : "#ffffff", color: dark ? "#e9f2f2" : "#142e35", borderColor: dark ? "#28414a" : "#d6e2e5" }}>
        <DialogTitle style={{ overflowWrap: "anywhere", paddingRight: 24 }}>{study.titulo}</DialogTitle>
        <DialogDescription style={{ color: dark ? "#a5b9bd" : "#586e76" }}>{t.viewer}</DialogDescription>
        <div className={styles.viewer}>
          {error ? <p role="alert">{t.viewError}</p>
            // eslint-disable-next-line @next/next/no-img-element -- imagen privada en memoria, no pasa por el optimizador
            : url ? <img src={url} alt={`${study.titulo}, ${page + 1}/${study.paginas}`} />
            : <Loader2 size={28} className={styles.spin} aria-hidden="true" />}
        </div>
        {study.paginas > 1 && <div className={styles.pager}>
          <button type="button" className={styles.icon} aria-label={t.previous} disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft aria-hidden="true" /></button>
          <span>{page + 1} / {study.paginas}</span>
          <button type="button" className={styles.icon} aria-label={t.next} disabled={page + 1 >= study.paginas} onClick={() => setPage(page + 1)}><ChevronRight aria-hidden="true" /></button>
        </div>}
      </DialogContent>
    </Dialog>
  );
}
