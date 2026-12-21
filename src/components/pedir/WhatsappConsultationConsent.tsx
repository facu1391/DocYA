"use client";

import { useCallback, useEffect, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_BASE || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const endpoint = API + "/paciente/chat-whatsapp";

type ConsentStatus = { available: boolean; active?: boolean; needs_phone?: boolean };

export default function WhatsappConsultationConsent({ token }: { token?: string }) {
  const [status, setStatus] = useState<ConsentStatus>();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    try {
      const response = await fetch(endpoint, {
        headers: { Authorization: "Bearer " + token }, cache: "no-store", signal,
      });
      if (response.ok) {
        const next: ConsentStatus = await response.json();
        if (signal?.aborted) return;
        setStatus(next);
        if (next.active) setPending(false);
      }
    } catch {}
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setStatus(undefined);
      setPending(false);
      void refresh(controller.signal);
    });
    const onFocus = () => void refresh(controller.signal);
    window.addEventListener("focus", onFocus);
    return () => {
      controller.abort();
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  async function change() {
    if (!token || busy) return;
    setBusy(true);
    setError(false);
    try {
      if (status?.active) {
        const response = await fetch(endpoint, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
        if (!response.ok) throw new Error("revoke");
        setPending(false);
        await refresh();
      } else {
        const response = await fetch(endpoint + "/confirmacion", {
          method: "POST", headers: { Authorization: "Bearer " + token },
        });
        if (!response.ok) throw new Error("confirm");
        const { url } = await response.json();
        const target = new URL(url);
        if (target.origin !== "https://wa.me") throw new Error("url");
        setPending(true);
        window.location.assign(target.href);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!token || !status?.available) return null;
  return (
    <section className="card" aria-label="WhatsApp para teleconsultas" style={{ padding: 18, marginBottom: 18 }}>
      <h2>WhatsApp para tus teleconsultas</h2>
      <p>Autorizá al médico asignado a contactarte por el WhatsApp de DocYa durante la consulta y hasta 24 horas después del cierre.</p>
      {status.active && <p role="status">WhatsApp confirmado</p>}
      {pending && !status.active && <p role="status">Enviá el mensaje preparado en WhatsApp y volvé a DocYa.</p>}
      {status.needs_phone ? <p>Actualizá primero el número de tu cuenta.</p> : (
        <button type="button" disabled={busy} onClick={change}>
          {status.active ? "Desactivar" : "Abrir WhatsApp para confirmar"}
        </button>
      )}
      {pending && !status.active && <button type="button" onClick={() => void refresh()}>Verificar confirmación</button>}
      {error && <p role="alert">No pudimos actualizar el permiso. Volvé a intentar.</p>}
    </section>
  );
}
