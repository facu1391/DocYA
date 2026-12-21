"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isPatientTokenUsable, requestPatientLogin } from "@/lib/pedir/session";
import { usePedirTheme } from "./theme";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const DOCUMENT_ID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

const LIBRARY_DOCUMENT = /^(receta|certificado|orden|receta-anterior|certificado-anterior)\/[1-9][0-9]*$/;

export default function DocumentoAvisoScreen() {
  const router = useRouter();
  const { homeBg, cardBg, border, text, muted } = usePedirTheme();
  const [pdf, setPdf] = useState<{ url: string; file?: File }>();
  const [html, setHtml] = useState("");
  const [shareFallback, setShareFallback] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [message, setMessage] = useState("Cargando documento…");

  useEffect(() => {
    const key = window.location.hash.slice(1);
    const library = LIBRARY_DOCUMENT.test(key);
    if (!library && !DOCUMENT_ID.test(key)) {
      setMessage("El enlace no es válido.");
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | undefined;

    const login = (expired: boolean) => {
      sessionStorage.removeItem("docya:documents-return");
      sessionStorage.setItem("docya:document-return", key);
      if (expired) requestPatientLogin();
      router.replace("/pedir");
    };

    async function load() {
      try {
        const token = JSON.parse(localStorage.getItem("pedir_user") || "{}").access_token;
        if (!isPatientTokenUsable(token)) {
          login(Boolean(token));
          return;
        }
        const endpoint = API + (library ? "/paciente/mis-documentos/" : "/recetario/aviso-documento/") + key;
        const options: RequestInit = {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
          referrerPolicy: "no-referrer",
          signal: controller.signal,
        };
        if (library) {
          void fetch(endpoint + "?vista_html=true", options).then(async preview => {
            if (!preview.ok || !preview.headers.get("content-type")?.includes("text/html")) return;
            const content = await preview.text();
            if (!controller.signal.aborted) {
              setHtml(content.replace("</head>", "<style>.no-print{display:none!important}</style></head>"));
            }
          }).catch(() => {});
        }
        const response = await fetch(endpoint, options);
        if (response.status === 401) {
          login(true);
          return;
        }
        if (!response.ok) {
          setMessage(response.status === 404
            ? "Este documento no está disponible para tu cuenta."
            : "No pudimos abrir el documento. Intentá de nuevo.");
          return;
        }
        let blob: Blob;
        if (response.headers.get("content-type")?.includes("application/pdf")) {
          blob = await response.blob();
        } else {
          const result = await response.json();
          const original = new URL(result.pdf_url);
          if (original.protocol !== "https:") throw new Error("url");
          try {
            const source = await fetch(original.href, {
              credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal,
            });
            if (!source.ok) throw new Error("pdf");
            blob = await source.blob();
            if ((await blob.slice(0, 5).text()) !== "%PDF-") throw new Error("pdf");
          } catch {
            if (!controller.signal.aborted) setPdf({ url: original.href });
            return;
          }
        }
        if (controller.signal.aborted) return;
        const file = new File([blob], "documento-docya.pdf", { type: "application/pdf" });
        objectUrl = URL.createObjectURL(file);
        setPdf({ url: objectUrl, file });
      } catch {
        if (!controller.signal.aborted) setMessage("No pudimos abrir el documento. Intentá de nuevo.");
      }
    }

    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [router]);

  async function share() {
    if (pdf?.file && navigator.canShare?.({ files: [pdf.file] })) {
      try {
        await navigator.share({ files: [pdf.file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    setShareFallback(true);
  }

  function print() {
    if (html && frame.current?.contentWindow) {
      frame.current.contentWindow.print();
      return;
    }
    if (!pdf) return;
    if (pdf.file && frame.current?.contentWindow) {
      try {
        frame.current.contentWindow.print();
        return;
      } catch { /* The browser may require opening its own PDF viewer. */ }
    }
    window.open(pdf.url, "_blank", "noopener,noreferrer");
  }

  const actionStyle = {
    border: 0, borderRadius: 999, padding: "8px 16px",
    background: "#0dafa4", color: "#061f24", fontWeight: 750,
    fontSize: 13, textDecoration: "none", cursor: "pointer",
  } as const;

  return (
    <main style={{ background: html ? "#e2e8f0" : homeBg, color: text, minHeight: "100dvh" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 10, background: cardBg, borderBottom: "1px solid " + border, padding: "12px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          {(html || pdf) && (
            <div role="group" aria-label="Acciones del documento" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button type="button" style={actionStyle} onClick={print}>Imprimir / PDF</button>
              {pdf && <a style={actionStyle} href={pdf.url} download={pdf.file?.name} target={pdf.file ? undefined : "_blank"} rel="noreferrer">Descargar PDF</a>}
              {pdf && <button type="button" style={actionStyle} onClick={() => void share()}>Compartir por WhatsApp</button>}
            </div>
          )}
          <Link href="/pedir/mis-documentos" style={{ color: text, fontSize: 13, fontWeight: 700, textDecoration: "underline" }}>Ver todos mis documentos</Link>
        </div>
      </header>
      <section style={{ maxWidth: html ? undefined : 1080, margin: "0 auto", padding: html ? 0 : 16 }}>
        <h1 className="sr-only">Tu documento</h1>
        {html || pdf ? (
          <>
            {shareFallback && (
              <p role="status" style={{ marginBottom: 16, color: muted }}>
                Descargá el PDF y adjuntalo en el chat que elijas.{" "}
                <a href="https://web.whatsapp.com/" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Abrir WhatsApp Web</a>
              </p>
            )}
            {html ? (
              <iframe ref={frame} srcDoc={html} sandbox="allow-same-origin allow-modals" referrerPolicy="no-referrer" title="Documento médico" style={{ display: "block", width: "100%", height: "calc(100dvh - 65px)", border: 0 }} />
            ) : pdf?.file && (
              <iframe ref={frame} src={pdf.url} title="Vista previa del PDF" style={{ width: "100%", height: "calc(100dvh - 130px)", minHeight: "55dvh", border: 0, borderRadius: 8 }} />
            )}
            {!html && pdf && <a href={pdf.url} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 12, textDecoration: "underline" }}>Abrir PDF</a>}
          </>
        ) : <p role="status" style={{ color: muted }}>{message}</p>}
      </section>
    </main>
  );
}
