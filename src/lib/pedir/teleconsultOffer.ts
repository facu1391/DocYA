"use client";

import { useEffect, useState } from "react";
import { patientFetch } from "./session";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");

/** La casilla se muestra solo si el servidor puede mandar esos mensajes. */
export function useTeleconsultOffer(enabled: boolean) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch(`${API}/whatsapp/oferta-teleconsulta`, { signal: controller.signal, cache: "no-store" })
      .then(response => (response.ok ? response.json() : null))
      .then(data => { if (!controller.signal.aborted) setAvailable(data?.disponible === true); })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled]);
  return enabled && available;
}

/** Guarda el permiso para este pedido. Si falla no se le escribe, y el pedido sigue igual. */
export function allowTeleconsultOffer(consultaId: number | string, token?: string) {
  if (!token) return;
  void patientFetch(`${API}/whatsapp/oferta-teleconsulta/${consultaId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    keepalive: true, // En algunos pagos se sale de la página enseguida.
  }).catch(() => {});
}
