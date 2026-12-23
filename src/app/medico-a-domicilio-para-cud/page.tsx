// Página comercial del cluster CUD. Las otras cuatro responden dudas puntuales
// y llevan acá; ésta apunta a "médico a domicilio para CUD".
import Link from "next/link";
import { Accessibility, BadgeCheck, ClipboardList, FileText, FolderOpen, HeartHandshake, MapPin, ScrollText, Stethoscope } from "lucide-react";
import CudPage, { cudMetadata, JsonLd, type CudPageContent } from "@/components/seo/cud/CudPage";
import { SOURCES } from "@/components/seo/cud/sources";
import { buildServiceJsonLd, SITE_URL } from "@/lib/seo/schema";
import { CUD_REQUEST_HREF } from "@/lib/pedir/cudRequest";

const CARDS = [
  { icon: Stethoscope, title: "Evaluación médica presencial", text: "Un médico te examina en tu domicilio, conversa con vos o con quien te acompaña y registra tu situación actual." },
  { icon: FolderOpen, title: "Revisión de antecedentes y estudios", text: "Lee los estudios, informes y tratamientos que tengas a mano. Lo que falte puede requerir otra consulta." },
  { icon: FileText, title: "Informes médicos cuando corresponda", text: "Si la evaluación lo respalda, puede redactar un informe o certificado con lo que constató." },
  { icon: ScrollText, title: "Resumen de historia clínica", text: "Es posible cuando hay documentación suficiente para reconstruir diagnóstico, evolución y tratamientos." },
  { icon: ClipboardList, title: "Formularios médicos", text: "Los evalúa y completa solo si están dentro de sus competencias. Las planillas de CABA piden un especialista." },
  { icon: HeartHandshake, title: "Atención a adultos mayores", text: "Un familiar puede hacer el pedido, con autorización del paciente, y estar presente durante la visita." },
  { icon: Accessibility, title: "Personas con movilidad reducida", text: "La evaluación se hace en la casa, sin traslados. Podés indicar cómo es el acceso al hacer el pedido." },
  { icon: BadgeCheck, title: "Profesionales habilitados", text: "Atienden médicos con matrícula verificada. Cada uno decide qué documentación puede firmar." },
  { icon: MapPin, title: "Cobertura en CABA", text: "Las visitas son en la Ciudad Autónoma de Buenos Aires, según la disponibilidad de profesionales." },
];

const page: CudPageContent = {
  path: "/medico-a-domicilio-para-cud",
  metaTitle: "Médico a domicilio para CUD en CABA",
  metaDescription: "Pedí un médico a domicilio en CABA para evaluar y preparar la documentación médica de tu CUD, cuando corresponda. Conocé cómo funciona y sus límites.",
  breadcrumb: "Médico a domicilio para CUD",
  badge: "Atención en CABA",
  title: "Médico a domicilio para tramitar o renovar tu CUD",
  intro: "Recibí atención médica en tu domicilio y solicitá una evaluación para la preparación de la documentación médica necesaria para tu Certificado Único de Discapacidad.",
  secondaryCta: { label: "Conocer cómo funciona", href: "#como-funciona" },
  sections: [
    {
      id: "como-funciona",
      heading: "Cómo solicitar una consulta en tres pasos",
      body: <>
        <ol>
          <li><strong>Pedí la visita.</strong> Tocá “Solicitar médico a domicilio” e ingresá a tu cuenta. El motivo “Documentación médica para CUD” ya queda escrito y podés agregar información.</li>
          <li><strong>Prepará tus papeles.</strong> Reuní estudios, informes previos, medicación actual, el CUD anterior si tenés uno y la planilla que te hayan pedido.</li>
          <li><strong>Recibí al médico.</strong> El profesional ve el motivo antes de aceptar. Te evalúa en tu casa y te explica qué puede documentar y qué necesita otro profesional.</li>
        </ol>
        <p><a href={CUD_REQUEST_HREF} data-request-cta>Empezar el pedido</a></p>
      </>,
    },
    {
      heading: "Qué conviene confirmar antes de pedir la visita",
      body: <>
        <p>
          En la Ciudad de Buenos Aires, el <a href={SOURCES.caba.href} rel="noopener">trámite oficial</a> pide, según el caso,
          una planilla o un resumen de historia clínica firmado por el <strong>médico tratante o de cabecera</strong>. Las
          planillas publicadas indican que debe completarlas un <strong>especialista</strong>.
        </p>
        <p>
          Un médico que te ve por primera vez quizás no pueda cumplir ese requisito. Si ya tenés un médico que sigue tu
          caso, consultale primero. Si no, preguntá en tu Sede de Atención Social o en la Junta qué firma aceptan para tu trámite.
        </p>
        <p>Si pagás una consulta y el profesional concluye que no corresponde emitir un documento, la evaluación médica igual se realizó.</p>
      </>,
    },
    {
      heading: "Si trasladarse es difícil",
      body: <>
        <p>
          La consulta de DocYa sucede en tu casa. La evaluación de la Junta es otra instancia: en general es presencial y la
          persona no puede faltar, aunque puede ir acompañada.
        </p>
        <p>
          En CABA, la Junta puede salir al estacionamiento para que no tengas que bajar del auto o la ambulancia. Si el
          traslado es imposible o pone en riesgo la vida, se puede pedir una <a href={SOURCES.caba.href} rel="noopener">evaluación
          por videollamada, de modo excepcional</a>.
        </p>
      </>,
    },
    {
      heading: "Guías para preparar la documentación",
      body: <ul>
        <li><Link href="/renovacion-cud">Renovación del CUD</Link>: qué hacer si está vencido o por vencer.</li>
        <li><Link href="/certificado-medico-para-cud">Certificado médico</Link>: qué debe indicar.</li>
        <li><Link href="/resumen-historia-clinica-para-cud">Resumen de historia clínica</Link>: qué información reunir.</li>
        <li><Link href="/informe-medico-para-cud">Informe médico y planillas</Link>: cuál corresponde a cada caso.</li>
      </ul>,
    },
  ],
  faqs: [
    { question: "¿Qué documentación médica necesito para renovar el CUD?", answer: "Depende de la condición de salud y de la jurisdicción. En CABA suele pedirse la planilla de la condición o un resumen de historia clínica firmado por el médico tratante o de cabecera, más estudios complementarios de los últimos 12 meses cuando correspondan. También el DNI, el formulario de solicitud y el certificado anterior." },
    { question: "¿Puedo solicitar un médico a domicilio para preparar la documentación?", answer: "Sí. En CABA podés pedir una evaluación médica presencial con el motivo “Documentación médica para CUD”. El médico define, después de evaluarte, si corresponde emitir documentación y cuál." },
    { question: "¿Qué sucede si tengo movilidad reducida?", answer: "El médico de DocYa te evalúa en tu casa. Para la Junta, CABA permite que te evalúen en el vehículo y, si el traslado es imposible o riesgoso, prevé una videollamada excepcional. Eso se gestiona con la Junta, no con DocYa." },
    { question: "¿Qué estudios debo tener preparados?", answer: "Los que respaldan el diagnóstico y muestran tu estado actual: por ejemplo imágenes, laboratorio, espirometría o audiometría, según el caso. En CABA se piden de los últimos 12 meses cuando corresponda. Sumá informes, medicación y la planilla de tu condición." },
    { question: "¿Un médico generalista puede completar todos los formularios?", answer: "No. Las planillas publicadas por CABA indican que deben ser completadas por un especialista. El resumen de historia clínica, en cambio, puede firmarlo el médico tratante o de cabecera." },
    { question: "¿Necesito un médico especialista?", answer: "Depende del documento y de tu condición. Si presentás una de las planillas de CABA, sí. Si presentás un resumen de historia clínica, la Ciudad pide la firma del médico tratante o de cabecera. Confirmalo antes de pedir el turno." },
    { question: "¿DocYa puede emitir el CUD?", answer: "No. El CUD lo emite el Estado si la Junta Evaluadora interdisciplinaria determina que corresponde. DocYa ofrece una consulta médica previa e independiente de ese trámite." },
    { question: "¿La consulta garantiza la renovación del certificado?", answer: "No. La consulta tampoco garantiza que se emita un informe o certificado médico. En CABA, la reevaluación no implica una renovación automática: la Junta puede otorgar el CUD, pedir más documentación o denegarlo." },
    { question: "¿En qué zonas está disponible el servicio domiciliario?", answer: "En la Ciudad Autónoma de Buenos Aires, según la disponibilidad de profesionales. El trámite del CUD, en cambio, se hace en la jurisdicción del domicilio que figura en tu DNI." },
  ],
  sources: ["caba", "nacion", "consulta", "leySimple"],
};

export const metadata = cudMetadata(page);

const service = {
  ...buildServiceJsonLd({
    id: `${page.path}#service`,
    name: "Evaluación médica a domicilio para documentación del CUD",
    alternateName: ["Médico a domicilio para CUD", "Documentación médica para CUD"],
    description: "Evaluación médica presencial para la preparación de informes, certificados o documentación relacionada con la solicitud o renovación del Certificado Único de Discapacidad, según corresponda. No incluye la emisión del CUD.",
    url: page.path,
    areaServedName: "Ciudad Autónoma de Buenos Aires",
    areaServedType: "City",
    inLanguage: "es-AR",
  }),
  potentialAction: { "@type": "ReserveAction", target: `${SITE_URL}${CUD_REQUEST_HREF}` },
};

export default function Page() {
  return (
    <CudPage page={page}>
      <section className="mx-auto w-full max-w-[1200px] px-6 py-10 md:py-14">
        <h2 className="mb-3 text-2xl font-bold leading-tight tracking-tight md:text-3xl">Qué puede hacer el médico en tu casa</h2>
        <p className="mb-8 max-w-2xl text-lg leading-relaxed text-text-muted">
          La documentación siempre depende de la evaluación, de tus antecedentes y del criterio profesional.
        </p>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="surface p-6">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] text-[var(--brand)]">
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mb-1.5 text-lg font-semibold">{title}</h3>
              <p className="leading-relaxed text-text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <JsonLd data={service} />
    </CudPage>
  );
}
