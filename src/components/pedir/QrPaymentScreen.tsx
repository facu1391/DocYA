"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, CreditCard, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { usePedirTheme } from "./theme";
import { guardarPagoPendiente, leerPagoPendienteLocal, leerPedirUser, limpiarPagoPendiente, reconstruirPagoDesdeConsulta, solicitarConsulta } from "@/lib/pedir/pendingPayment";
import { readRetryDraft, RETRY_REQUEST_HANDOFF_KEY, type RetryRequestHandoff } from "@/lib/pedir/retryRequest";

const API = process.env.NEXT_PUBLIC_API_BASE!;

export default function QrPaymentScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const consultaId = params.get("consulta_id") ?? "";
  const url = params.get("url") ?? "";
  const orderId = params.get("order_id") ?? "";
  const amount = Number(params.get("monto") ?? "0");
  const valid = /^\d+$/.test(consultaId) && /^https:\/\/mpago\.la\/pos\/\d+$/.test(url) && !!orderId && Number.isFinite(amount) && amount > 0;
  const { bg, cardBg, text, muted, brandBorder } = usePedirTheme();
  const [status, setStatus] = useState("created");
  const [message, setMessage] = useState("");
  const [activating, setActivating] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const activatingRef = useRef(false);

  const check = useCallback(async () => {
    if (!valid || activatingRef.current) return;
    const user = leerPedirUser();
    if (!user?.access_token) { setMessage("Ingresá nuevamente a tu cuenta para confirmar el pago."); return; }
    try {
      const response = await fetch(`${API}/pagos/qr/consulta/${consultaId}`, {
        headers: { Authorization: `Bearer ${user.access_token}` }, cache: "no-store",
      });
      if (!response.ok) throw new Error("No pudimos verificar el pago. Volvé a consultar en unos segundos.");
      const result = await response.json();
      if (result.order_id !== orderId || result.currency !== "ARS" || Number(result.amount) !== amount) throw new Error("La orden QR no coincide con esta solicitud.");
      setStatus(result.status);
      setMessage("");
      if (["expired", "canceled", "refunded"].includes(result.status)) {
        return;
      }
      if (result.status !== "processed" || !result.payment_id) return;
      if (activatingRef.current) return;

      activatingRef.current = true;
      setActivating(true);
      const pendingLocal = leerPagoPendienteLocal();
      const pending = pendingLocal && String(pendingLocal.consulta_id) === consultaId
        ? pendingLocal : await reconstruirPagoDesdeConsulta(consultaId, user);
      if (!pending || pending.metodo_pago !== "qr_mp") throw new Error("El pago se acreditó, pero faltan datos para iniciar la consulta. Contactá a DocYa con el número de orden.");
      const activated = await solicitarConsulta({ ...pending, consulta_id: consultaId, paciente_uuid: user.id, access_token: user.access_token, metodo_pago: "qr_mp", payment_id: result.payment_id });
      if (!activated.consulta_id) throw new Error("El pago se acreditó, pero no pudimos iniciar la consulta.");
      limpiarPagoPendiente();
      router.replace(`/pedir/buscando?consulta_id=${activated.consulta_id}&tipo=${encodeURIComponent(pending.tipo)}&metodo=qr_mp`);
    } catch (error) {
      activatingRef.current = false;
      setActivating(false);
      setMessage(error instanceof Error ? error.message : "No pudimos verificar el pago.");
    }
  }, [amount, consultaId, orderId, router, valid]);

  // Vuelve a la solicitud con los datos ya cargados, para no hacer empezar de nuevo.
  const solicitudGuardada = (ownerId: string, metodoPago: string) => {
    const draft = readRetryDraft();
    if (!draft || String(draft.ownerId) !== ownerId || draft.sourceConsultationId !== consultaId) return null;
    const handoff: RetryRequestHandoff = { ...draft, metodoPago, targetType: draft.tipo, previousPaymentStatus: "qr_unpaid" };
    try { sessionStorage.setItem(RETRY_REQUEST_HANDOFF_KEY, JSON.stringify(handoff)); } catch { return null; }
    const query = new URLSearchParams({ tipo: draft.tipo, retry: consultaId });
    if (draft.categoriaConsulta === "pediatria") query.set("pediatria", "1");
    if (draft.paraOtraPersona) query.set("recipient", "other");
    return `/pedir/solicitar?${query}`;
  };

  const cancel = async (metodoSiguiente: "tarjeta" | "qr_mp") => {
    if (!valid || activatingRef.current || renewing) return;
    const user = leerPedirUser();
    if (!user?.access_token) {
      setMessage("Ingresá nuevamente a tu cuenta para cancelar el pago.");
      return;
    }
    activatingRef.current = true;
    setCanceling(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/pagos/qr/consulta/${consultaId}/cancelar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const result = await response.json();
      if (!response.ok || result.order_id !== orderId || !["canceled", "expired"].includes(result.status)) {
        throw new Error(typeof result.detail === "string" ? result.detail : "No pudimos cancelar el pago. Verificá su estado.");
      }
      const pending = leerPagoPendienteLocal();
      if (pending && String(pending.consulta_id) === consultaId) {
        limpiarPagoPendiente();
        router.replace(solicitudGuardada(String(user.id), metodoSiguiente) ?? `/pedir/solicitar?tipo=${encodeURIComponent(pending.tipo)}`);
      } else {
        router.replace("/pedir");
      }
    } catch (error) {
      activatingRef.current = false;
      setCanceling(false);
      setMessage(error instanceof Error ? error.message : "No pudimos cancelar el pago.");
    }
  };

  const renew = useCallback(async () => {
    if (!valid || renewing || !["expired", "canceled"].includes(status)) return;
    const user = leerPedirUser();
    if (!user?.access_token) { setMessage("Ingresá nuevamente a tu cuenta para generar otro QR."); return; }
    setRenewing(true);
    setMessage("");
    activatingRef.current = true;
    try {
      const response = await fetch(`${API}/pagos/qr/orden`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
        body: JSON.stringify({ consulta_id: Number(consultaId), paciente_uuid: user.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || "No pudimos generar un nuevo QR.");
      if (result.method !== "qr" || !/^https:\/\/mpago\.la\/pos\/\d+$/.test(result.url || "") || !result.order_id) {
        throw new Error("Mercado Pago no devolvió un QR válido.");
      }
      if (result.currency !== "ARS" || Number(result.amount) !== amount) {
        throw new Error("El nuevo QR no coincide con el importe confirmado de la consulta.");
      }
      const pendingLocal = leerPagoPendienteLocal();
      const pending = pendingLocal && String(pendingLocal.consulta_id) === consultaId
        ? pendingLocal : await reconstruirPagoDesdeConsulta(consultaId, user);
      if (pending) guardarPagoPendiente({ ...pending, metodo_pago: "qr_mp", qr_url: result.url, qr_order_id: result.order_id, qr_amount: String(result.amount) });
      router.replace(`/pedir/qr?consulta_id=${consultaId}&url=${encodeURIComponent(result.url)}&order_id=${encodeURIComponent(result.order_id)}&monto=${encodeURIComponent(result.amount)}`);
      setStatus("created");
      setRenewing(false);
      activatingRef.current = false;
    } catch (error) {
      activatingRef.current = false;
      setRenewing(false);
      setMessage(error instanceof Error ? error.message : "No pudimos generar un nuevo QR.");
    }
  }, [amount, consultaId, renewing, router, status, valid]);

  useEffect(() => {
    if (!valid) return;
    void check();
    const timer = window.setInterval(() => { void check(); }, 5000);
    const onFocus = () => { if (!document.hidden) void check(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [check, valid]);

  const terminal = ["expired", "canceled", "refunded"].includes(status);
  const canPay = !terminal && status !== "processed" && !activating && !canceling;
  return <main style={{ minHeight: "100vh", background: bg, color: text, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" }}>
    <div style={{ maxWidth: 460, width: "100%", background: cardBg, border: `1px solid ${brandBorder}`, borderRadius: 22, padding: 24, textAlign: "center" }}>
      {!valid ? <><h1>Enlace QR inválido</h1><Link href="/pedir">Volver a DocYa</Link></> : <>
        <h1 style={{ fontSize: 23, margin: "0 0 8px" }}>Pagá con Mercado Pago</h1>
        <p style={{ color: muted, margin: "0 0 18px" }}>Importe confirmado por DocYa</p>
        <p style={{ fontSize: 34, fontWeight: 800, margin: "0 0 18px" }}>{amount.toLocaleString("es-AR", { style: "currency", currency: "ARS" })}</p>
        {canPay && <>
          <p style={{ fontSize: 14, color: muted, marginBottom: 12 }}>Para completar el pago, tocá el botón celeste.</p>
          <a href={url} target="_blank" rel="noopener noreferrer" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, padding: 15, borderRadius: 12, background: "#00b3a6", color: "#042a2a", fontWeight: 800, textDecoration: "none" }}>Pagar con Mercado Pago <ExternalLink size={18} /></a>
          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: "pointer", color: muted, fontSize: 13 }}>Pagar desde otro celular</summary>
            <div style={{ background: "white", borderRadius: 14, padding: 12, width: "fit-content", margin: "14px auto" }}>
              <QRCodeSVG value={url} size={204} title="Código QR de Mercado Pago" />
            </div>
            <p style={{ fontSize: 13, color: muted }}>Escaneá el código con la app de Mercado Pago. Si el botón no abre el pago, también podés cancelar y elegir otro medio.</p>
          </details>
          <button type="button" onClick={() => { void cancel("tarjeta"); }} disabled={renewing}
            style={{ display: "flex", width: "100%", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 14, padding: 13, borderRadius: 12, border: `1px solid ${brandBorder}`, background: "transparent", color: text, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
            <CreditCard size={18} /> ¿No tenés Mercado Pago? Pagar con tarjeta
          </button>
        </>}
        <p style={{ fontSize: 14, color: muted, lineHeight: 1.6 }}><strong style={{ color: text }}>Cuando termines de pagar, volvé a DocYa.</strong><br />Confirmaremos el pago y empezaremos a buscar un profesional disponible.</p>
        <p style={{ fontSize: 12, color: muted, overflowWrap: "anywhere" }}>Orden: {orderId}</p>
        {activating ? <p><Loader2 size={18} className="animate-spin" style={{ verticalAlign: "middle" }} /> Pago acreditado. Iniciando consulta...</p>
          : status === "processed" ? <p><CheckCircle2 size={18} style={{ verticalAlign: "middle" }} /> Pago acreditado.</p>
          : terminal ? <p>La orden terminó ({status}). No realices el pago con este QR.</p>
          : <p><Loader2 size={18} className="animate-spin" style={{ verticalAlign: "middle" }} /> Esperando confirmación del pago...</p>}
        {message && <p role="alert" style={{ color: "#ef4444", lineHeight: 1.5 }}>{message}</p>}
        {["expired", "canceled"].includes(status)
          ? <button onClick={() => { void renew(); }} disabled={renewing} style={{ border: 0, background: "#00b3a6", color: "white", borderRadius: 10, padding: "11px 16px", cursor: renewing ? "wait" : "pointer", fontWeight: 800 }}>{renewing ? <Loader2 size={16} className="animate-spin" style={{ verticalAlign: "middle" }} /> : <RefreshCw size={16} style={{ verticalAlign: "middle" }} />} {renewing ? "Generando nuevo QR..." : "Generar nuevo QR"}</button>
          : <button onClick={() => { void check(); }} disabled={activating || canceling} style={{ border: `1px solid ${brandBorder}`, background: "transparent", color: text, borderRadius: 10, padding: "10px 14px", cursor: "pointer" }}><RefreshCw size={16} style={{ verticalAlign: "middle" }} /> Verificar pago</button>}
        {(canPay || canceling || ["expired", "canceled"].includes(status)) && (
          <button type="button" onClick={() => { void cancel("qr_mp"); }} disabled={canceling || renewing}
            style={{ display: "block", margin: "14px auto 0", padding: "8px 10px", color: muted, fontSize: 14, textDecoration: "underline" }}>
            {canceling ? "Cancelando el pago…" : "Cancelar pago y volver"}
          </button>
        )}
      </>}
    </div>
  </main>;
}
