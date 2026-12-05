"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { leerPagoPendienteLocal, leerPedirUser, limpiarPagoPendiente } from "@/lib/pedir/pendingPayment";
import { patientFetch } from "@/lib/pedir/session";
import { usePedirTheme } from "./theme";

const API = process.env.NEXT_PUBLIC_API_BASE!;
const CLOSING_STATES = new Set(["failed", "canceled", "refunded"]);

type Checkout = {
  consulta_id?: number;
  tipo?: string;
  status: string;
  amount?: string;
  currency?: string;
  url?: string;
};

function approvedCheckoutUrl(url: string | undefined) {
  if (!url) return null;
  try {
    const checkout = new URL(url);
    return checkout.protocol === "https:" && checkout.pathname === "/checkoutnow"
      && ["www.paypal.com", "www.sandbox.paypal.com"].includes(checkout.host)
      && !checkout.username && !checkout.password ? checkout.href : null;
  } catch {
    return null;
  }
}

export default function PayPalPaymentScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const consultaId = params.get("consulta_id") ?? "";
  const valid = /^[1-9]\d{0,15}$/.test(consultaId);
  const canceled = params.get("cancelado") === "1";
  const returning = !canceled && (params.get("confirmar") === "1" || params.has("token"));
  const { t, locale } = useI18n();
  const copy = t.paypalCheckout;
  const { bg, cardBg, text, muted, brandBorder } = usePedirTheme();
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  const busyRef = useRef(false);

  const clearThisPayment = useCallback(() => {
    const saved = leerPagoPendienteLocal();
    if (saved?.metodo_pago === "paypal" && String(saved.consulta_id) === consultaId) limpiarPagoPendiente();
  }, [consultaId]);

  const refresh = useCallback(async (confirm = false) => {
    if (!valid || busyRef.current) return;
    const user = leerPedirUser();
    if (!user?.access_token) {
      setMessage(copy.signIn);
      setBusy(false);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const url = `${API}/pagos/paypal/consulta/${consultaId}`;
      const headers = { Authorization: `Bearer ${user.access_token}` };
      const read = async (path: string, method?: "POST"): Promise<Checkout> => {
        const response = await patientFetch(url + path, { method, headers, cache: "no-store" });
        if (!response.ok) throw new Error(copy.checkError);
        return response.json();
      };
      let next = await read("");
      if (next.status === "unstarted" || (next.status === "creating" && !returning)) {
        next = await read("/orden", "POST");
      } else if (confirm && !CLOSING_STATES.has(next.status) && next.status !== "active") {
        next = await read("/confirmar", "POST");
      }
      if (next.status === "active" && String(next.consulta_id) === consultaId && next.tipo) {
        clearThisPayment();
        const search = new URLSearchParams({ consulta_id: consultaId, tipo: next.tipo, metodo: "paypal" });
        router.replace(`/pedir/buscando?${search.toString()}`);
        return;
      }
      if (CLOSING_STATES.has(next.status)) clearThisPayment();
      setCheckout(next);
      setMessage("");
    } catch {
      setMessage(copy.checkError);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [clearThisPayment, consultaId, copy, returning, router, valid]);

  useEffect(() => { void refresh(returning); }, [refresh, returning]);

  useEffect(() => {
    const checking = returning || ["pending", "paid", "refunding"].includes(checkout?.status ?? "");
    if (!valid || !checking || CLOSING_STATES.has(checkout?.status ?? "")) return;
    const timer = window.setInterval(() => { void refresh(true); }, 8000);
    return () => window.clearInterval(timer);
  }, [checkout?.status, refresh, returning, valid]);

  const amount = checkout?.currency === "USD" ? Number(checkout.amount) : 0;
  const total = Number.isFinite(amount) && amount > 0
    ? new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", { style: "currency", currency: "USD", currencyDisplay: "code" }).format(amount)
    : null;
  const paymentUrl = approvedCheckoutUrl(checkout?.url);
  const terminal = CLOSING_STATES.has(checkout?.status ?? "");
  const statusMessage = checkout?.status === "refunded" ? copy.refunded
    : checkout?.status === "refunding" ? copy.refunding
    : terminal ? copy.failed
    : returning || checkout?.status === "pending" ? copy.confirming
    : canceled ? copy.canceled
    : copy.description;

  return (
    <main style={{ minHeight: "100vh", background: bg, color: text, display: "grid", placeItems: "center", padding: 20 }}>
      <section aria-labelledby="paypal-title" style={{ maxWidth: 460, width: "100%", background: cardBg, border: `1px solid ${brandBorder}`, borderRadius: 22, padding: 24 }}>
        <h1 id="paypal-title" style={{ fontSize: 25, margin: 0 }}>{copy.title}</h1>
        <p style={{ color: muted, lineHeight: 1.6 }} role="status">{valid ? statusMessage : copy.invalid}</p>
        {total && <p style={{ fontSize: 30, fontWeight: 800, marginBlock: "14px 18px" }}>{total}</p>}
        {paymentUrl && total && !terminal && (
          <a href={paymentUrl} style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, padding: 14, background: "#00b3a6", color: "#042029", borderRadius: 12, fontWeight: 800 }}>
            {copy.open} <ExternalLink size={17} aria-hidden="true" />
          </a>
        )}
        {valid && !terminal && (
          <button type="button" onClick={() => { void refresh(true); }} disabled={busy} style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 12, padding: "10px 12px", border: `1px solid ${brandBorder}`, borderRadius: 10, background: "transparent", color: text, cursor: "pointer" }}>
            {busy ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}
            {copy.verify}
          </button>
        )}
        {message && <p role="alert" style={{ lineHeight: 1.5 }}>{message}</p>}
        <Link href="/pedir" onClick={() => { if (leerPedirUser()?.access_token) clearThisPayment(); }} style={{ display: "block", width: "fit-content", color: muted, marginTop: 16 }}>{copy.back}</Link>
      </section>
    </main>
  );
}
