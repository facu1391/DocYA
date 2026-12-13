"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearSession, getToken } from "@/lib/recetario/auth";

const login = "/recetario/login?volver=miganancia";
const api = process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "";
const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 });

type Amount = number | string;
type Cycle = {
  starts_on: string; ends_on: string; fixed_ars: Amount; cycle_cap: number; extra_ars: Amount;
  fijo_pagado: Amount; cubiertas: number; reservadas: number; extras: number; extras_ars: Amount; estado_fijo: string;
};
type Data = {
  nombre: string; saldo: Amount;
  semana: { periodo: string; consultas: number; consultas_domicilio: number; consultas_teleconsulta: number;
    comision_porcentaje: number; cobrado_efectivo_real: Amount; cobrado_app_neto_real: Amount };
  tarifas: { tipo: string; monto: Amount; cargo_gestion: Amount; monto_final: Amount }[];
  pagos: { id: number; consulta_id: number; fecha: string | null; metodo_pago: string; monto_total: Amount;
    medico_neto: Amount; docya_comision: Amount; servicio: string; cubierta: boolean | null }[];
  liquidaciones: { periodo_inicio: string; periodo_fin: string; monto_pagado: Amount; fecha_liquidacion: string; estado: string }[];
  ciclos: Cycle[];
};

const labels: Record<string, string> = {
  diurna: "Domicilio diurno", nocturna: "Domicilio nocturno", diurna_enfermero: "Enfermería diurna",
  nocturna_enfermero: "Enfermería nocturna", teleconsulta_diurna: "Teleconsulta diurna",
  teleconsulta_nocturna: "Teleconsulta nocturna", en_curso: "Ciclo en curso", pendiente: "Pendiente",
  acreditado: "Acreditado al saldo", pagado: "Pagado", pago_parcial: "Pago parcial", fallido: "Fallido",
  qr_mp: "Mercado Pago QR", saldo_mp: "Saldo Mercado Pago", referral_voucher: "Cupón de referido",
  efectivo: "Efectivo", transferencia: "Transferencia", paypal: "PayPal", tarjeta: "Tarjeta",
};

function amount(value: Amount) { return money.format(Number(value)); }
function date(value: string | null) { return value ? value.slice(0, 10).split("-").reverse().join("/") : "—"; }
const card = "rounded-2xl border border-current/15 bg-current/5 p-4 sm:p-5";

export default function MisGanancias() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [cycleIndex, setCycleIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const token = getToken();
        if (!token) { router.replace(login); return; }
        const res = await fetch(api + "/auth/medico/mis-ganancias", {
          headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal,
        });
        if (res.status === 401) { clearSession(); router.replace(login); return; }
        const result = await res.json().catch(() => null);
        if (!res.ok || !result) throw new Error(typeof result?.detail === "string" ? result.detail : "No pudimos cargar tus ganancias.");
        setData(result);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "No pudimos cargar tus ganancias.");
      }
    }
    void load();
    return () => controller.abort();
  }, [router, attempt]);

  const cycle = data?.ciclos[cycleIndex];
  const rate = data?.semana.comision_porcentaje ?? 20;
  const commission = rate > 0 && rate <= 100 ? rate : 20;
  return (
    <main className="min-h-screen bg-[var(--hero-bg)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-sm font-semibold text-teal-600 dark:text-teal-300">DocYa Pro</p>
            <h1 className="text-3xl font-bold">Mis ganancias</h1>
            {data?.nombre && <p className="mt-1 text-sm text-text-muted">{data.nombre}</p>}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link className="underline underline-offset-4" href="/recetario/dashboard">Mi cuenta Pro</Link>
            <button className="rounded-lg border border-current/20 px-3 py-2" onClick={() => { clearSession(); router.replace(login); }}>Cerrar sesión</button>
          </div>
        </header>
        {error ? <div role="alert" className={card}><p>{error}</p>
          <button className="mt-2 underline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Reintentar</button>
        </div> : !data ? <p role="status">Cargando tus ganancias…</p> : <>
          <section aria-label="Ganancias de la semana" className="space-y-3">
            <h2 className="text-xl font-semibold">Esta semana</h2>
            <p className="text-sm text-text-muted">{data.semana.periodo}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className={card}><p>{Number(data.saldo) < 0 ? "Comisión pendiente" : "Saldo por cobrar"}</p><strong className="text-xl">{amount(Math.abs(Number(data.saldo)))}</strong></div>
              <div className={card}><p>Cobrado por la app · Neto</p><strong className="text-xl">{amount(data.semana.cobrado_app_neto_real)}</strong></div>
              <div className={card}><p>Cobrado en efectivo</p><strong className="text-xl">{amount(data.semana.cobrado_efectivo_real)}</strong></div>
              <div className={card}><p>Consultas finalizadas</p><strong className="text-xl">{data.semana.consultas}</strong><p className="text-sm text-text-muted">{data.semana.consultas_teleconsulta} online · {data.semana.consultas_domicilio} a domicilio</p></div>
            </div>
          </section>
          {cycle && <section className={card} aria-labelledby="hibrido">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="hibrido" className="text-xl font-semibold">Modalidad híbrida</h2>
              <label className="text-sm">Ciclo <select className="ml-2 rounded-lg border border-current/20 bg-[var(--hero-bg)] p-2" value={cycleIndex} onChange={event => setCycleIndex(Number(event.target.value))}>
                {data.ciclos.map((item, index) => <option value={index} key={item.starts_on}>{date(item.starts_on)} al {date(item.ends_on)}</option>)}
              </select></label>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div><dt>Teleconsultas cubiertas</dt><dd className="font-semibold">{cycle.cubiertas} de {cycle.cycle_cap}</dd></div>
              <div><dt>Cupo reservado</dt><dd className="font-semibold">{cycle.reservadas} en curso</dd></div>
              <div><dt>Extras · {amount(cycle.extra_ars)} c/u</dt><dd className="font-semibold">{cycle.extras} · {amount(cycle.extras_ars)}</dd></div>
              <div><dt>Fijo del ciclo</dt><dd className="font-semibold">{amount(cycle.fixed_ars)} · {labels[cycle.estado_fijo]}</dd>
                {Number(cycle.fijo_pagado) > 0 && <dd className="text-sm">{amount(cycle.fijo_pagado)} pagados</dd>}</div>
            </dl>
          </section>}
          <section className={card} aria-labelledby="pagos">
            <h2 id="pagos" className="mb-3 text-xl font-semibold">Últimos movimientos por consulta</h2>
            {data.pagos.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm">
              <thead><tr className="border-b border-current/15"><th className="p-2">Consulta</th><th className="p-2">Medio de pago</th><th className="p-2">Cobrado</th><th className="p-2">DocYa</th><th className="p-2">Tu neto</th></tr></thead>
              <tbody>{data.pagos.map(pago => <tr key={pago.id} className="border-b border-current/10">
                <td className="p-2"><strong>#{pago.consulta_id}</strong> · {date(pago.fecha)}<br />
                  <span className="text-text-muted">{pago.cubierta === true ? "Cubierta por el fijo" : pago.cubierta === false ? "Extra híbrida" : pago.servicio === "teleconsulta" ? "Teleconsulta" : "Domicilio"}</span>
                </td>
                <td className="p-2">{labels[pago.metodo_pago] || pago.metodo_pago}</td><td className="p-2">{amount(pago.monto_total)}</td>
                <td className="p-2">{amount(pago.docya_comision)}</td><td className="p-2 font-semibold">{amount(pago.medico_neto)}</td>
              </tr>)}</tbody>
            </table></div> : <p>Todavía no hay movimientos registrados.</p>}
          </section>
          <section className={card} aria-labelledby="liquidaciones">
            <h2 id="liquidaciones" className="mb-3 text-xl font-semibold">Liquidaciones recientes</h2>
            {data.liquidaciones.length ? <ul className="divide-y divide-current/15">{data.liquidaciones.map((item, index) => <li key={index} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span>{date(item.periodo_inicio)} al {date(item.periodo_fin)}</span><span>{labels[item.estado] || item.estado} · <strong>{amount(item.monto_pagado)}</strong></span>
            </li>)}</ul> : <p>Todavía no hay liquidaciones registradas.</p>}
          </section>
          <section className={card} aria-labelledby="tarifas">
            <h2 id="tarifas" className="text-xl font-semibold">Tarifas y comisiones</h2>
            <p className="my-2 text-sm text-text-muted">Comisión general de DocYa {commission} %. Los movimientos anteriores muestran el reparto registrado para cada consulta.</p>
            <ul className="divide-y divide-current/15">{data.tarifas.map(tarifa => <li key={tarifa.tipo} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span>{labels[tarifa.tipo] || tarifa.tipo}</span><span>{amount(tarifa.monto)} base + {amount(tarifa.cargo_gestion)} gestión · <strong>{amount(tarifa.monto_final)}</strong><br /><span className="text-text-muted">Neto habitual {amount(Number(tarifa.monto) * (1 - commission / 100))}</span></span>
            </li>)}</ul>
          </section>
        </>}
      </div>
    </main>
  );
}
