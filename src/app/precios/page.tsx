import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/seo/Breadcrumbs";

export const metadata: Metadata = {
  title: "¿Cuánto cuesta una teleconsulta médica particular?",
  description: "Consultá las tarifas de teleconsulta diurna y nocturna de DocYa. Pagá por consulta, sin obra social ni suscripción, y revisá el total antes de confirmar.",
  alternates: { canonical: "/precios" },
};

const slots = [
  { id: "diurna", name: "Diurna", hours: "07:00 a 00:00" },
  { id: "nocturna", name: "Nocturna", hours: "00:00 a 07:00" },
] as const;
const api = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL ||
  "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

async function getQuote(slot: string) {
  try {
    const response = await fetch(`${api}/tarifas/teleconsulta?turno=${slot}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { monto } = await response.json();
    return typeof monto === "number" && Number.isFinite(monto) && monto > 0 ? pesos.format(monto) : null;
  } catch {
    return null;
  }
}

export default async function PricesPage() {
  const quotes = await Promise.all(slots.map(slot => getQuote(slot.id)));
  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-8 text-foreground md:px-8">
      <Breadcrumbs jsonLdId="ld-precios-breadcrumb" items={[{ label: "Inicio", href: "/" }, { label: "Precios", href: "/precios" }]} />
      <h1 className="mt-8 text-4xl font-bold tracking-tight md:text-5xl">¿Cuánto cuesta una teleconsulta particular?</h1>
      <p className="mt-4 max-w-2xl text-lg text-text-muted">Pagás por cada consulta con un médico por videollamada. Podés solicitarla sin obra social, prepaga ni suscripción.</p>
      <section aria-labelledby="teleconsulta-tarifas" className="mt-8 rounded-2xl border border-current/15 bg-current/5 p-5 sm:p-7">
        <h2 id="teleconsulta-tarifas" className="text-2xl font-semibold">Tarifas de teleconsulta</h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-2">
          {slots.map((slot, index) => (
            <div key={slot.id} className="rounded-xl border border-current/15 p-4">
              <dt className="font-semibold">{slot.name} <span className="text-sm font-normal text-text-muted">· {slot.hours}</span></dt>
              <dd className="mt-2 text-xl font-semibold">{quotes[index] ?? "Consultá al solicitar"}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5"><strong>Todo incluido:</strong> si el médico indica receta, certificado u órdenes para estudios, no se pagan aparte. Los medicamentos y los estudios se pagan en la farmacia o el laboratorio.</p>
        <p className="mt-4 text-sm text-text-muted">Horarios de Argentina. La tarifa en pesos argentinos incluye el cargo de gestión aplicable. Podés revisar el total y cualquier adicional antes de confirmar.</p>
        <Link href="/pedir?intencion=teleconsulta" className="btn-primary mt-5 inline-flex min-h-12 items-center rounded-xl px-5 font-semibold">Solicitar teleconsulta</Link>
      </section>
      <section className="mt-8 space-y-3" aria-labelledby="como-pagar">
        <h2 id="como-pagar" className="text-2xl font-semibold">¿Cómo puedo pagar?</h2>
        <p className="text-text-muted">Al solicitar vas a ver los medios habilitados, como tarjeta, Mercado Pago o transferencia bancaria. El total se confirma en DocYa antes de pagar.</p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link className="underline underline-offset-4" href="/teleconsulta">Cómo funciona la teleconsulta</Link>
          <Link className="underline underline-offset-4" href="/medico-a-domicilio-precio">Precio de médico a domicilio</Link>
        </p>
      </section>
    </div>
  );
}
