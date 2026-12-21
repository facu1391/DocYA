"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { isPatientTokenUsable, requestPatientLogin } from "@/lib/pedir/session";
import { DocumentosSection, type ArchivoPaciente } from "./ConsultasScreen";
import { usePedirTheme } from "./theme";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const endpoint = API + "/paciente/mis-documentos";

export default function MisDocumentosScreen() {
  const router = useRouter();
  const theme = usePedirTheme();
  const { t, locale } = useI18n();
  const [archivos, setArchivos] = useState<ArchivoPaciente[]>();
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const [original, setOriginal] = useState("");

  const login = useCallback((expired: boolean) => {
    sessionStorage.setItem("docya:documents-return", "1");
    if (expired) requestPatientLogin();
    router.replace("/pedir");
  }, [router]);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      setError("");
      const token = JSON.parse(localStorage.getItem("pedir_user") || "{}").access_token;
      if (!isPatientTokenUsable(token)) return login(Boolean(token));
      const response = await fetch(endpoint, {
        headers: { Authorization: "Bearer " + token }, cache: "no-store", signal,
      });
      if (signal?.aborted) return;
      if (response.status === 401) return login(true);
      if (!response.ok) throw new Error("list");
      const result = await response.json();
      if (!Array.isArray(result)) throw new Error("list");
      if (!signal?.aborted) setArchivos(result);
    } catch {
      if (!signal?.aborted) setError(locale === "es" ? "No pudimos cargar tus documentos." : "We couldn't load your documents.");
    }
  }, [locale, login]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function open(archivo: ArchivoPaciente, download: boolean) {
    if (opening || !archivo.kind || archivo.id == null) return;
    const viewer = download ? null : window.open("about:blank", "_blank");
    if (viewer) viewer.opener = null;
    setOpening(true);
    setError("");
    setOriginal("");
    try {
      const token = JSON.parse(localStorage.getItem("pedir_user") || "{}").access_token;
      if (!isPatientTokenUsable(token)) {
        viewer?.close();
        return login(Boolean(token));
      }
      const response = await fetch(endpoint + "/" + encodeURIComponent(archivo.kind) + "/" + encodeURIComponent(archivo.id), {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store", referrerPolicy: "no-referrer",
      });
      if (response.status === 401) {
        viewer?.close();
        return login(true);
      }
      if (!response.ok) throw new Error("document");
      let blob: Blob;
      if (response.headers.get("content-type")?.includes("application/pdf")) {
        blob = await response.blob();
      } else {
        const result = await response.json();
        const originalUrl = new URL(result.pdf_url);
        if (originalUrl.protocol !== "https:") throw new Error("url");
        if (!download) {
          if (viewer) viewer.location.replace(originalUrl.href);
          else setOriginal(originalUrl.href);
          return;
        }
        try {
          const pdf = await fetch(originalUrl.href, { credentials: "omit", referrerPolicy: "no-referrer" });
          if (!pdf.ok) throw new Error("download");
          blob = await pdf.blob();
          if ((await blob.slice(0, 5).text()) !== "%PDF-") throw new Error("pdf");
        } catch {
          setOriginal(originalUrl.href);
          return;
        }
      }
      const url = URL.createObjectURL(blob);
      if (viewer) viewer.location.replace(url);
      else {
        const link = document.createElement("a");
        link.href = url;
        link.download = "documento-docya.pdf";
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      viewer?.close();
      setError(locale === "es" ? "No pudimos abrir el documento. Volvé a intentar." : "We couldn't open the document. Try again.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <main style={{ minHeight: "100dvh", color: theme.text, background: theme.homeBg, padding: "24px 16px" }}>
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <Link href="/pedir" aria-label={locale === "es" ? "Volver a Pedir atención" : "Back to request care"}><ArrowLeft size={22} /></Link>
          <Image src={theme.logo} alt="DocYa" width={86} height={28} style={{ objectFit: "contain" }} />
          <button type="button" onClick={() => void load()} style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, border: `1px solid ${theme.border}`, borderRadius: 16, padding: "8px 12px" }}>
            <RefreshCw size={15} />{t.consultas.actualizar}
          </button>
        </header>
        <h1 style={{ fontSize: "clamp(26px, 5vw, 36px)", margin: "0 0 18px", fontWeight: 850 }}>{t.consultas.misDocumentos}</h1>
        {error && <p role="alert" style={{ marginBottom: 12 }}>{error}</p>}
        {original && <p role="status" style={{ marginBottom: 12 }}><a href={original} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{locale === "es" ? "Abrir el PDF original" : "Open the original PDF"}</a></p>}
        {archivos ? <DocumentosSection archivos={archivos} theme={theme} t={t} library action={archivo => (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="button" className="btn-primary" disabled={opening} onClick={() => void open(archivo, false)}>{t.consultas.ver} PDF</button>
            <button type="button" disabled={opening} onClick={() => void open(archivo, true)} style={{ border: `1px solid ${theme.border}`, borderRadius: 12, padding: "8px 12px" }}>{t.consultas.descargarPdf}</button>
          </div>
        )} /> : !error && <p role="status">{locale === "es" ? "Cargando documentos…" : "Loading documents…"}</p>}
      </div>
    </main>
  );
}
