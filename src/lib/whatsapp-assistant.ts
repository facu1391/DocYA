"use client";

import { useEffect, useState } from "react";
import { adReference } from "@/lib/marketing/adsLanding";

const API = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");

/** Número del asistente que toma pedidos por WhatsApp: undefined mientras se consulta, null si está cerrado. */
export function useWhatsappAssistant(enabled = true) {
  const [url, setUrl] = useState<string | null>();

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    let active = true;
    fetch(`${API}/whatsapp/pedir`, { signal: controller.signal })
      .then(res => (res.ok ? res.json() : null))
      .then(data => { if (active) setUrl(typeof data?.url === "string" && data.url.startsWith("https://wa.me/") ? data.url : null); })
      .catch(() => { if (active) setUrl(null); })
      .finally(() => window.clearTimeout(timer));
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [enabled]);

  return url;
}

export function whatsappOrderLink(url: string, english: boolean) {
  const message = english ? "Hello, I would like to see a doctor." : "Hola, quiero hacer una consulta con un médico.";
  return `${url}?text=${encodeURIComponent(message + adReference())}`;
}
