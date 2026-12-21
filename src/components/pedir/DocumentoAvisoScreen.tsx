"use client";

import Image from "next/image";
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
  const { homeBg, cardBg, border, text, muted, logo } = usePedirTheme();
  const [pdf, setPdf] = useState<{ url: string; file?: File }>();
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
        const response = await fetch(API + (library ? "/paciente/mis-documentos/" : "/recetario/aviso-documento/") + key, {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
          referrerPolicy: "no-referrer",
          signal: controller.signal,
        });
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
    if (!pdf) return;
    if (pdf.file && frame.current?.contentWindow) {
      try {
        frame.current.contentWindow.print();
        return;
      } catch { /* The browser may require opening its own PDF viewer. */ }
    }
    window.open(pdf.url, "_blank", "noopener,noreferrer");
  }

  return (
    <main style={{ background: homeBg, color: text, minHeight: "100dvh", padding: "24px 16px" }}>
      <section style={{ background: cardBg, border: "1px solid " + border, maxWidth: 920, margin: "0 auto", borderRadius: 20, padding: "clamp(14px, 3vw, 24px)" }}>
        <Image src={logo} alt="DocYa" width={110} height={40} style={{ objectFit: "contain" }} />
        <h1 style={{ fontSize: 24, margin: "16px 0" }}>Tu documento</h1>
        {pdf ? (
          <>
            <div role="group" aria-label="Acciones del documento" style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              <button type="button" className="btn-primary" onClick={print}>Imprimir / PDF</button>
              <a className="btn-primary" href={pdf.url} download={pdf.file?.name} target={pdf.file ? undefined : "_blank"} rel="noreferrer">Descargar PDF</a>
              <button type="button" className="btn-primary" onClick={() => void share()}>Compartir por WhatsApp</button>
            </div>
            {shareFallback && (
              <p role="status" style={{ marginBottom: 16, color: muted }}>
                Descargá el PDF y adjuntalo en el chat que elijas.{" "}
                <a href="https://web.whatsapp.com/" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Abrir WhatsApp Web</a>
              </p>
            )}
            {pdf.file && (
              <iframe ref={frame} src={pdf.url} title="Vista previa del PDF" style={{ width: "100%", height: "65dvh", border: 0, borderRadius: 12 }} />
            )}
            <a href={pdf.url} target="_blank" rel="noreferrer" style={{ display: "inline-block", margin: "12px 20px 0 0", textDecoration: "underline" }}>Abrir PDF</a>
          </>
        ) : <p role="status" style={{ color: muted }}>{message}</p>}
        <Link href="/pedir/mis-documentos" style={{ display: "inline-block", marginTop: 12, textDecoration: "underline" }}>Ver todos mis documentos</Link>
      </section>
    </main>
  );
}
