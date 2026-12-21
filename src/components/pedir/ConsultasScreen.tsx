"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  HeartPulse,
  Home,
  Loader2,
  MapPin,
  RefreshCw,
  Stethoscope,
  UserCheck,
  Video,
  XCircle,
} from "lucide-react";
import { usePedirTheme } from "./theme";
import { useI18n } from "@/lib/i18n/context";
import { isPatientTokenUsable, requestPatientLogin } from "@/lib/pedir/session";
import type { es } from "@/lib/i18n/translations/es";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");

type Translations = typeof es;

type PedirUser = { id: string; full_name: string; email: string; perfil_completo: boolean; access_token?: string };

type HistoriaConsulta = {
  consulta_id?: number | string;
  id?: number | string;
  fecha_consulta?: string;
  creado_en?: string;
  motivo?: string;
  estado?: string;
  medico?: string;
  medico_nombre?: string;
  tipo?: string;
  tipo_profesional?: string;
  historia_clinica?: string | Record<string, unknown> | null;
  fecha_nota?: string | null;
  categoria_consulta?: string;
  family_member_id?: number | null;
  paciente_nombre?: string | null;
  paciente_dni?: string | null;
  paciente_fecha_nacimiento?: string | null;
  responsable_vinculo?: string | null;
};

type ConsultaActiva = {
  activa?: boolean;
  id?: number | string;
  estado?: string;
  motivo?: string;
  direccion?: string;
  tipo?: string;
  medico_nombre?: string;
  medico_matricula?: string;
  canal_atencion?: string;
  video_url?: string | null;
  daily_room_url?: string | null;
};

type ArchivoPaciente = {
  kind?: string;
  tipo?: string;
  id?: number | string;
  consulta_id?: number | string | null;
  fecha?: string;
  doctor?: string;
  especialidad?: string | null;
  url?: string;
};

function estadoMeta(estado: string | undefined, estados: Record<string, string>) {
  const key = (estado || "pendiente").toLowerCase();
  if (key === "finalizada") return { label: estados.finalizada, color: "#22c55e", Icon: CheckCircle2 };
  if (key.includes("cancelada") || key === "pago_no_autorizado") return { label: key === "pago_no_autorizado" ? estados.pagoNoAutorizado : estados.cancelada, color: "#f87171", Icon: XCircle };
  if (key === "aceptada") return { label: estados.asignado, color: "#38bdf8", Icon: UserCheck };
  if (key === "en_camino") return { label: estados.enCamino, color: "#2dd4bf", Icon: MapPin };
  if (key === "en_domicilio") return { label: estados.enDomicilio, color: "#14b8a6", Icon: Home };
  if (key === "en_curso" || key === "en_videollamada") return { label: estados.enCurso, color: "#818cf8", Icon: Activity };
  return { label: estados.pendiente, color: "#fbbf24", Icon: Loader2 };
}

function tipoMeta(tipo: string | undefined, tipoLabels: Record<string, string>) {
  const key = (tipo || "").toLowerCase();
  if (key === "teleconsulta") return { label: tipoLabels.teleconsulta, Icon: Video, color: "#818cf8" };
  if (key === "enfermero") return { label: tipoLabels.enfermeria, Icon: HeartPulse, color: "#f472b6" };
  return { label: tipoLabels.medico, Icon: Stethoscope, color: "#00b3a6" };
}

function parseHistoria(raw: HistoriaConsulta["historia_clinica"]) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function textValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function fechaCorta(value?: string | null) {
  if (!value) return "-";
  const raw = value.toString();
  const iso = raw.includes("T") ? raw.split("T")[0] : raw.split(" ")[0];
  return iso || raw;
}

export default function ConsultasScreen({ soloDocumentos = false }: { soloDocumentos?: boolean }) {
  const router = useRouter();
  const { t } = useI18n();
  const theme = usePedirTheme();
  const { bg, text, muted, border, brandBorder, surface, headerBg, logo } = theme;

  const [user, setUser] = useState<PedirUser | null>(null);
  const [historial, setHistorial] = useState<HistoriaConsulta[]>([]);
  const [activa, setActiva] = useState<ConsultaActiva | null>(null);
  const [archivos, setArchivos] = useState<ArchivoPaciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"historial" | "documentos">(soloDocumentos ? "documentos" : "historial");

  const login = useCallback((expired = false) => {
    if (soloDocumentos) {
      sessionStorage.removeItem("docya:document-return");
      sessionStorage.setItem("docya:documents-return", "1");
    }
    if (expired) requestPatientLogin();
    router.replace("/pedir");
  }, [router, soloDocumentos]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("pedir_user") || "null") as PedirUser | null;
      if (!stored || (soloDocumentos && !isPatientTokenUsable(stored.access_token))) {
        login(Boolean(stored?.access_token));
        return;
      }
      setUser(stored);
    } catch {
      login();
    }
  }, [login, soloDocumentos]);

  const cargar = useCallback(async (patient: PedirUser, signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      if (soloDocumentos) {
        const response = await fetch(`${API}/paciente/mis-documentos`, {
          headers: { Authorization: "Bearer " + patient.access_token },
          cache: "no-store", signal,
        });
        if (signal?.aborted) return;
        if (response.status === 401) return login(true);
        if (!response.ok) throw new Error("No pudimos cargar tus documentos.");
        const items = await response.json();
        if (!Array.isArray(items)) throw new Error("No pudimos cargar tus documentos.");
        if (!signal?.aborted) setArchivos(items);
        return;
      }

      const pacienteId = patient.id;
      const [histRes, activaRes, archivosRes] = await Promise.all([
        fetch(`${API}/pacientes/${pacienteId}/historia_clinica`, { cache: "no-store", signal }),
        fetch(`${API}/pacientes/${pacienteId}/consulta_activa`, { cache: "no-store", signal }).catch(() => null),
        fetch(`${API}/pacientes/${pacienteId}/archivos`, { cache: "no-store", signal }).catch(() => null),
      ]);
      if (signal?.aborted) return;

      if (!histRes.ok) throw new Error(`No se pudo cargar el historial (${histRes.status})`);
      const histData = await histRes.json();
      setHistorial(Array.isArray(histData) ? histData : []);

      if (activaRes?.ok) {
        const activaData = await activaRes.json();
        setActiva(activaData?.activa ? activaData : null);
      } else {
        setActiva(null);
      }

      if (archivosRes?.ok) {
        const archivosData = await archivosRes.json();
        setArchivos(Array.isArray(archivosData) ? archivosData : []);
      } else {
        setArchivos([]);
      }
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : "No se pudo cargar el historial");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [login, soloDocumentos]);

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    void cargar(user, controller.signal);
    return () => controller.abort();
  }, [user, cargar]);

  const stats = useMemo(() => {
    const finalizadas = historial.filter(c => (c.estado || "").toLowerCase() === "finalizada").length;
    return { total: historial.length, finalizadas, documentos: archivos.length };
  }, [historial, archivos.length]);

  if (!user) return null;

  return (
    <div style={{ minHeight: "100vh", background: bg, color: text, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      <header style={{ borderBottom: `1px solid ${brandBorder}`, background: headerBg, backdropFilter: "blur(14px)", position: "sticky", top: 0, zIndex: 50, padding: "0 18px" }}>
        <div style={{ maxWidth: 920, margin: "0 auto", height: 62, display: "flex", alignItems: "center", gap: 14 }}>
          <Link href="/pedir" style={{ color: muted, display: "flex", alignItems: "center", flexShrink: 0 }}>
            <ArrowLeft size={22} />
          </Link>
          <Image src={logo} alt="DocYa" width={86} height={28} style={{ width: 86, height: "auto", maxHeight: 28, objectFit: "contain", display: "block", flexShrink: 0 }} />
          <div style={{ flex: 1 }} />
          <button onClick={() => void cargar(user)} style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${border}`, background: "transparent", color: muted, borderRadius: 999, padding: "8px 12px", cursor: "pointer", fontWeight: 700, fontFamily: "inherit" }}>
            <RefreshCw size={15} />
            {t.consultas.actualizar}
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 920, margin: "0 auto", padding: "28px 20px 80px" }}>
        <section style={{ position: "relative", overflow: "hidden", borderRadius: 26, border: `1.5px solid ${brandBorder}`, background: surface, padding: "24px 22px", marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
            <div style={{ width: 54, height: 54, borderRadius: 18, background: "linear-gradient(135deg, #00b3a6, #2dd4bf)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 8px 24px rgba(0,179,166,0.32)" }}>
              <ClipboardList size={28} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 12, fontWeight: 800, color: "#2dd4bf", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 8 }}>{soloDocumentos ? t.consultas.documentos : t.consultas.historiaClinica}</p>
              <h1 style={{ fontSize: "clamp(26px, 5vw, 38px)", fontWeight: 950, lineHeight: 1.1, marginBottom: 10, color: "#2dd4bf" }}>
                {soloDocumentos ? t.consultas.misDocumentos : t.consultas.misConsultas}
              </h1>
              <p style={{ color: muted, fontSize: 15, lineHeight: 1.55 }}>
                {soloDocumentos ? t.consultas.documentosDesc : t.consultas.misConsultasDesc}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
            {!soloDocumentos && <>
            <InfoChip label={t.consultas.consultas} value={String(stats.total)} icon={<FileText size={15} />} color="#2dd4bf" theme={theme} />
            <InfoChip label={t.consultas.finalizadas} value={String(stats.finalizadas)} icon={<CheckCircle2 size={15} />} color="#22c55e" theme={theme} />
            </>}
            <InfoChip label={t.consultas.documentos} value={String(stats.documentos)} icon={<Download size={15} />} color="#38bdf8" theme={theme} />
            <InfoChip label={t.consultas.paciente} value={user.full_name.split(" ")[0] || t.consultas.activo} icon={<UserCheck size={15} />} color="#38bdf8" theme={theme} />
          </div>
        </section>

        {activa && <ActivaCard activa={activa} theme={theme} t={t} />}

        {!soloDocumentos && <div
          style={{
            display: "flex",
            gap: 4,
            padding: 4,
            borderRadius: 18,
            border: `1px solid ${border}`,
            background: theme.inputBg,
            marginBottom: 20,
          }}
        >
          {([
            { key: "historial", label: `${t.consultas.historial} (${historial.length})` },
            { key: "documentos", label: `${t.consultas.documentos} (${archivos.length})` },
          ] as const).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                flex: 1,
                border: tab === key ? "1px solid #2dd4bf" : "1px solid transparent",
                background: tab === key ? "rgba(45,212,191,0.14)" : "transparent",
                color: tab === key ? "#2dd4bf" : muted,
                borderRadius: 14,
                padding: "10px 14px",
                fontSize: 13,
                fontWeight: 900,
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s",
              }}
            >
              {label}
            </button>
          ))}
        </div>}

        {/* Tab: Historial */}
        {!soloDocumentos && tab === "historial" && (
          loading ? (
            <div style={{ padding: "60px 0", display: "flex", justifyContent: "center", color: "#2dd4bf" }}>
              <Loader2 size={34} className="animate-spin" />
            </div>
          ) : error ? (
            <EmptyState theme={theme} title={t.consultas.errorCargar} text={error} action={<button onClick={() => void cargar(user)} style={{ border: "none", borderRadius: 14, background: "linear-gradient(90deg,#00b3a6,#2dd4bf)", color: "#fff", padding: "12px 18px", fontWeight: 800, cursor: "pointer" }}>{t.consultas.reintentar}</button>} />
          ) : historial.length === 0 ? (
            <EmptyState theme={theme} title={t.consultas.sinConsultas} text={t.consultas.sinConsultasDesc} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {historial.map((consulta, index) => (
                <ConsultaCard key={`${consulta.consulta_id ?? consulta.id ?? index}`} consulta={consulta} theme={theme} t={t} />
              ))}
            </div>
          )
        )}

        {/* Tab: Documentos */}
        {tab === "documentos" && (
          loading ? (
            <div style={{ padding: "60px 0", display: "flex", justifyContent: "center", color: "#2dd4bf" }}>
              <Loader2 size={34} className="animate-spin" />
            </div>
          ) : error && soloDocumentos ? (
            <EmptyState theme={theme} title={t.consultas.errorCargar} text={error}
              action={<button type="button" onClick={() => void cargar(user)}>{t.consultas.reintentar}</button>} />
          ) : (
            <DocumentosSection archivos={archivos} theme={theme} t={t} library={soloDocumentos} />
          )
        )}
      </main>
    </div>
  );
}

function DocumentosSection({ archivos, theme, t, library }: {
  archivos: ArchivoPaciente[];
  theme: ReturnType<typeof usePedirTheme>;
  t: Translations;
  library?: boolean;
}) {
  const [tab, setTab] = useState<"recetas" | "certificados" | "ordenes">("recetas");
  const recetas = archivos.filter(archivo => (archivo.tipo || "").toLowerCase().includes("receta"));
  const certificados = archivos.filter(archivo => (archivo.tipo || "").toLowerCase().includes("certificado"));
  const ordenes = archivos.filter(archivo => {
    const tipo = (archivo.tipo || "").toLowerCase();
    return tipo.includes("orden") || tipo.includes("laboratorio") || tipo.includes("imagen") || tipo.includes("derivacion") || tipo.includes("derivación");
  });
  const visibles = library ? archivos : tab === "recetas" ? recetas : tab === "certificados" ? certificados : ordenes;

  return (
    <section style={{ borderRadius: 24, border: `1px solid ${theme.border}`, background: theme.cardBg, padding: "18px", marginBottom: 20, boxShadow: "0 14px 40px rgba(0,0,0,0.08)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        {!library && <div>
          <p style={{ color: "#2dd4bf", fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 6 }}>{t.consultas.documentosSection}</p>
          <h2 style={{ color: theme.text, fontSize: 20, fontWeight: 950, marginBottom: 5 }}>{t.consultas.recetasCertificados}</h2>
          <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.5 }}>{t.consultas.documentosDesc}</p>
        </div>}
        {!library && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: 4, borderRadius: 16, border: `1px solid ${theme.border}`, background: theme.inputBg }}>
          <DocTab active={tab === "recetas"} onClick={() => setTab("recetas")} label={`${t.consultas.recetas} (${recetas.length})`} theme={theme} />
          <DocTab active={tab === "certificados"} onClick={() => setTab("certificados")} label={`${t.consultas.certificados} (${certificados.length})`} theme={theme} />
          <DocTab active={tab === "ordenes"} onClick={() => setTab("ordenes")} label={`${t.consultas.ordenes} (${ordenes.length})`} theme={theme} />
        </div>}
      </div>

      <aside style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "16px", marginBottom: 18, borderRadius: 14, border: `1px solid ${theme.brandBorder}`, background: theme.dark ? "#0b2028" : "#f4f9f8" }}>
        <Clock3 size={20} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: theme.dark ? "#87c9c0" : "#21766d" }} />
        <div>
          <h3 style={{ margin: "0 0 6px", color: theme.text, fontSize: 14, fontWeight: 700 }}>{t.consultas.documentosPreparacionTitulo}</h3>
          <p style={{ margin: 0, color: theme.muted, fontSize: 13, lineHeight: 1.6 }}>{t.consultas.documentosPreparacionMensaje}</p>
          <p style={{ margin: "8px 0 0", color: theme.muted, fontSize: 13, lineHeight: 1.6 }}>{t.consultas.documentosPreparacionSoporte} <a href="https://wa.me/5491168700607" target="_blank" rel="noreferrer" style={{ color: theme.dark ? "#87c9c0" : "#21766d", textDecoration: "underline", textUnderlineOffset: 3 }}>{t.consultas.documentosContactarSoporte}</a></p>
        </div>
      </aside>

      {visibles.length === 0 ? (
        <div style={{ borderRadius: 18, border: `1px dashed ${theme.border}`, background: theme.inputBg, padding: "22px 16px", textAlign: "center" }}>
          <FileText size={34} color={theme.muted} style={{ margin: "0 auto 10px" }} />
          <p style={{ color: theme.text, fontSize: 15, fontWeight: 850, marginBottom: 5 }}>
            {library ? t.consultas.sinDocumentos : tab === "recetas" ? t.consultas.sinRecetas : tab === "certificados" ? t.consultas.sinCertificados : t.consultas.sinOrdenes}
          </p>
          <p style={{ color: theme.muted, fontSize: 13, lineHeight: 1.45 }}>{t.consultas.documentoApareceAca}</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {visibles.map((archivo, index) => (
            <DocumentoCard key={`${archivo.kind ?? archivo.tipo}-${archivo.id ?? index}-${archivo.fecha ?? ""}`} archivo={archivo} theme={theme} t={t} library={library} />
          ))}
        </div>
      )}
    </section>
  );
}

function DocTab({ active, onClick, label, theme }: { active: boolean; onClick: () => void; label: string; theme: ReturnType<typeof usePedirTheme> }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      style={{
        border: `1px solid ${active ? "#2dd4bf" : "transparent"}`,
        background: active ? "rgba(45, 212, 191, 0.14)" : "transparent",
        color: active ? "#2dd4bf" : theme.muted,
        borderRadius: 12,
        padding: "9px 12px",
        fontSize: 13,
        fontWeight: 900,
        cursor: "pointer",
        fontFamily: "inherit",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </button>
  );
}

function DocumentoCard({ archivo, theme, t, library }: { archivo: ArchivoPaciente; theme: ReturnType<typeof usePedirTheme>; t: Translations; library?: boolean }) {
  const href = library && archivo.kind && archivo.id != null
    ? `/pedir/documento#${archivo.kind}/${archivo.id}`
    : archivo.url;
  const tipo = (archivo.tipo || "").toLowerCase();
  const esReceta = tipo.includes("receta");
  const esOrden = tipo.includes("orden") || tipo.includes("laboratorio") || tipo.includes("imagen") || tipo.includes("derivacion") || tipo.includes("derivación");
  const color = esReceta ? "#818cf8" : esOrden ? "#38bdf8" : "#22c55e";
  const titulo = esReceta ? t.consultas.recetaDigital : esOrden ? t.consultas.ordenMedica : t.consultas.certificadoMedico;
  const detalle = [archivo.doctor, archivo.especialidad].filter(Boolean).join(" - ") || t.consultas.profesionalDocYa;

  return (
    <article style={{ borderRadius: 18, border: `1px solid ${theme.border}`, background: theme.inputBg, padding: "14px", display: "flex", alignItems: "center", gap: 13 }}>
      <div style={{ width: 44, height: 44, borderRadius: 15, background: `${color}18`, border: `1px solid ${color}40`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <FileText size={23} color={color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
          <h3 style={{ color: theme.text, fontSize: 16, fontWeight: 900 }}>{titulo}</h3>
          {archivo.id != null && <span style={{ color, background: `${color}14`, borderRadius: 999, padding: "4px 8px", fontSize: 11, fontWeight: 900 }}>#{archivo.id}</span>}
        </div>
        <p style={{ color: theme.muted, fontSize: 13, lineHeight: 1.4 }}>{detalle}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <InfoChip label={t.consultas.fecha} value={fechaCorta(archivo.fecha)} icon={<Calendar size={15} />} color="#2dd4bf" theme={theme} />
          {archivo.consulta_id != null && <InfoChip label={t.consultas.consulta} value={String(archivo.consulta_id)} icon={<ClipboardList size={15} />} color="#38bdf8" theme={theme} />}
        </div>
      </div>
      {href && (
        <a href={href} target={library ? undefined : "_blank"} rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 14, background: "linear-gradient(90deg,#00b3a6,#2dd4bf)", color: "#fff", padding: "11px 13px", fontSize: 13, fontWeight: 900, textDecoration: "none", flexShrink: 0 }}>
          {t.consultas.ver}
          <ExternalLink size={15} />
        </a>
      )}
    </article>
  );
}

function InfoChip({ label, value, icon, color, theme }: { label: string; value: string; icon: React.ReactNode; color: string; theme: ReturnType<typeof usePedirTheme> }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8, border: `1px solid ${color}30`, background: `${color}12`, color: theme.text, borderRadius: 999, padding: "8px 12px", fontSize: 12, fontWeight: 800 }}>
      <span style={{ color, display: "flex" }}>{icon}</span>
      {label}: {value}
    </div>
  );
}

function ActivaCard({ activa, theme, t }: { activa: ConsultaActiva; theme: ReturnType<typeof usePedirTheme>; t: Translations }) {
  const meta = estadoMeta(activa.estado, t.consultas.estados);
  const tipo = tipoMeta(activa.tipo, t.consultas.tipoLabels);
  const trackingHref = `/pedir/buscando?consulta_id=${activa.id}&tipo=${activa.tipo || "medico"}`;
  return (
    <article style={{ borderRadius: 22, border: `1.5px solid ${meta.color}55`, background: `${meta.color}10`, padding: "18px", marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <div style={{ width: 46, height: 46, borderRadius: 16, background: `${meta.color}20`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <meta.Icon size={24} color={meta.color} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ color: meta.color, fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 4 }}>{t.consultas.consultaActiva}</p>
          <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 6, color: theme.text }}>{meta.label}</h2>
          <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.45 }}>{activa.motivo || t.consultas.consultaEnProceso}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <InfoChip label={t.consultas.tipo} value={tipo.label} icon={<tipo.Icon size={15} />} color={tipo.color} theme={theme} />
            {activa.medico_nombre && <InfoChip label={t.consultas.profesionalLabel} value={activa.medico_nombre} icon={<UserCheck size={15} />} color="#38bdf8" theme={theme} />}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <Link href={trackingHref} style={{ flex: "1 1 180px", textAlign: "center", borderRadius: 14, background: "linear-gradient(90deg,#00b3a6,#2dd4bf)", color: "#fff", padding: "13px 16px", fontWeight: 850, textDecoration: "none" }}>
          {t.consultas.verSeguimiento}
        </Link>
        {(activa.video_url || activa.daily_room_url) && (
          <Link href={`/pedir/videollamada?consulta_id=${activa.id}&video_url=${encodeURIComponent(activa.video_url || activa.daily_room_url || "")}&medico=${encodeURIComponent(activa.medico_nombre || "")}`} style={{ flex: "1 1 180px", textAlign: "center", borderRadius: 14, border: `1px solid ${theme.border}`, color: theme.text, padding: "13px 16px", fontWeight: 850, textDecoration: "none" }}>
            {t.consultas.entrarVideoLlamada}
          </Link>
        )}
      </div>
    </article>
  );
}

function ConsultaCard({ consulta, theme, t }: { consulta: HistoriaConsulta; theme: ReturnType<typeof usePedirTheme>; t: Translations }) {
  const meta = estadoMeta(consulta.estado, t.consultas.estados);
  const tipo = tipoMeta(consulta.tipo || consulta.tipo_profesional, t.consultas.tipoLabels);
  const historia = parseHistoria(consulta.historia_clinica);
  const profesional = consulta.medico || consulta.medico_nombre || t.consultas.profesionalNoAsignado;
  const signos = historia?.signos_vitales as Record<string, unknown> | undefined;

  return (
    <article style={{ borderRadius: 22, border: `1px solid ${theme.border}`, background: theme.cardBg, padding: "18px", boxShadow: "0 14px 40px rgba(0,0,0,0.08)" }}>
      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        <div style={{ width: 42, height: 42, borderRadius: 999, background: `${meta.color}18`, border: `1px solid ${meta.color}40`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <meta.Icon size={22} color={meta.color} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 900, color: theme.text, marginBottom: 4 }}>{t.consultas.consultaNum}{consulta.consulta_id ?? consulta.id ?? "-"}</h3>
              <p style={{ color: theme.muted, fontSize: 14 }}>{profesional}</p>
            </div>
            <span style={{ color: meta.color, background: `${meta.color}14`, borderRadius: 999, padding: "6px 10px", fontSize: 12, fontWeight: 900 }}>{meta.label}</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
            <InfoChip label={t.consultas.fecha} value={fechaCorta(consulta.fecha_consulta || consulta.creado_en)} icon={<Calendar size={15} />} color="#2dd4bf" theme={theme} />
            <InfoChip label={t.consultas.tipo} value={tipo.label} icon={<tipo.Icon size={15} />} color={tipo.color} theme={theme} />
            {consulta.fecha_nota && <InfoChip label={t.consultas.nota} value={fechaCorta(consulta.fecha_nota)} icon={<FileText size={15} />} color="#38bdf8" theme={theme} />}
            {(consulta.family_member_id || consulta.categoria_consulta === "pediatria") && consulta.paciente_nombre && <InfoChip label="Paciente" value={consulta.paciente_nombre} icon={<UserCheck size={15} />} color="#f59e0b" theme={theme} />}
          </div>

          {(consulta.family_member_id || consulta.categoria_consulta === "pediatria") && consulta.paciente_nombre && (
            <div style={{ marginTop: 14, borderRadius: 16, border: "1px solid rgba(245,158,11,.3)", background: "rgba(245,158,11,.08)", padding: "13px 14px" }}>
              <p style={{ color: "#f59e0b", fontSize: 12, fontWeight: 900, marginBottom: 5 }}>{consulta.categoria_consulta === "pediatria" ? "ATENCIÓN PEDIÁTRICA" : "ATENCIÓN PARA OTRA PERSONA"}</p>
              <p style={{ color: theme.text, fontSize: 14, fontWeight: 800 }}>{consulta.paciente_nombre}</p>
              <p style={{ color: theme.muted, fontSize: 12, marginTop: 3 }}>
                {consulta.paciente_dni ? `DNI ${consulta.paciente_dni}` : "Sin DNI informado"}
                {consulta.paciente_fecha_nacimiento ? ` · Nacimiento ${fechaCorta(consulta.paciente_fecha_nacimiento)}` : ""}
                {consulta.responsable_vinculo ? ` · Responsable: ${consulta.responsable_vinculo}` : ""}
              </p>
            </div>
          )}

          <ClinicalBlock title={t.consultas.motivoConsulta} value={consulta.motivo || "-"} theme={theme} />

          {historia && (
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              {signos && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {textValue(signos.ta) && <InfoChip label="TA" value={textValue(signos.ta)} icon={<Activity size={15} />} color="#2dd4bf" theme={theme} />}
                  {textValue(signos.fc) && <InfoChip label="FC" value={textValue(signos.fc)} icon={<Activity size={15} />} color="#818cf8" theme={theme} />}
                  {textValue(signos.temp) && <InfoChip label="Temp" value={`${textValue(signos.temp)} C`} icon={<Activity size={15} />} color="#fbbf24" theme={theme} />}
                  {textValue(signos.sat) && <InfoChip label="SatO2" value={textValue(signos.sat)} icon={<Activity size={15} />} color="#38bdf8" theme={theme} />}
                </div>
              )}
              {textValue(historia.respiratorio) && <ClinicalBlock title={t.consultas.examenRespiratorio} value={textValue(historia.respiratorio)} theme={theme} />}
              {textValue(historia.cardio) && <ClinicalBlock title={t.consultas.examenCardiovascular} value={textValue(historia.cardio)} theme={theme} />}
              {textValue(historia.abdomen) && <ClinicalBlock title={t.consultas.examenAbdominal} value={textValue(historia.abdomen)} theme={theme} />}
              {textValue(historia.snc) && <ClinicalBlock title={t.consultas.sistemaNervioso} value={textValue(historia.snc)} theme={theme} />}
              {textValue(historia.diagnostico) && <ClinicalBlock title={t.consultas.diagnostico} value={textValue(historia.diagnostico)} theme={theme} />}
              {textValue(historia.observacion) && <ClinicalBlock title={t.consultas.observaciones} value={textValue(historia.observacion)} theme={theme} />}
            </div>
          )}
        </div>
      </div>
      {process.env.NEXT_PUBLIC_REPEAT_TELECONSULTATION_ENABLED !== "false" &&
        consulta.estado?.toLowerCase() === "finalizada" && (consulta.medico || consulta.medico_nombre) && (
          <Link
            href={`/pedir/solicitar?tipo=teleconsulta&repetir=${consulta.id}`}
            className="mx-4 mb-4 mt-4 flex items-center gap-3 rounded-2xl bg-[#2dd4bf] px-4 py-3 text-[#062823] no-underline transition-colors hover:bg-[#5eead4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2dd4bf] active:bg-[#20c4af]"
          >
            <Video size={22} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-extrabold sm:text-base">Volver a consultar con este médico</span>
              <span className="block text-xs font-medium">Solicitá una nueva teleconsulta</span>
            </span>
            <ArrowRight size={19} className="shrink-0" aria-hidden="true" />
          </Link>
        )}
    </article>
  );
}

function ClinicalBlock({ title, value, theme }: { title: string; value: string; theme: ReturnType<typeof usePedirTheme> }) {
  return (
    <div style={{ marginTop: 14, borderRadius: 16, border: `1px solid ${theme.brandBorder}`, background: theme.inputBg, padding: "13px 14px" }}>
      <p style={{ color: "#2dd4bf", fontSize: 12, fontWeight: 900, marginBottom: 7 }}>{title}</p>
      <p style={{ color: theme.text, fontSize: 14, lineHeight: 1.48 }}>{value}</p>
    </div>
  );
}

function EmptyState({ theme, title, text, action }: { theme: ReturnType<typeof usePedirTheme>; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div style={{ borderRadius: 24, border: `1px solid ${theme.border}`, background: theme.cardBg, padding: "34px 24px", textAlign: "center" }}>
      <FileText size={48} color={theme.muted} style={{ margin: "0 auto 16px" }} />
      <h2 style={{ fontSize: 20, fontWeight: 900, color: theme.text, marginBottom: 8 }}>{title}</h2>
      <p style={{ color: theme.muted, fontSize: 14, lineHeight: 1.55, maxWidth: 480, margin: "0 auto" }}>{text}</p>
      {action && <div style={{ marginTop: 18 }}>{action}</div>}
    </div>
  );
}
