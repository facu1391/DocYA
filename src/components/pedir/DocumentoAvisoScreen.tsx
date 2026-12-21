"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isPatientTokenUsable, requestPatientLogin } from "@/lib/pedir/session";
import { usePedirTheme } from "./theme";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const DOCUMENT_ID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export default function DocumentoAvisoScreen() {
  const router = useRouter();
  const { homeBg, cardBg, border, text, muted, logo } = usePedirTheme();
  const [pdf, setPdf] = useState<{ url: string; local: boolean }>();
  const [message, setMessage] = useState("Cargando documento…");

  useEffect(() => {
    const key = window.location.hash.slice(1);
    if (!DOCUMENT_ID.test(key)) {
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
        const response = await fetch(API + "/recetario/aviso-documento/" + key, {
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
        if (response.headers.get("content-type")?.includes("application/pdf")) {
          const blob = await response.blob();
          if (controller.signal.aborted) return;
          objectUrl = URL.createObjectURL(blob);
          setPdf({ url: objectUrl, local: true });
        } else {
          const result = await response.json();
          if (!controller.signal.aborted && new URL(result.pdf_url).protocol === "https:") {
            setPdf({ url: result.pdf_url, local: false });
          }
        }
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

  return (
    <main style={{ background: homeBg, color: text, minHeight: "100dvh", padding: "32px 16px" }}>
      <section style={{ background: cardBg, border: "1px solid " + border, maxWidth: 480, margin: "0 auto", borderRadius: 20, padding: 24 }}>
        <Image src={logo} alt="DocYa" width={110} height={40} style={{ objectFit: "contain" }} />
        <h1 style={{ fontSize: 24, margin: "20px 0 12px" }}>Tu documento</h1>
        {pdf ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            <a className="btn-primary" href={pdf.url} target="_blank" rel="noreferrer">Ver PDF</a>
            {pdf.local && <a href={pdf.url} download="documento-docya.pdf">Descargar PDF</a>}
          </div>
        ) : <p role="status" style={{ color: muted }}>{message}</p>}
        <Link href="/pedir/mis-documentos" style={{ display: "inline-block", marginTop: 20 }}>Ver todos mis documentos</Link>
      </section>
    </main>
  );
}
