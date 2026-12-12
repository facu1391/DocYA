"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { ArrowLeft, ArrowRight, ClipboardList, House, LogOut, Plus, RefreshCw, UsersRound, Video } from "lucide-react";
import { partnerApi, PortalError, type Consultation, type History, type Patient, type PatientDirectory, type Portal } from "./api";
import AccessRequest from "./access-request";
import Consultations from "./consultations";
import RequestForm from "./request-form";
import SearchPanel from "./search-panel";
import styles from "./portal.module.css";

const googleClientId = process.env.NEXT_PUBLIC_CARE_PARTNERS_GOOGLE_CLIENT_ID ||
  "327572770521-tom99oocat1tcp9pahlejsar4iu62lhg.apps.googleusercontent.com";

type GoogleWindow = Window & { google?: { accounts: { id: {
  initialize: (config: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
  renderButton: (element: HTMLElement, config: { theme: string; size: string; text: string; locale: string; width: number }) => void;
} } } };

function Login({ onLogin, initialError }: { onLogin: (portal: Portal) => void; initialError: string }) {
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [showApplication, setShowApplication] = useState(false);
  const googleButton = useRef<HTMLDivElement>(null);
  const signingIn = useRef(false);

  const login = useCallback(async (path: "login" | "google", body: object) => {
    if (signingIn.current) return;
    signingIn.current = true;
    setBusy(true);
    setError("");
    try {
      await partnerApi(path, body);
      onLogin(await partnerApi<Portal>("portal"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo iniciar sesión.");
    } finally {
      signingIn.current = false;
      setBusy(false);
    }
  }, [onLogin]);

  useEffect(() => {
    const identity = (window as GoogleWindow).google?.accounts?.id;
    const button = googleButton.current;
    if (!googleReady || !identity || !button) return;
    button.replaceChildren();
    identity.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => { if (credential) void login("google", { credential }); },
    });
    identity.renderButton(button, { theme: "outline", size: "large", text: "continue_with", locale: "es-419", width: Math.min(button.clientWidth, 400) });
  }, [googleReady, login, showApplication]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void login("login", { email: values.get("email"), password: values.get("password") });
  }

  return (
    <div className={styles.loginPage}>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setGoogleReady(true)} />
      <section className={styles.loginPanel}>
        <div className={styles.brand}><Image src="/logo_puclic-light.png" width={104} height={32} alt="DocYa" priority /><span>Partners</span></div>
        <div>
          <h1>Asistencia médica para tus viajeros</h1>
          <p>Coordiná visitas a domicilio, seguí cada atención y consultá la documentación clínica de tus casos.</p>
        </div>
        <Link href="/" className={styles.back}><ArrowLeft size={17} /> Volver a DocYa</Link>
      </section>
      <main className={styles.loginMain}>
        {showApplication ? <AccessRequest onBack={() => setShowApplication(false)} /> : <form className={styles.loginForm} onSubmit={submit}>
          <h2>Ingresá a tu cuenta</h2>
          <p className={styles.muted}>Usá el correo habilitado por DocYa para tu empresa.</p>
          <label>Correo electrónico<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
          <label>Contraseña<input name="password" type="password" autoComplete="current-password" maxLength={72} required /></label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={busy} type="submit">{busy ? "Ingresando…" : "Ingresar"}<ArrowRight size={18} /></button>
          <div className={styles.google} ref={googleButton} aria-label="Acceso con Google" />
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => setShowApplication(true)}>Solicitar acceso</button>
        </form>}
      </main>
    </div>
  );
}

function Patients({ onRequest }: { onRequest: (patient: Patient) => void }) {
  const [directory, setDirectory] = useState<PatientDirectory>();
  const [patient, setPatient] = useState<Patient>();
  const [history, setHistory] = useState<History>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void partnerApi<PatientDirectory>("patients").then((data) => { if (active) setDirectory(data); })
      .catch((failure: Error) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  async function loadPatients(offset: number) {
    setBusy(true);
    setError("");
    try {
      const data = await partnerApi<PatientDirectory>(`patients?offset=${offset}`);
      setDirectory((previous) => ({ ...data, patients: [...(previous?.patients || []), ...data.patients] }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudieron abrir los pacientes.");
    } finally {
      setBusy(false);
    }
  }

  async function open(person: Patient, offset = 0) {
    if (offset === 0) setHistory(undefined);
    setPatient(person);
    setBusy(true);
    setError("");
    try {
      const data = await partnerApi<History>(`patients/${person.id}?offset=${offset}`);
      setHistory((previous) => ({ ...data, consultations: [...(offset ? previous?.consultations || [] : []), ...data.consultations] }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo abrir el historial.");
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.card}>
    {patient ? <>
      <button type="button" className={styles.textButton} disabled={busy} onClick={() => { setPatient(undefined); setError(""); }}><ArrowLeft size={16} /> Pacientes</button>
      <div className={styles.sectionHeading}>
        <div><h2>{patient.name}</h2><p className={styles.muted}>Historial de atenciones gestionadas por tu empresa</p></div>
        <button className={styles.secondary} type="button" onClick={() => onRequest(patient)}><Plus size={16} />Nueva solicitud</button>
      </div>
      {history && <Consultations items={history.consultations} showPatient={false} />}
      {history?.next_offset != null && <button type="button" className={styles.secondary} disabled={busy} onClick={() => void open(patient, history.next_offset!)}>Ver más atenciones</button>}
    </> : <>
      <h2>Pacientes</h2>
      {directory?.patients.length === 0 && <p className={styles.empty}>Los pacientes aparecen acá después de su primera solicitud.</p>}
      <div className={styles.patientList}>{directory?.patients.map((person) => (
        <button className={styles.patientRow} key={person.id} type="button" disabled={busy} onClick={() => void open(person)}>
          <span><strong>{person.name}</strong>{person.document_suffix && <small>Documento terminado en {person.document_suffix}</small>}</span><ArrowRight size={18} />
        </button>
      ))}</div>
      {directory?.next_offset != null && <button type="button" className={styles.secondary} disabled={busy} onClick={() => void loadPatients(directory.next_offset!)}>Ver más pacientes</button>}
    </>}
    {(busy || (!directory && !error)) && <p className={styles.muted} role="status">Cargando…</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
  </section>;
}

type Tab = "atenciones" | "pacientes" | "solicitud";

export default function PartnerPortal() {
  const [portal, setPortal] = useState<Portal | null>();
  const [tab, setTab] = useState<Tab>("atenciones");
  const [selectedPatient, setSelectedPatient] = useState<Patient>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSearch, setSelectedSearch] = useState<string>();
  const sessionGeneration = useRef(0);
  const refreshSequence = useRef(0);

  const refresh = useCallback(async (initial = false, quiet = false) => {
    const generation = sessionGeneration.current;
    const sequence = ++refreshSequence.current;
    const isCurrent = () => generation === sessionGeneration.current && sequence === refreshSequence.current;
    if (!quiet) {
      setRefreshing(true);
      setError("");
    }
    try {
      const current = await partnerApi<Portal>("portal");
      if (isCurrent()) setPortal(current);
    } catch (failure) {
      if (!isCurrent()) return;
      if (failure instanceof PortalError && failure.status === 401) {
        setPortal(null);
        if (!initial) setError("La sesión terminó. Volvé a ingresar.");
      } else if (!quiet) {
        if (initial) setPortal(null);
        setError(failure instanceof Error ? failure.message : "No se pudo actualizar el portal.");
      }
    } finally {
      if (isCurrent()) setRefreshing(false);
    }
  }, []);

  useEffect(() => { void refresh(true); }, [refresh]);

  const activeSearches = portal?.active_searches ?? [];
  const hasSearches = activeSearches.length > 0;
  const activeSearch = activeSearches.find((item) => item.id === selectedSearch) ?? activeSearches[0];
  useEffect(() => {
    if (!hasSearches) return;
    const update = () => { if (document.visibilityState === "visible") void refresh(false, true); };
    const timer = window.setInterval(update, 8000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [hasSearches, refresh]);

  const onLogin = useCallback((data: Portal) => {
    sessionGeneration.current++;
    setPortal(data);
    setRefreshing(false);
    setTab("atenciones");
    setSelectedSearch(undefined);
    setMessage("");
    setError("");
  }, []);

  async function logout() {
    try {
      await partnerApi("logout", {});
      sessionGeneration.current++;
      setPortal(null);
      setSelectedPatient(undefined);
      setRefreshing(false);
      setError("");
    } catch (failure) {
      if (failure instanceof PortalError && failure.status === 401) {
        sessionGeneration.current++;
        setPortal(null);
        setSelectedPatient(undefined);
      } else {
        setError(failure instanceof Error ? failure.message : "No se pudo cerrar la sesión.");
      }
    }
  }

  function changeTab(next: Tab, patient?: Patient) {
    setTab(next);
    setSelectedPatient(patient);
    setMessage("");
  }

  function searchCancelled(id: string, creditState: Consultation["credit_state"]) {
    setPortal((current) => current && ({
      ...current,
      active_searches: (current.active_searches ?? []).filter((item) => item.id !== id),
      consultations: current.consultations.map((item) => item.id === id ? { ...item, estado: "cancelada", credit_state: creditState } : item),
    }));
    setMessage(creditState === "released" ? "Búsqueda cancelada. El crédito volvió a tu cupo." : "Búsqueda cancelada.");
    void refresh();
  }

  if (portal === undefined) return <main className={styles.loading} role="status">Cargando DocYa Partners…</main>;
  if (!portal) return <Login onLogin={onLogin} initialError={error} />;

  return <div className={styles.dashboard}>
    <header className={styles.dashboardHeader}><div className={styles.headerInner}>
      <div className={styles.brand}><Image src="/logo_puclic-light.png" width={104} height={32} alt="DocYa" /><span>Partners</span></div>
      <button type="button" className={styles.signOut} onClick={() => void logout()}><LogOut size={17} />Cerrar sesión</button>
    </div></header>
    <main className={styles.dashboardBody}>
      <div className={styles.sectionHeading}><h1>{portal.name}</h1>
        {tab !== "solicitud" && <button className={styles.primary} type="button" onClick={() => changeTab("solicitud")}><Plus size={18} />Nueva solicitud</button>}
      </div>
      <div className={styles.balances} aria-label="Créditos disponibles">
        <section className={styles.balance}><span className={styles.balanceIcon}><House size={22} /></span><div><p>Domicilios disponibles</p><strong>{portal.medico_domicilio}</strong></div></section>
        {(portal.teleconsulta > 0 || portal.consultations.some((item) => item.service === "teleconsulta")) &&
          <section className={styles.balance}><span className={styles.balanceIcon}><Video size={22} /></span><div><p>Teleconsultas disponibles</p><strong>{portal.teleconsulta}</strong></div></section>}
      </div>
      <nav className={styles.tabs} aria-label="Portal">
        <button type="button" aria-current={tab === "atenciones" ? "page" : undefined} onClick={() => changeTab("atenciones")}><ClipboardList size={17} />Atenciones</button>
        <button type="button" aria-current={tab === "pacientes" ? "page" : undefined} onClick={() => changeTab("pacientes")}><UsersRound size={17} />Pacientes</button>
        {tab === "solicitud" && <button type="button" aria-current="page"><Plus size={17} />Solicitud</button>}
      </nav>
      {message && <p className={styles.success} role="status">{message}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {tab === "atenciones" && <>
        {activeSearch && <SearchPanel key={activeSearch.id} item={activeSearch} items={activeSearches}
          onSelect={setSelectedSearch} onCancelled={searchCancelled} onRefresh={() => void refresh()} />}
        <section className={styles.card}>
        <div className={styles.sectionHeading}><h2>Atenciones recientes</h2>
          <button className={styles.secondary} type="button" onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={16} />{refreshing ? "Actualizando…" : "Actualizar"}</button>
        </div>
        <Consultations items={portal.consultations} />
        </section>
      </>}
      {tab === "pacientes" && <Patients onRequest={(patient) => changeTab("solicitud", patient)} />}
      {tab === "solicitud" && <RequestForm portal={portal} patient={selectedPatient} onClearPatient={() => setSelectedPatient(undefined)} onCreated={(caseId) => {
        changeTab("atenciones");
        setSelectedSearch(caseId);
        setMessage("Solicitud publicada.");
        void refresh();
      }} />}
    </main>
  </div>;
}
