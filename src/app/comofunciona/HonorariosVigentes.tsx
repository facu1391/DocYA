"use client";

import { useEffect, useState } from "react";
import { House, Moon, Sun, Video, type LucideIcon } from "lucide-react";
import type { professionalModalities } from "@/components/professionals/modalities";

type Modality = (typeof professionalModalities)[number]["id"];

const rows: { icon: LucideIcon; label: string; day: Modality; night: Modality }[] = [
  { icon: Video, label: "Teleconsulta", day: "teleconsulta-diurna", night: "teleconsulta-nocturna" },
  { icon: House, label: "Médico a domicilio", day: "medico-diurna", night: "medico-nocturna" },
];

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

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
        <div className="overflow-hidden rounded-2xl border">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <td className="p-3 sm:p-5" />
                <th scope="col" className="p-3 font-semibold sm:p-5"><Sun size={20} className="mb-1 text-amber-600 dark:text-amber-300" aria-hidden="true" />De día</th>
                <th scope="col" className="p-3 font-semibold sm:p-5"><Moon size={20} className="mb-1 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />De noche</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ icon: Icon, label, day, night }) => (
                <tr key={label} className="border-b last:border-b-0">
                  <th scope="row" className="p-3 font-medium sm:p-5"><Icon size={20} className="mb-1 text-teal-700 dark:text-teal-300" aria-hidden="true" />{label}</th>
                  {[day, night].map((id) => (
                    <td key={id} className="p-3 text-lg font-bold tabular-nums sm:p-5 sm:text-2xl">
                      {fees[id] === undefined ? <span className="text-base font-normal text-text-muted">No disponible</span> : pesos.format(fees[id])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

