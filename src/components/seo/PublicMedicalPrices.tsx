"use client";

import { useEffect, useState } from "react";

type Service = "teleconsulta" | "medico";
type Language = "es-AR" | "en" | "pt-BR";

const labels = {
  "es-AR": ["Tarifas vigentes", "Teleconsulta", "Visita a domicilio", "Día", "Noche", "Consultá el importe antes de confirmar en DocYa."],
  en: ["Current prices", "Video consultation", "In-person visit", "Daytime", "Nighttime", "Check the total before confirming in DocYa."],
  "pt-BR": ["Preços atualizados", "Consulta por vídeo", "Visita médica", "Diurno", "Noturno", "Confira o valor antes de confirmar o pedido na DocYa."],
};

export default function PublicMedicalPrices({ language, services }: { language: Language; services: Service[] }) {
  const [quotes, setQuotes] = useState<Record<string, { monto: number }>>({});
  const [heading, video, visit, day, night, fallback] = labels[language];

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    fetch("/api/tarifas-publicas", { cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.json() : {})
      .then(setQuotes)
      .catch(() => {})
      .finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, []);

  const money = new Intl.NumberFormat(language, { style: "currency", currency: "ARS", currencyDisplay: "code" });
  return (
    <section className="mx-auto max-w-3xl px-6 py-8" aria-labelledby="medical-prices">
      <div className="surface rounded-2xl p-6">
        <h2 id="medical-prices" className="mb-3 text-xl font-semibold">{heading}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((service) => (
            <div key={service}>
              <h3 className="font-semibold">{service === "medico" ? visit : video}</h3>
              {(["diurna", "nocturna"] as const).map((shift) => {
                const amount = quotes?.[`${service}-${shift}`]?.monto;
                return <p key={shift} className="text-text-muted">{shift === "diurna" ? day : night} · {amount > 0 && Number.isFinite(amount) ? money.format(amount) : "—"}</p>;
              })}
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-text-muted">{fallback}</p>
      </div>
    </section>
  );
}
