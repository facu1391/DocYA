import type { Metadata } from "next";
import Link from "next/link";
import TeleconsultaGuideVideo from "@/components/pedir/TeleconsultaGuideVideo";

export const metadata: Metadata = {
  title: "Cómo entrar a una teleconsulta | Guía en video",
  description: "Mirá cómo solicitar una teleconsulta en DocYa, abrir la videollamada y preparar tu cámara y micrófono.",
  alternates: { canonical: "/teleconsulta/video" },
  robots: { index: false, follow: true },
};

export default function TeleconsultaVideoPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 text-foreground sm:px-8">
      <h1 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Cómo entrar a una teleconsulta en DocYa</h1>
      <TeleconsultaGuideVideo className="mx-auto mt-6 aspect-[9/16] w-full max-w-[250px] rounded-2xl bg-black object-contain" />
      <section className="mt-8 rounded-xl border border-current/15 p-5" aria-labelledby="pasos-videollamada">
        <h2 id="pasos-videollamada" className="text-xl font-semibold">Pasos para la videollamada</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-text-muted">
          <li>Entrá a DocYa, elegí Teleconsulta y revisá el importe antes de pagar.</li>
          <li>Cuando el médico acepte, abrí Mis consultas e ingresá a la videollamada.</li>
          <li>Usá una conexión estable y permití que el navegador acceda a la cámara y al micrófono.</li>
        </ol>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <Link className="underline underline-offset-4" href="/pedir?intencion=teleconsulta">Solicitar teleconsulta</Link>
          <Link className="underline underline-offset-4" href="/precios">Consultar tarifas</Link>
        </div>
      </section>
    </div>
  );
}
