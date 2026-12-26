const API = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");

async function quote(turno: "diurna" | "nocturna"): Promise<number | null> {
  try {
    const response = await fetch(`${API}/tarifas/teleconsulta?turno=${turno}`, { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
    const amount = response.ok ? (await response.json()).monto : null;
    return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : null;
  } catch {
    return null;
  }
}

/** "$21.000", o los dos importes si de noche cambia. Sin tarifa confirmada no se muestra ninguno. */
export async function teleconsultaPrice(): Promise<string | null> {
  const [day, night] = await Promise.all([quote("diurna"), quote("nocturna")]);
  if (!day || !night) return null;
  const money = (amount: number) => `$${amount.toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
  return day === night ? money(day) : `${money(day)} de día y ${money(night)} de noche`;
}
