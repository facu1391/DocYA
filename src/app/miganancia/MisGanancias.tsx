"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Banknote, ChevronLeft, ChevronRight, ClipboardCheck, House, LogOut, Smartphone, TrendingUp, UserRound, Video, Zap } from "lucide-react";
import styles from "./mis-ganancias.module.css";
import { useRouter } from "next/navigation";
import { clearSession, getToken } from "@/lib/recetario/auth";
import {
  type Movement, type Period, type StatusFilter, date, filterMovements, inPeriod, periodRange, summarize, todayArgentina,
} from "./resumen";

const benefitKey = "docya_beneficio_domicilios";
const login = "/recetario/login?volver=miganancia";
const api = process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "";
const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const PAGE = 20;

type Amount = number | string;
type Cycle = {
  starts_on: string; ends_on: string; fixed_ars: Amount; cycle_cap: number; extra_ars: Amount;
  fijo_pagado: Amount; cubiertas: number; reservadas: number; extras: number; extras_ars: Amount; estado_fijo: string;
};
type Data = {
  nombre: string; saldo: Amount;
  semana: { comision_porcentaje: number };
  movimientos?: Movement[];
  saldo_detalle?: Record<"consultas" | "efectivo" | "fijo" | "ajustes" | "en_proceso" | "anteriores", Amount>;
  total_recibido?: Amount;
  tarifas: { tipo: string; monto: Amount; cargo_gestion: Amount; monto_final: Amount }[];
  liquidaciones: { periodo_inicio: string; periodo_fin: string; monto_pagado: Amount; fecha_liquidacion: string; estado: string }[];
  ciclos: Cycle[];
  cupo_hibrido_hoy?: { fecha: string; tope: number; cubiertas: number; reservadas: number; extras: number; extras_ars: Amount } | null;
};

const rates: Record<string, string> = {
  diurna: "Domicilio de día", nocturna: "Domicilio de noche", diurna_enfermero: "Enfermería de día",
  nocturna_enfermero: "Enfermería de noche", teleconsulta_diurna: "Teleconsulta de día", teleconsulta_nocturna: "Teleconsulta de noche",
};
const methods: Record<string, string> = {
  qr_mp: "Mercado Pago QR", saldo_mp: "Mercado Pago", referral_voucher: "Cupón de DocYa", efectivo: "Efectivo",
  transferencia: "Transferencia", paypal: "PayPal", tarjeta: "Tarjeta", sin_registro: "Sin registro de pago",
};
const settlementStates: Record<string, string> = { pagado: "Transferido", pendiente: "En proceso", fallido: "Rechazado" };
const fixedStates: Record<string, string> = {
  en_curso: "Se suma a tu saldo cuando cierra el ciclo", pendiente: "Ciclo cerrado. Falta sumarlo a tu saldo",
  acreditado: "Ya está sumado a tu saldo", pagado: "Ya te lo pagamos", pago_parcial: "Pagado en parte",
};
const states: Record<Movement["estado"], [string, string]> = {
  por_cobrar: ["Por cobrar", styles.waiting],
  pago_en_proceso: ["Pago en proceso", styles.waiting],
  pagada: ["Pagada", styles.paid],
  incluida_en_fijo: ["Incluida en tu fijo", styles.fixed],
  cobrada_efectivo: ["La cobraste en efectivo", styles.paid],
  comision_a_descontar: ["La cobraste en efectivo", styles.paid],
  saldada_antes: ["Saldada antes", styles.paid],
  en_revision: ["En revisión", styles.review],
};
const filters: [StatusFilter, string][] = [
  ["todas", "Todas"], ["por_cobrar", "Por cobrar"], ["teleconsultas", "Teleconsultas"],
  ["hibridas", "Híbridas"], ["domicilio", "A domicilio"], ["efectivo", "Efectivo"],
];

function amount(value: Amount) { return money.format(Number(value)); }
function plural(count: number, one: string, many: string) { return `${count} ${count === 1 ? one : many}`; }
function lastDay(value: string) {
  const day = new Date(value.slice(0, 10) + "T12:00:00Z");
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

export default function MisGanancias() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [cycleIndex, setCycleIndex] = useState(0);
  const [period, setPeriod] = useState<Period>("semana");
  const [back, setBack] = useState(0);
  const [filter, setFilter] = useState<StatusFilter>("todas");
  const [visible, setVisible] = useState(PAGE);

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

  // El beneficio es para quienes hacen teleconsultas. El cartel se abre una vez por mes; el aviso queda siempre.
  const benefit = useRef<HTMLDialogElement>(null);
  const showBenefit = Boolean(data?.tarifas.some(tarifa => tarifa.tipo.startsWith("teleconsulta_")));
  useEffect(() => {
    if (!showBenefit) return;
    const month = todayArgentina().slice(0, 7);
    try {
      if (localStorage.getItem(benefitKey) === month) return;
      localStorage.setItem(benefitKey, month);
    } catch { return; }
    benefit.current?.showModal();
  }, [showBenefit]);

  const all = useMemo(() => data?.movimientos ?? [], [data]);
  const range = periodRange(period, back, todayArgentina());
  const selected = all.filter(item => inPeriod(item, range));
  const totals = summarize(selected);
  const rows = filterMovements(selected, filter);
  const oldest = all.length ? all[all.length - 1].fecha : "";
  // Sólo viene cargado mientras la modalidad híbrida está activa.
  const today = data?.cupo_hibrido_hoy;
  const cycle = today ? data?.ciclos[cycleIndex] : undefined;
  const rate = data?.semana.comision_porcentaje ?? 20;
  const commission = rate > 0 && rate <= 100 ? rate : 20;
  const balance = Number(data?.saldo ?? 0);
  const allTotals = summarize(all);
  const parts = data?.saldo_detalle;
  const balanceRows: [string, Amount][] = parts ? ([
    [`${plural(allTotals.porCobrar, "consulta cobrada", "consultas cobradas")} por DocYa`, parts.consultas],
    [`Comisión de ${plural(allTotals.comisionesPendientes, "consulta que cobraste", "consultas que cobraste")} en efectivo`, parts.efectivo],
    ["Fijo de la modalidad híbrida", parts.fijo],
    ["Pago en proceso", parts.en_proceso],
    ["Ajustes", parts.ajustes],
    ["Otros movimientos", parts.anteriores],
  ] as [string, Amount][]).filter(([, value]) => Number(value) !== 0) : [];
  const kinds: [string, { cantidad: number; ganancia: number }, string?][] = [
    ["Teleconsultas", totals.tipos.teleconsulta],
    ["Teleconsultas híbridas dentro del fijo", totals.tipos.cubierta, "Incluidas en tu fijo"],
    ["Teleconsultas híbridas extra", totals.tipos.extra],
    ["Consultas a domicilio", totals.tipos.domicilio],
  ];
  const choosePeriod = (value: Period) => { setPeriod(value); setBack(0); setVisible(PAGE); };
  const move = (step: number) => { setBack(value => value + step); setVisible(PAGE); };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.topbar}>
            <Link href="/recetario/dashboard" className={styles.logo} aria-label="DocYa Pro">
              <Image src="/logo-pro-light.png" alt="DocYa Pro" width={2574} height={999} priority />
            </Link>
            <nav className={styles.actions} aria-label="Cuenta profesional">
              <Link href="/recetario/dashboard"><UserRound size={17} aria-hidden /> Mi cuenta</Link>
              <button type="button" onClick={() => { clearSession(); router.replace(login); }}><LogOut size={17} aria-hidden /> Salir</button>
            </nav>
          </div>
          <div className={styles.heroBody}>
            <div>
              <h1>Mis ganancias</h1>
              {data?.nombre && <p className={styles.name}>{data.nombre}</p>}
            </div>
            {data && <div className={styles.balance}>
              <p>{balance < 0 ? "Comisión que le debés a DocYa" : "Tenés por cobrar"}</p>
              <strong>{amount(Math.abs(balance))}</strong>
              {balanceRows.length > 0 && <dl className={styles.breakdown}>
                {balanceRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{Number(value) > 0 ? "+ " : "− "}{amount(Math.abs(Number(value)))}</dd></div>)}
              </dl>}
              {balance === 0 && <small>Estás al día: no hay nada pendiente.</small>}
            </div>}
          </div>
        </header>
        {error ? <div role="alert" className={styles.card}><p>{error}</p>
          <button type="button" className={styles.more} onClick={() => { setError(""); setAttempt(value => value + 1); }}>Reintentar</button>
        </div> : !data ? <p role="status" className={styles.empty}>Cargando tus ganancias…</p> : <>
          {showBenefit && <section className={styles.benefit} aria-labelledby="beneficio">
            <span aria-hidden><Zap size={28} /></span>
            <div>
              <h2 id="beneficio">Hacé domicilios y sumá más teleconsultas</h2>
              <p>Con cada domicilio que terminás, recibís las teleconsultas 5 segundos antes durante 10 días. Así tenés más chances de tomarlas.</p>
            </div>
          </section>}
          {showBenefit && <dialog ref={benefit} className={styles.dialog} aria-labelledby="beneficio-cartel">
            <span aria-hidden><Zap size={36} /></span>
            <p>Beneficio para médicos</p>
            <h2 id="beneficio-cartel">Hacé domicilios y sumá más teleconsultas</h2>
            <ul>
              <li><House size={20} aria-hidden /> Terminás una consulta a domicilio.</li>
              <li><Zap size={20} aria-hidden /> Durante 10 días recibís las teleconsultas 5 segundos antes.</li>
              <li><TrendingUp size={20} aria-hidden /> Tenés más chances de tomarlas y ganar más. Con otro domicilio, los 10 días empiezan de nuevo.</li>
            </ul>
            <form method="dialog"><button type="submit">Entendido</button></form>
          </dialog>}
          <section aria-labelledby="resumen">
            <div className={styles.periodBar}>
              <div>
                <h2 id="resumen">{period === "todo" ? "Desde que empezaste" : back === 0 ? (period === "semana" ? "Esta semana" : "Este mes") : back === 1 ? (period === "semana" ? "Semana pasada" : "Mes pasado") : (period === "semana" ? "Semana elegida" : "Mes elegido")}</h2>
                {range && <p className={styles.muted} aria-live="polite">{date(range[0])} al {date(range[1])}</p>}
              </div>
              <div className={styles.periodControls}>
                <div className={styles.segmented} role="group" aria-label="Período">
                  {([["semana", "Semana"], ["mes", "Mes"], ["todo", "Todo"]] as [Period, string][]).map(([value, label]) =>
                    <button type="button" key={value} aria-pressed={period === value} onClick={() => choosePeriod(value)}>{label}</button>)}
                </div>
                {range && <div className={styles.weekNav}>
                  <button type="button" aria-label="Período anterior" disabled={!oldest || oldest >= range[0]} onClick={() => move(1)}><ChevronLeft size={18} aria-hidden /></button>
                  <button type="button" aria-label="Período siguiente" disabled={back === 0} onClick={() => move(-1)}><ChevronRight size={18} aria-hidden /></button>
                </div>}
              </div>
            </div>
            <div className={styles.metrics}>
              <div className={styles.card + " " + styles.main}><TrendingUp aria-hidden /><p>Ganaste</p><strong>{amount(totals.ganancia)}</strong>
                <small>{totals.tipos.cubierta.cantidad ? "Ya sin la comisión. El fijo híbrido va aparte" : "Ya descontada la comisión de DocYa"}</small></div>
              <div className={styles.card}><Smartphone aria-hidden /><p>Por la app</p><strong>{amount(totals.app.ganancia)}</strong>
                <small>{plural(totals.app.cantidad, "consulta", "consultas")} · te lo transfiere DocYa</small></div>
              <div className={styles.card}><Banknote aria-hidden /><p>En efectivo</p><strong>{amount(totals.efectivo.ganancia)}</strong>
                <small>{totals.efectivo.cantidad ? `Recibiste ${amount(totals.efectivo.recibido)} en ${plural(totals.efectivo.cantidad, "consulta", "consultas")}` : "Sin consultas en efectivo"}</small></div>
              <div className={styles.card}><ClipboardCheck aria-hidden /><p>Consultas</p><strong>{totals.cantidad}</strong>
                <small>{totals.teleconsultas} online · {totals.tipos.domicilio.cantidad} a domicilio</small></div>
            </div>
            {totals.cantidad > 0 && <div className={styles.card + " " + styles.kinds}>
              <h3>Qué hiciste y cuánto ganaste</h3>
              <ul className={styles.list}>
                {kinds.filter(([, item]) => item.cantidad > 0).map(([label, item, note]) => <li key={label} className={styles.listRow}>
                  <span><b className={styles.count}>{item.cantidad}</b> {label}</span><strong>{note ?? amount(item.ganancia)}</strong>
                </li>)}
                <li className={styles.listRow + " " + styles.total}><span>Total ganado</span><strong>{amount(totals.ganancia)}</strong></li>
              </ul>
            </div>}
          </section>

          {cycle && <section className={styles.card} aria-labelledby="hibrido">
            <div className={styles.periodBar}>
              <h2 id="hibrido">Tu modalidad híbrida</h2>
              <label className={styles.cycle}>Ciclo <select value={cycleIndex} onChange={event => setCycleIndex(Number(event.target.value))}>
                {data.ciclos.map((item, index) => <option value={index} key={item.starts_on}>{date(item.starts_on)} al {date(lastDay(item.ends_on))}</option>)}
              </select></label>
            </div>
            <p className={styles.note}>Cobrás un fijo por hasta {cycle.cycle_cap} teleconsultas por ciclo{today && cycleIndex === 0 ? `, ${today.tope} por día` : ""}. Las que hacés de más son extras y se pagan aparte, {amount(cycle.extra_ars)} cada una.</p>
            <dl className={styles.hybrid}>
              <div><dt>Dentro del fijo</dt><dd><strong>{cycle.cubiertas} de {cycle.cycle_cap}</strong></dd>
                <dd className={styles.progress}><progress aria-label="Teleconsultas dentro del fijo en el ciclo" value={cycle.cubiertas} max={cycle.cycle_cap} /></dd></div>
              <div><dt>Extras</dt><dd><strong>{cycle.extras} · {amount(cycle.extras_ars)}</strong></dd></div>
              <div><dt>Fijo del ciclo</dt><dd><strong>{amount(cycle.fixed_ars)}</strong></dd>
                <dd className={styles.muted}>{fixedStates[cycle.estado_fijo]}{cycle.estado_fijo === "pago_parcial" ? `: ${amount(cycle.fijo_pagado)}` : ""}</dd></div>
            </dl>
            {today && cycleIndex === 0 && <p className={styles.today}><b>Hoy:</b> {today.cubiertas} de {today.tope} del fijo
              {today.reservadas > 0 && ` · ${today.reservadas} en curso`} · {plural(today.extras, "extra", "extras")}{today.extras > 0 && ` (${amount(today.extras_ars)})`}</p>}
          </section>}

          <section className={styles.card} aria-labelledby="consultas">
            <h2 id="consultas">Consulta por consulta</h2>
            <div className={styles.filters} role="group" aria-label="Filtrar consultas">
              {filters.map(([value, label]) => {
                const count = filterMovements(selected, value).length;
                return (value !== "todas" && !count && filter !== value) || (value === "hibridas" && !today) ? null :
                  <button type="button" key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); setVisible(PAGE); }}>{label} <span>{count}</span></button>;
              })}
            </div>
            {rows.length ? <ul className={styles.movements}>{rows.slice(0, visible).map(item => {
              const [label, tone] = states[item.estado];
              const covered = item.hibrida === "cubierta";
              const plain = !item.hibrida && Number(item.comision) >= 0;
              return <li key={item.consulta_id}>
                <span className={styles.kindIcon} aria-hidden>{item.tipo === "teleconsulta" ? <Video size={19} /> : <House size={19} />}</span>
                <div className={styles.what}>
                  <strong>{item.tipo === "teleconsulta" ? "Teleconsulta" : "A domicilio"}{item.hibrida && (covered ? " híbrida" : " híbrida extra")}</strong>
                  <small>{date(item.fecha)} · Consulta #{item.consulta_id} · {methods[item.metodo_pago] || item.metodo_pago}</small>
                  {item.paciente && <span className={styles.patient}><b>{item.paciente}</b>{item.edad != null && `, ${item.edad} ${item.edad === 1 ? "año" : "años"}`}{item.tipo === "domicilio" && item.localidad && ` · ${item.localidad}`}</span>}
                  {item.documento && <span className={styles.patient}>{item.documento}</span>}
                  {item.motivo && (item.motivo.length > 160
                    ? <details className={styles.reason}><summary><span>Motivo: {item.motivo}</span><u>Ver completo</u></summary></details>
                    : <span className={styles.reason}>Motivo: {item.motivo}</span>)}
                  {item.estado !== "en_revision" && plain && <small>El paciente pagó {amount(item.pagado_paciente)} · DocYa {amount(Number(item.comision) + Number(item.cargo_gestion))}
                    {Number(item.cargo_gestion) > 0 && ` (comisión ${amount(item.comision)} + gestión ${amount(item.cargo_gestion)})`}</small>}
                  {item.estado === "comision_a_descontar" && <small>Se descuentan {amount(Math.abs(Number(item.pendiente)))} de tu saldo</small>}
                </div>
                <div className={styles.earned}>
                  {(!covered || Number(item.ganancia) !== 0) && item.estado !== "en_revision" && <strong>{amount(item.ganancia)}</strong>}
                  <span className={styles.status + " " + tone}>{label}{item.estado === "pagada" && item.pagado_el ? ` el ${date(item.pagado_el)}` : ""}</span>
                </div>
              </li>;
            })}</ul> : <p className={styles.empty}>{selected.length ? "No hay consultas de este tipo en el período." : "No hiciste consultas en este período."}</p>}
            {rows.length > visible && <button type="button" className={styles.more} onClick={() => setVisible(value => value + PAGE)}>Ver más ({rows.length - visible})</button>}
          </section>

          <div className={styles.details}>
            <section className={styles.card} aria-labelledby="liquidaciones">
              <h2 id="liquidaciones">Pagos que te hicimos</h2>
              {Number(data.total_recibido ?? 0) > 0 && <p className={styles.note}>En total recibiste <b>{amount(data.total_recibido ?? 0)}</b>.</p>}
              {data.liquidaciones.length ? <ul className={styles.list}>{data.liquidaciones.map((item, index) => <li key={index} className={styles.listRow}>
                <span>{Number(item.monto_pagado) < 0 ? "Comisión que pagaste" : settlementStates[item.estado] || item.estado} el {date(item.fecha_liquidacion)}<br />
                  <small className={styles.muted}>Consultas del {date(item.periodo_inicio)} al {date(item.periodo_fin)}</small></span>
                <strong>{amount(Math.abs(Number(item.monto_pagado)))}</strong>
              </li>)}</ul> : <p className={styles.empty}>Todavía no hay pagos registrados.</p>}
            </section>
            <section className={styles.card} aria-labelledby="tarifas">
              <h2 id="tarifas">Cuánto ganás por consulta</h2>
              <ul className={styles.list}>{data.tarifas.map(tarifa => {
                const extra = today && tarifa.tipo.startsWith("teleconsulta_") ? data.ciclos[0]?.extra_ars : undefined;
                return <li key={tarifa.tipo} className={styles.listRow}>
                  <span>{rates[tarifa.tipo] || tarifa.tipo}{extra !== undefined && " extra, fuera del fijo"}</span>
                  <strong>{amount(extra ?? Number(tarifa.monto) * (1 - commission / 100))}</strong>
                </li>;
              })}</ul>
            </section>
          </div>
        </>}
      </div>
    </main>
  );
}
