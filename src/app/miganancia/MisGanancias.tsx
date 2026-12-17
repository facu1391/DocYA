"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Banknote, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardCheck, LogOut, Wallet } from "lucide-react";
import styles from "./mis-ganancias.module.css";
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
  semana_movimientos: { inicio: string; fin: string; atras: number; hay_anterior: boolean };
  pagos: { id: number; consulta_id: number; fecha: string | null; metodo_pago: string; monto_total: Amount;
    medico_neto: Amount; docya_comision: Amount; servicio: string; cubierta: boolean | null; dia_cupo?: string | null }[];
  liquidaciones: { periodo_inicio: string; periodo_fin: string; monto_pagado: Amount; fecha_liquidacion: string; estado: string }[];
  ciclos: Cycle[];
  cupo_hibrido_hoy?: { fecha: string; tope: number; cubiertas: number; reservadas: number; extras: number; extras_ars: Amount } | null;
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
const card = styles.card;

export default function MisGanancias() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [weeksBack, setWeeksBack] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const token = getToken();
        if (!token) { router.replace(login); return; }
        const res = await fetch(api + "/auth/medico/mis-ganancias?semana_atras=" + weeksBack, {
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
  }, [router, attempt, weeksBack]);

  const movements = data?.semana_movimientos;
  const pendingWeek = !!movements && movements.atras !== weeksBack;
  const cycle = data?.ciclos[cycleIndex];
  const rate = data?.semana.comision_porcentaje ?? 20;
  const commission = rate > 0 && rate <= 100 ? rate : 20;
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.topbar}>
            <Link href="/recetario/dashboard" className={styles.logo} aria-label="DocYa Pro">
              <Image src="/miganancia-docya.png" alt="DocYa" width={1624} height={636} priority />
            </Link>
            <nav className={styles.actions} aria-label="Cuenta profesional">
              <Link href="/recetario/dashboard">Mi cuenta Pro <ArrowUpRight size={16} aria-hidden /></Link>
              <button type="button" onClick={() => { clearSession(); router.replace(login); }}>Cerrar sesión <LogOut size={16} aria-hidden /></button>
            </nav>
          </div>
          <div className={styles.heroBody}>
            <div>
              <h1>Mis ganancias</h1>
              {data?.nombre && <p className={styles.name}>{data.nombre}</p>}
            </div>
            {data && <div className={styles.balance}>
              <Wallet size={21} aria-hidden />
              <p>{Number(data.saldo) < 0 ? "Comisión pendiente" : "Saldo por cobrar"}</p>
              <strong>{amount(Math.abs(Number(data.saldo)))}</strong>
            </div>}
          </div>
        </header>
        {error ? <div role="alert" className={card}><p>{error}</p>
          <button className="mt-2 underline" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Reintentar</button>
        </div> : !data ? <p role="status" className={styles.empty}>Cargando tus ganancias…</p> : <>
          <section aria-labelledby="semana">
            <div className={styles.weekHeader}>
              <h2 id="semana">Esta semana</h2>
              <p className={styles.period}>{data.semana.periodo.split(" → ").map(date).join(" al ")}</p>
            </div>
            <div className={styles.metrics}>
              <div className={card}><CircleDollarSign aria-hidden /><p>Cobrado por la app · Neto</p><strong>{amount(data.semana.cobrado_app_neto_real)}</strong></div>
              <div className={card}><Banknote aria-hidden /><p>Cobrado en efectivo</p><strong>{amount(data.semana.cobrado_efectivo_real)}</strong></div>
              <div className={card}><ClipboardCheck aria-hidden /><p>Consultas finalizadas</p><strong>{data.semana.consultas}</strong><small>{data.semana.consultas_teleconsulta} online · {data.semana.consultas_domicilio} a domicilio</small></div>
            </div>
          </section>
          {data.cupo_hibrido_hoy && <section className={card} aria-labelledby="hibrido-hoy">
            <div className={styles.weekHeader}>
              <h2 id="hibrido-hoy">Cupo híbrido de hoy</h2>
              <p className={styles.period}>{date(data.cupo_hibrido_hoy.fecha)}</p>
            </div>
            <dl className={styles.hybrid}>
              <div><dt>Cubiertas por el fijo</dt><dd>{data.cupo_hibrido_hoy.cubiertas} de {data.cupo_hibrido_hoy.tope} finalizadas</dd></div>
              <div><dt>Cupo reservado</dt><dd>{data.cupo_hibrido_hoy.reservadas} en curso</dd></div>
              <div><dt>Extras para el pago semanal</dt><dd>{data.cupo_hibrido_hoy.extras} · {amount(data.cupo_hibrido_hoy.extras_ars)}</dd></div>
            </dl>
            <p className={styles.note}>Las cubiertas se cobran con el fijo del ciclo. Las extras se suman a la liquidación semanal.</p>
          </section>}
          {cycle && <section className={card} aria-labelledby="hibrido">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="hibrido" className="text-xl font-semibold">Modalidad híbrida</h2>
              <label className={styles.cycle}>Ciclo <select value={cycleIndex} onChange={event => setCycleIndex(Number(event.target.value))}>
                {data.ciclos.map((item, index) => <option value={index} key={item.starts_on}>{date(item.starts_on)} al {date(item.ends_on)}</option>)}
              </select></label>
            </div>
            <dl className={styles.hybrid}>
              <div><dt>Teleconsultas cubiertas</dt><dd className="font-semibold">{cycle.cubiertas} de {cycle.cycle_cap}</dd>
                <dd className={styles.progress}><progress aria-label="Teleconsultas cubiertas en el ciclo" value={cycle.cubiertas} max={cycle.cycle_cap} /></dd></div>
              <div><dt>Cupo reservado</dt><dd className="font-semibold">{cycle.reservadas} en curso</dd></div>
              <div><dt>Extras · {amount(cycle.extra_ars)} c/u</dt><dd className="font-semibold">{cycle.extras} · {amount(cycle.extras_ars)}</dd></div>
              <div><dt>Fijo del ciclo</dt><dd className="font-semibold">{amount(cycle.fixed_ars)} · {labels[cycle.estado_fijo]}</dd>
                {Number(cycle.fijo_pagado) > 0 && <dd className="text-sm">{amount(cycle.fijo_pagado)} pagados</dd>}</div>
            </dl>
          </section>}
          <section className={card} aria-labelledby="pagos">
            <div className={styles.movementHeader}>
              <div>
                <h2 id="pagos">Movimientos por consulta</h2>
                {movements && <p className={styles.muted} aria-live="polite">
                  {pendingWeek ? "Cargando semana…" : date(movements.inicio) + " al " + date(movements.fin)}
                </p>}
              </div>
              {movements && <nav className={styles.weekNav} aria-label="Semanas de movimientos">
                <button type="button" disabled={pendingWeek || !movements.hay_anterior} onClick={() => setWeeksBack(value => value + 1)}>
                  <ChevronLeft size={16} aria-hidden /> Anterior
                </button>
                <button type="button" disabled={pendingWeek || weeksBack === 0} onClick={() => setWeeksBack(value => value - 1)}>
                  Siguiente <ChevronRight size={16} aria-hidden />
                </button>
              </nav>}
            </div>
            {!pendingWeek && (data.pagos.length ? <div className={styles.tableWrap} tabIndex={0} aria-label="Detalle de movimientos"><table className={styles.table}>
              <thead><tr className="border-b border-current/15"><th className="p-2">Consulta</th><th className="p-2">Medio de pago</th><th className="p-2">Cobrado</th><th className="p-2">DocYa</th><th className="p-2">Tu neto</th></tr></thead>
              <tbody>{data.pagos.map(pago => <tr key={pago.id} className="border-b border-current/10">
                <td className="p-2"><strong>#{pago.consulta_id}</strong> · {date(pago.fecha)}<br />
                  {pago.cubierta === true || pago.cubierta === false
                    ? <><span className={styles.status}>{pago.cubierta ? "Híbrida · Cubierta por el fijo" : "Híbrida · Extra semanal"}</span>
                        {pago.dia_cupo && <small className={styles.muted}> · Cupo del {date(pago.dia_cupo)}</small>}</>
                    : <span className={styles.muted}>{pago.servicio === "teleconsulta" ? "Teleconsulta" : "Domicilio"}</span>}
                </td>
                <td className="p-2">{labels[pago.metodo_pago] || pago.metodo_pago}</td><td className="p-2">{amount(pago.monto_total)}</td>
                <td className="p-2">{amount(pago.docya_comision)}</td><td className="p-2 font-semibold">{amount(pago.medico_neto)}</td>
              </tr>)}</tbody>
            </table></div> : <p className={styles.empty}>No hay movimientos registrados en esta semana.</p>)}
          </section>
          <div className={styles.details}>
          <section className={card} aria-labelledby="liquidaciones">
            <h2 id="liquidaciones" className="mb-3 text-xl font-semibold">Liquidaciones recientes</h2>
            {data.liquidaciones.length ? <ul className={styles.list}>{data.liquidaciones.map((item, index) => <li key={index} className={styles.listRow}>
              <span>{date(item.periodo_inicio)} al {date(item.periodo_fin)}</span><span className={styles.payment}><span className={styles.status}>{labels[item.estado] || item.estado}</span><strong>{amount(item.monto_pagado)}</strong></span>
            </li>)}</ul> : <p className={styles.empty}>Todavía no hay liquidaciones registradas.</p>}
          </section>
          <section className={card} aria-labelledby="tarifas">
            <h2 id="tarifas" className="text-xl font-semibold">Tarifas y comisiones</h2>
            <p className={styles.note}>Comisión general de DocYa {commission} %. Los movimientos anteriores muestran el reparto registrado para cada consulta.</p>
            <ul className={styles.list}>{data.tarifas.map(tarifa => <li key={tarifa.tipo} className={styles.listRow}>
              <span>{labels[tarifa.tipo] || tarifa.tipo}</span><span>{amount(tarifa.monto)} base + {amount(tarifa.cargo_gestion)} gestión · <strong>{amount(tarifa.monto_final)}</strong><br /><span className={styles.muted}>Neto habitual {amount(Number(tarifa.monto) * (1 - commission / 100))}</span></span>
            </li>)}</ul>
          </section>
          </div>
        </>}
      </div>
    </main>
  );
}
