"use client";

import { useEffect, useState } from "react";
import { patientFetch } from "./session";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const endpoint = `${API}/paciente/chat-whatsapp`;

export type ConsultationWhatsapp = { phone: string | null };

/** null: no hay nada que pedir. Sin teléfono: la cuenta no tiene uno válido. */
export function useConsultationWhatsapp(enabled: boolean, token?: string) {
  const [state, setState] = useState<ConsultationWhatsapp | null>(null);
  useEffect(() => {
    if (!enabled || !token) return;
    const controller = new AbortController();
    patientFetch(endpoint, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: controller.signal,
    })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (controller.signal.aborted) return;
        // Un servidor anterior no informa el número; quien lo desactivó no se reactiva.
        setState(data?.available && !data.revoked && "phone" in data ? { phone: data.phone || null } : null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, token]);
  return enabled ? state : null;
}

/** Guarda el permiso para el número que vio el paciente. Si falla, el pedido sigue igual. */
export function acceptConsultationWhatsapp(phone: string, token?: string) {
  if (!token) return;
  void patientFetch(`${endpoint}/aceptar`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ phone }),
    keepalive: true, // En algunos pagos se sale de la página enseguida.
  }).catch(() => {});
}
