"use client";

import Image from "next/image";
import homeStyles from "@/components/landing-public/nueva-landing/home-conversion.module.css";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, ClipboardList, FileCheck, FolderOpen, Video, Wallet } from "lucide-react";
import GoogleRating from "@/components/google-reviews/GoogleRating";
import WhatsAppSupportButton from "@/components/fab/WhatsAppSupportButton";
import TeleconsultaGuideVideo from "@/components/pedir/TeleconsultaGuideVideo";
import { rememberAdsSignup, saveLandingJourney, sendLandingEvent } from "@/lib/marketing/adsLanding";

import { SchoolCampaignPhoto, SchoolCertificateDetails, schoolQuestions } from "../certificados/ads/SchoolCertificates";

const benefits = [
  { icon: FileCheck, title: "Certificados médicos", description: "El profesional puede emitir un certificado digital, incluso con indicación de reposo, si corresponde.", href: "/certificado-medico-online" },
  { icon: ClipboardList, title: "Órdenes de estudios", description: "Si la evaluación lo requiere, el médico puede indicar estudios y emitir la orden." },
  { icon: Video, title: "Consulta médica", description: "Conversá en tiempo real con un médico matriculado para que evalúe tus síntomas." },
];

const steps = [
  {
    title: "Solicitás la consulta",
    description: "Ingresás a DocYa, contás qué necesitás y elegís cómo pagar dentro de la plataforma.",
  },
  {
    title: "Te atiende un médico disponible",
    description: "Entrás a la videollamada cuando el profesional acepta tu solicitud.",
  },
  {
    title: "Accedés a tus documentos",
    description: "Si el médico emite documentos, quedan guardados en DocYa para que puedas verlos y descargarlos.",
  },
];

const questions = [
  { question: "¿Cómo hago la teleconsulta?", answer: "Iniciá la solicitud y seguí los pasos. Cuando un médico acepte, vas a poder abrir la videollamada desde DocYa." },
  { question: "¿Necesito turno? ¿Cuánto tengo que esperar?", answer: "Podés solicitar atención sin reservar turno. DocYa busca un médico en ese momento y la espera depende de la disponibilidad." },
  { question: "¿Puedo pedir un certificado médico?", answer: "Sí. Explicale al profesional para qué lo necesitás. La emisión depende de su evaluación." },
  { question: "¿Puedo recibir una orden de estudios?", answer: "Sí, el profesional puede emitirla si la necesita para evaluar o seguir tu caso." },
  { question: "¿Dónde quedan mis documentos?", answer: "Ingresá en Mis consultas. Ahí podés consultar el historial y abrir o descargar los documentos que te hayan emitido." },
];

export default function TeleconsultaAds({ certificados = false, paid = true, escolar = false }: { certificados?: boolean; paid?: boolean; escolar?: boolean }) {
  const visit = useRef<{ id: string; sent: Promise<boolean> } | null>(null);
  const clickRecorded = useRef(false);
  const heroAction = useRef<HTMLDivElement>(null);
  const [showDock, setShowDock] = useState(false);
  const [price, setPrice] = useState<number | null>(null);

  function getVisit() {
    if (!visit.current && typeof crypto.randomUUID === "function") {
      const id = crypto.randomUUID();
      visit.current = { id, sent: sendLandingEvent("entry", id) };
    }
    return visit.current;
  }

  useEffect(() => {
    if (paid) {
      rememberAdsSignup(escolar ? "escolar" : certificados ? "certificados" : "teleconsulta");
      getVisit();
    }
    const api = process.env.NEXT_PUBLIC_API_BASE;
    if (!api) return;
    const controller = new AbortController();
    fetch(`${api}/tarifas/teleconsulta`, { cache: "no-store", signal: controller.signal, referrerPolicy: "no-referrer" })
      .then(response => response.ok ? response.json() : null)
      .then(data => { const amount = Number(data?.monto); if (Number.isFinite(amount) && amount > 0) setPrice(amount); })
      .catch(() => {});
    return () => controller.abort();
  }, [paid, certificados, escolar]);

  useEffect(() => {
    if (!heroAction.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowDock(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(heroAction.current);
    return () => observer.disconnect();
  }, []);

  function recordClick() {
    if (!paid) return;
    const journey = getVisit();
    if (!journey) return;
    saveLandingJourney(journey.id);
    if (clickRecorded.current) return;
    clickRecorded.current = true;
    void journey.sent.then(async ready => {
      if (!ready || !await sendLandingEvent("click", journey.id)) clickRecorded.current = false;
    });
  }

  const formattedPrice = price === null ? null : new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    currencyDisplay: "code",
    minimumFractionDigits: 0,
  }).format(price);
  const homeHref = `/pedir?intencion=domicilio&pediatria=1${paid ? "&origen=ads" : ""}`;
  const schoolVideoHref = `/pedir?intencion=teleconsulta&pediatria=1${paid ? "&origen=ads" : ""}`;
  const requestHref = escolar ? homeHref : `/pedir?intencion=${certificados ? "certificado" : "teleconsulta"}${paid ? "&origen=ads" : ""}`;
  const requestLabel = escolar ? "Solicitar médico a domicilio en CABA" : certificados ? "Iniciar consulta por certificado" : "Solicitar teleconsulta";
  const requestButton = (
    <div className={escolar ? "flex flex-wrap gap-3" : undefined}>
      <Link href={requestHref} onClick={recordClick} className={certificados ? homeStyles.homeButton + " w-full sm:w-auto" : "btn-primary inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl px-6 font-semibold sm:w-auto"}>
      {requestLabel} <ArrowRight size={18} aria-hidden="true" />
      </Link>
      {escolar && (
        <Link href={schoolVideoHref} onClick={recordClick} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-current/30 px-5 text-center font-semibold sm:w-auto">
          Solicitar teleconsulta pediátrica
        </Link>
      )}
    </div>
  );

  return <div className="mx-auto grid w-full max-w-[1200px] items-center gap-8 px-5 pb-32 pt-8 sm:px-6 md:grid-cols-2 md:gap-12 md:py-16">
    <div className="order-1 md:col-start-1 md:row-start-1">
      <p className="badge-trusted mb-6 w-fit"><Video size={17} aria-hidden="true" /> {escolar ? "Vuelta a clases 2027" : "Teleconsulta DocYa"}</p>
      <h1 className={certificados ? "mb-5 text-[clamp(2.35rem,4.15vw,3.625rem)] font-semibold leading-[1.1] tracking-[-0.045em]" : "mb-4 text-4xl font-bold leading-tight tracking-tight md:text-5xl"}>
        {escolar ? <>Certificados médicos <span className="text-[#36d6c2]">escolares</span></> : certificados ? <>¿Necesitás un certificado médico?<br /><span className="text-[#36d6c2]">Consultá online sin turno.</span></> : <>Hablá con un médico online, <span className="highlight-text">sin turno.</span></>}
      </h1>
      <p className="mb-3 text-lg font-semibold leading-relaxed">
        {escolar ? "Elegí una teleconsulta pediátrica o una visita a domicilio en CABA. Para apto físico escolar, solicitá una evaluación presencial. La emisión depende del criterio médico." : certificados ? "Hablá por videollamada con un médico matriculado. Si corresponde, puede emitir un certificado digital con QR." : "Solicitá una videollamada desde tu celular. DocYa busca un médico matriculado disponible en ese momento."}
      </p>
      {!escolar && <p className="mb-4 min-h-7 text-lg font-semibold" aria-live="polite">{formattedPrice ? `${formattedPrice} por teleconsulta` : "Consultá la tarifa vigente al solicitar"}</p>}
      <div ref={heroAction}>{requestButton}</div>
      <div className="mt-4"><GoogleRating /></div>
      <p className="mt-3 text-sm text-text-muted">Ingresá o creá tu cuenta para continuar. Vas a poder revisar el importe antes de pagar.</p>
      {!escolar && <><p className="mt-3 text-sm text-text-muted">
        ¿Tenés dudas antes de pagar?{" "}
        <a className="font-semibold underline underline-offset-4" href="https://wa.me/5491168700607?text=Hola%2C%20tengo%20una%20duda%20sobre%20la%20teleconsulta%20que%20vi%20en%20Google." target="_blank" rel="noopener noreferrer">Hablá con nuestro equipo por WhatsApp</a>.
      </p>
      <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        {([[Video, "En tiempo real"], [BadgeCheck, "Médicos matriculados"], [Wallet, "Sin obra social"]] as const).map(([BadgeIcon, label]) => {
          return <li key={label} className="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-2.5 py-1.5">
            <BadgeIcon size={15} aria-hidden="true" />{label}
          </li>;
        })}
      </ul>
      <p className="mt-4 text-sm text-text-muted">Si es una emergencia, llamá al 107 o al 911, o acudí a una guardia.</p></>}
    </div>
    {escolar && <SchoolCampaignPhoto priority className="order-1 md:col-start-2 md:row-start-1" />}
    {certificados ? (
      <figure className={`${escolar ? "order-4 md:col-span-2" : paid ? "order-1 md:col-start-2 md:row-start-1" : "order-4 md:col-start-2 md:row-start-1"} mx-auto grid w-full max-w-[480px] grid-cols-2 items-center gap-3`}>
        {paid && (
          <article id="modelo-certificado" aria-labelledby="modelo-certificado-titulo" className="col-span-2 scroll-mt-24 rounded-xl bg-white p-4 text-slate-950 shadow-lg ring-1 ring-teal-700/20 sm:p-6">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-teal-500 pb-3">
              <Image src="/logo_puclic-light.png" alt="DocYa" width={100} height={36} className="h-auto w-[100px] object-contain" />
              <div className="rounded-lg bg-teal-50 px-3 py-2 text-right text-xs text-teal-950">
                <p>11/12/2026</p><p className="font-semibold">ID DEMO-000</p>
              </div>
            </header>
            <h2 id="modelo-certificado-titulo" className="mt-3 text-lg font-bold">Certificado médico · Reposo laboral</h2>
            <p className="mt-1 text-xs font-bold tracking-wide text-rose-800">MODELO · SIN VALIDEZ</p>
            <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-xs">
              <div className="rounded-lg bg-teal-50 p-2"><dt className="text-slate-600">Paciente ficticio</dt><dd className="font-bold">Alex Ejemplo</dd></div>
              <div className="rounded-lg bg-teal-50 p-2"><dt className="text-slate-600">Documento</dt><dd className="font-bold">DEMO</dd></div>
            </dl>
            <div className="mt-3 grid gap-3 rounded-xl border border-teal-700/20 p-3 text-xs leading-relaxed sm:grid-cols-[minmax(0,1fr)_7rem]">
              <div><h3 className="mb-1 text-sm font-bold">Constancia profesional</h3><p>Este ejemplo ilustra cómo se presentan los datos de una evaluación médica y las indicaciones del profesional.</p><p className="mt-2"><strong>Diagnóstico y tratamiento:</strong> campos ilustrativos.</p></div>
              <div className="rounded-lg bg-sky-50 p-2"><p className="text-slate-600">Reposo indicado</p><p className="font-bold">2 días (ejemplo)</p><p>11 al 12/12/2026</p></div>
            </div>
            <div className="mt-4 flex justify-end border-t border-dashed border-slate-300 pt-2">
              <div className="text-center">
                <span aria-hidden="true" className="block -rotate-6 text-2xl italic leading-tight [font-family:'Brush_Script_MT','Segoe_Script',cursive]">A. Ejemplo</span>
                <p className="mt-1 border-t border-slate-400 text-xs font-semibold">Profesional ficticio</p>
                <p className="text-[11px] text-teal-800">Firma y sello de muestra</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <QRCodeSVG value="https://www.docya.com.ar/certificados/ads#modelo-certificado" size={64} marginSize={2} title="QR de muestra que abre este mismo modelo" className="shrink-0" />
              <div className="text-xs"><p className="font-bold">QR de demostración</p><p className="text-slate-600">Abre este mismo modelo.</p></div>
            </div>
          </article>
        )}
        <Image src="/how/teleconsulta.webp" alt="Videollamada médica en DocYa" width={580} height={580} sizes="(min-width: 768px) 240px, 45vw" className="h-auto w-full object-contain" />
        <Image src="/how/documentos-medicos.webp" alt="Pantalla de documentos médicos en DocYa" width={520} height={1024} sizes="(min-width: 768px) 240px, 45vw" className="h-auto max-h-[420px] w-full object-contain" />
        <figcaption className="col-span-2 text-center text-xs text-text-muted">La app real. De la videollamada a tus documentos.</figcaption>
      </figure>
    ) : (
      <figure className="order-2 mx-auto grid w-full max-w-[248px] gap-3 md:col-start-2 md:row-start-1">
        <TeleconsultaGuideVideo className="aspect-[9/16] w-full rounded-2xl border border-current/15 bg-black object-contain" />
        <figcaption className="text-center text-sm font-medium">Cómo funciona una teleconsulta</figcaption>
      </figure>
    )}
    {certificados && !paid && (
      <section className="order-2 rounded-2xl border border-current/15 bg-current/5 p-5 md:col-span-2" aria-labelledby="tipos-certificado">
        <h2 id="tipos-certificado" className="mb-4 text-2xl font-semibold">Elegí la guía según el motivo de la consulta</h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          <li><Link className="font-semibold underline underline-offset-4" href="/certificado-medico-laboral">Certificado laboral</Link><p className="mt-1 text-sm text-text-muted">Para una evaluación por inasistencia al trabajo o reposo.</p></li>
          <li><Link className="font-semibold underline underline-offset-4" href="/certificado-medico-escolar">Certificado escolar</Link><p className="mt-1 text-sm text-text-muted">Para consultar por un documento para la escuela.</p></li>
          <li><Link className="font-semibold underline underline-offset-4" href="/certificado-medico-online">Certificado digital online</Link><p className="mt-1 text-sm text-text-muted">Qué se evalúa y cómo acceder al documento si se emite.</p></li>
        </ul>
      </section>
    )}
    {certificados && paid && (
      <SchoolCertificateDetails escolar={escolar} homeHref={homeHref} onRequest={recordClick} />
    )}
    <section className="order-2 rounded-2xl border border-current/15 bg-current/5 p-5 md:col-span-2" aria-labelledby="cert-confianza">
      <h2 id="cert-confianza" className="mb-4 text-2xl font-semibold">Atención con médicos verificados</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><h3 className="font-semibold">Médicos con matrícula verificada en SISA</h3><p className="mt-1 text-sm text-text-muted">DocYa verifica la matrícula de los médicos que te atienden.</p></div>
        <div><h3 className="font-semibold">Registro de DocYa</h3><p className="mt-1 text-sm text-text-muted">DocYa informa su inscripción ante el Ministerio de Salud de la Nación con el ID 0259.</p><Link className="mt-2 inline-block text-sm underline underline-offset-4" href="/como-funciona">Conocé cómo funciona DocYa</Link></div>
      </div>
      <details className="mt-5 border-t border-current/15 pt-4 text-sm">
        <summary className="cursor-pointer font-semibold">¿Qué exige la normativa para el reposo laboral?</summary>
        <p className="mt-2 text-text-muted">El artículo 210 de la Ley de Contrato de Trabajo, modificado por la Ley 27.802 y reglamentado por el Decreto 407/2026, prevé la emisión electrónica por plataformas registradas en ReNaPDiS y la firma de profesionales habilitados en REFEPS para los certificados que indican reposo laboral.</p>
        <a className="mt-2 inline-block underline underline-offset-4" href="https://www.argentina.gob.ar/normativa/nacional/decreto-407-2026-426270/texto" target="_blank" rel="noopener noreferrer">Consultar la normativa oficial</a>
      </details>
    </section>
    <section className="order-2 md:order-3 md:col-span-2" aria-labelledby="ads-beneficios">
      <h2 id="ads-beneficios" className="mb-4 text-2xl font-semibold">Qué podés resolver en una teleconsulta</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map(({ icon: Icon, title, description, href }) => (
          <li key={title} className="rounded-xl border border-current/10 p-4">
            <Icon size={22} className="mb-3 text-[var(--brand)]" aria-hidden="true" />
            <h3 className="mb-1 font-semibold">{title}</h3>
            <p className="text-sm leading-relaxed text-text-muted">{description}</p>
            {href && <Link href={href} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Cómo funciona el certificado</Link>}
          </li>
        ))}
      </ul>
      <div className="mt-5">{!escolar && requestButton}</div>
    </section>
    <section className="order-3 md:order-4 md:col-span-2" aria-labelledby="ads-como-funciona">
      <h2 id="ads-como-funciona" className="mb-4 text-2xl font-semibold">Cómo funciona</h2>
      <ol className="grid gap-3 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3 rounded-xl border border-current/10 p-4">
            <span aria-hidden="true" className="highlight-text font-semibold">{index + 1}.</span>
            <div>
              <h3 className="mb-1 font-semibold">{step.title}</h3>
              <p className="text-sm leading-relaxed text-text-muted">{escolar && index === 1 ? "Según la modalidad elegida y la disponibilidad, te atiende un profesional por videollamada o en el domicilio indicado." : step.description}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-5">{requestButton}</div>
    </section>
    <section className="order-5 rounded-2xl border border-current/10 bg-current/5 p-5 sm:p-8 md:col-span-2" aria-labelledby="ads-documentos">
      <FolderOpen size={28} className="highlight-text mb-3" aria-hidden="true" />
      <h2 id="ads-documentos" className="mb-2 text-2xl font-semibold">Tus documentos médicos, siempre a mano</h2>
      <p className="max-w-2xl leading-relaxed text-text-muted">En Mis consultas queda disponible el historial con la información clínica registrada. Desde tu cuenta podés consultar y descargar los certificados y las órdenes que el profesional haya emitido.</p>
    </section>
    <section className="order-6 md:col-span-2" aria-labelledby="ads-preguntas">
      <h2 id="ads-preguntas" className="mb-4 text-2xl font-semibold">Preguntas frecuentes</h2>
      <div className="divide-y divide-current/10 rounded-xl border border-current/10 px-4 sm:px-6">
        {[
          ...(escolar ? schoolQuestions : []),
          { question: "¿Cuánto cuesta la teleconsulta?", answer: formattedPrice ? `La tarifa vigente es de ${formattedPrice}. Podés revisar el importe antes de pagar.` : "Vas a ver la tarifa vigente en el flujo de solicitud antes de pagar." },
          ...(certificados ? [
            { question: "¿El certificado está garantizado?", answer: "La teleconsulta es una evaluación médica. El profesional decide si corresponde emitir un certificado y qué debe indicar." },
            { question: "¿Lo puedo presentar en el trabajo o en una institución?", answer: "Consultá qué requisitos pide quien lo recibe. Durante la videollamada contale al médico para qué necesitás el documento." },
          ] : []),
          ...questions,
          ...(certificados && paid && !escolar ? schoolQuestions : []),
          { question: "¿Necesito obra social o prepaga?", answer: "No. Podés solicitar una teleconsulta particular sin obra social ni prepaga." },
          { question: "¿Puedo consultar desde cualquier provincia?", answer: "Sí, podés solicitar atención por videollamada desde cualquier lugar de Argentina, según disponibilidad." },
          { question: "¿Qué pasa si no hay un médico disponible?", answer: "DocYa te muestra el estado de la búsqueda. Si nadie acepta, podés volver a intentar o contactar a soporte si tenés dudas sobre tu solicitud." },
        ].map(({ question, answer }) => (
          <details key={question} className="py-3">
            <summary className="cursor-pointer py-1 font-semibold">{question}</summary>
            <p className="mt-2 pb-1 text-sm leading-relaxed text-text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
    <section className="order-7 rounded-2xl border border-current/10 p-5 sm:p-8 md:col-span-2" aria-labelledby="ads-solicitar">
      <h2 id="ads-solicitar" className="mb-2 text-2xl font-semibold">Solicitá atención cuando la necesites</h2>
      <p className="mb-5 text-text-muted">{escolar ? "Elegí videollamada para orientación o una visita en CABA si el certificado requiere evaluación presencial." : "DocYa busca un médico disponible en el momento. La atención es por videollamada."}</p>
      {requestButton}
    </section>
    {showDock && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-current/15 bg-background px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
      <Link href={requestHref} onClick={recordClick} className="btn-primary flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-3 font-semibold">
        {requestLabel} <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </div>}
    <div className={showDock ? "max-md:[&>a]:bottom-[calc(4.5rem+env(safe-area-inset-bottom))]!" : undefined}>
      <WhatsAppSupportButton adsLanding={paid} />
    </div>
  </div>;
}
