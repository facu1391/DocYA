"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useI18n } from "@/lib/i18n/context";
import { usePedirTheme } from "./theme";

type Props = { consultaId?: string | number | null; monto?: number | null };

/** Para quien tiene tarjeta de otro país y no le funciona: soporte le pasa otra forma de pago. */
export default function InternationalPaymentHelp({ consultaId, monto }: Props) {
  const { locale } = useI18n();
  const { border, text, muted } = usePedirTheme();
  const es = locale === "es";
  const importe = monto ? `${monto.toLocaleString(es ? "es-AR" : "en-US")}` : "";

  const mensaje = es
    ? `Hola DocYa, mi tarjeta es de otro país y quiero pagar ${consultaId ? `mi consulta #${consultaId}` : "una consulta"}${importe ? ` de $${importe}` : ""}. Necesito un medio de pago internacional. Mi país es: `
    : `Hi DocYa, I have a foreign card and want to pay for ${consultaId ? `my consultation #${consultaId}` : "a consultation"}${importe ? ` (ARS ${importe})` : ""}. I need an international payment option. My country is: `;

  return (
    <aside style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 14, border: `1px solid ${border}`, textAlign: "left" }}>
      <div style={{ flex: "1 1 220px", fontSize: 13, lineHeight: 1.45, color: muted }}>
        <strong style={{ display: "block", color: text, fontSize: 14 }}>
          {es ? "¿Tu tarjeta es de otro país?" : "Paying with a foreign card?"}
        </strong>
        {es
          ? "Si no te funciona, escribinos y te pasamos un medio de pago internacional."
          : "If it doesn't work, message us and we'll send you an international payment option."}
        {es && <span lang="en" style={{ display: "block", marginTop: 2, fontSize: 12 }}>Foreign card not working? Message us.</span>}
      </div>
      <a
        href={`https://wa.me/5491168700607?text=${encodeURIComponent(mensaje)}`}
        target="_blank"
        rel="noopener noreferrer"
        style={{ minHeight: 44, display: "inline-flex", alignItems: "center", gap: 8, padding: "0 14px", borderRadius: 12, border: "1px solid #25d366", color: text, fontSize: 13, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap" }}
      >
        <FaWhatsapp size={18} color="#25d366" aria-hidden="true" /> {es ? "Escribir a soporte" : "Message support"}
      </a>
    </aside>
  );
}
