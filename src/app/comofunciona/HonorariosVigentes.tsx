"use client";

import { useEffect, useState } from "react";
import { professionalModalities } from "@/components/professionals/modalities";

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

export default function HonorariosVigentes() {
  const [fees, setFees] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadFees() {
      try {
        const response = await fetch("/api/profesionales/honorarios", { signal: controller.signal });
        setFees(response.ok ? await response.json() : {});
      } catch {
        if (!controller.signal.aborted) setFees({});
      }
    }
    void loadFees();
    return () => controller.abort();
  }, []);

  return (
    <div aria-live="polite">
      {fees === null ? (
        <p className="text-text-muted">Consultando honorarios vigentes…</p>
      ) : Object.keys(fees).length === 0 ? (
        <p className="text-text-muted">Los honorarios vigentes no están disponibles en este momento.</p>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-2">
          {professionalModalities.map(({ id, label }) => (
            <div key={id} className="surface rounded-xl p-4">
              <dt className="text-text-muted">{id === "teleconsulta-diurna" ? "Teleconsulta diurna" : label}</dt>
              <dd className="mt-1 font-semibold">{fees[id] === undefined ? "No disponible" : pesos.format(fees[id])}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

