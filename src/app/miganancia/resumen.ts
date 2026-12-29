// Cuentas de "Mis ganancias". Los totales salen de las mismas filas que ve el
// profesional, así que siempre coinciden con el detalle.

export type Movement = {
  consulta_id: number;
  fecha: string;
  tipo: "teleconsulta" | "domicilio";
  hibrida: "cubierta" | "extra" | null;
  metodo_pago: string;
  efectivo: boolean;
  pagado_paciente: number | string;
  cargo_gestion: number | string;
  comision: number | string;
  ganancia: number | string;
  pendiente: number | string;
  estado: "por_cobrar" | "pago_en_proceso" | "pagada" | "incluida_en_fijo" | "cobrada_efectivo" | "comision_a_descontar" | "saldada_antes" | "en_revision";
  pagado_el: string | null;
  paciente?: string | null;
  documento?: string | null;
  edad?: number | null;
  motivo?: string | null;
  localidad?: string | null;
};
export type Period = "semana" | "mes" | "todo";
export type StatusFilter = "todas" | "por_cobrar" | "teleconsultas" | "hibridas" | "domicilio" | "efectivo";

export function date(value: string | null) {
  return value ? value.slice(0, 10).split("-").reverse().join("/") : "—";
}

export function todayArgentina() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
}

/** Primer y último día del período; null = todo. Semanas de lunes a domingo. */
export function periodRange(period: Period, back: number, today: string): [string, string] | null {
  if (period === "todo") return null;
  const [year, month, day] = today.split("-").map(Number);
  const iso = (value: Date) => value.toISOString().slice(0, 10);
  if (period === "mes") {
    return [iso(new Date(Date.UTC(year, month - 1 - back, 1))), iso(new Date(Date.UTC(year, month - back, 0)))];
  }
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  const monday = day - weekday - back * 7;
  return [iso(new Date(Date.UTC(year, month - 1, monday))), iso(new Date(Date.UTC(year, month - 1, monday + 6)))];
}

export function inPeriod(item: Movement, range: [string, string] | null) {
  return !range || (item.fecha >= range[0] && item.fecha <= range[1]);
}

export function filterMovements(items: Movement[], filter: StatusFilter) {
  switch (filter) {
    case "por_cobrar": return items.filter(item => item.estado === "por_cobrar" || item.estado === "pago_en_proceso");
    case "teleconsultas": return items.filter(item => item.tipo === "teleconsulta");
    case "hibridas": return items.filter(item => item.hibrida);
    case "domicilio": return items.filter(item => item.tipo === "domicilio");
    case "efectivo": return items.filter(item => item.efectivo);
    default: return items;
  }
}

export function summarize(items: Movement[]) {
  const group = (rows: Movement[]) => ({
    cantidad: rows.length,
    ganancia: rows.reduce((sum, item) => sum + Number(item.ganancia), 0),
    recibido: rows.reduce((sum, item) => sum + Number(item.pagado_paciente), 0),
  });
  const online = items.filter(item => item.tipo === "teleconsulta");
  return {
    ...group(items),
    teleconsultas: online.length,
    porCobrar: items.filter(item => item.estado === "por_cobrar").length,
    comisionesPendientes: items.filter(item => item.estado === "comision_a_descontar").length,
    app: group(items.filter(item => !item.efectivo)),
    efectivo: group(items.filter(item => item.efectivo)),
    tipos: {
      teleconsulta: group(online.filter(item => !item.hibrida)),
      cubierta: group(online.filter(item => item.hibrida === "cubierta")),
      extra: group(online.filter(item => item.hibrida === "extra")),
      domicilio: group(items.filter(item => item.tipo === "domicilio")),
    },
  };
}
