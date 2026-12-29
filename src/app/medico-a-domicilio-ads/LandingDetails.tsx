"use client";

import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { rememberAdsSignup } from "@/lib/marketing/adsLanding";
import { landingEvidence } from "@/lib/marketing/measurement";
import styles from "./landing.module.css";

const shifts = [
  { key: "medico-diurna", label: "Diurna", hours: "07:00 a 20:00" },
  { key: "medico-nocturna", label: "Nocturna", hours: "20:00 a 07:00" },
] as const;
const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export default function LandingDetails() {
  const [quotes, setQuotes] = useState<Record<string, { monto: number }> | null>(null);

  useEffect(() => {
    const evidence = landingEvidence(location.href, document.referrer);
    const paidCampaign = evidence.utm_source === "google" && evidence.utm_medium === "cpc" && evidence.utm_campaign;
    if (evidence.gclid || paidCampaign) rememberAdsSignup("domicilio");

    const controller = new AbortController();
    fetch("/api/tarifas-publicas", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : {})
      .then(data => setQuotes(data))
      .catch(() => { if (!controller.signal.aborted) setQuotes({}); });
    return () => controller.abort();
  }, []);

  return (
    <section className={styles.card} id="tarifas" aria-labelledby="tarifas-titulo">
      <Wallet aria-hidden />
      <h2 id="tarifas-titulo">Tarifas de la visita</h2>
      <dl className={styles.tariffs} aria-live="polite">
        {shifts.map(({ key, label, hours }) => {
          const amount = quotes?.[key]?.monto;
          return <div key={key}>
            <dt>{label} <small>{hours}</small></dt>
            <dd>{amount ? currency.format(amount) : quotes === null ? "Cargando…" : "Consultar al solicitar"}</dd>
          </div>;
        })}
      </dl>
      <p>Importes en pesos argentinos con el cargo de gestión incluido. Antes de confirmar, vas a ver la tarifa vigente y cualquier cargo adicional.</p>
    </section>
  );
}