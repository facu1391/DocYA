import Link from "next/link";
import CudPage, { cudMetadata, type CudPageContent } from "@/components/seo/cud/CudPage";
import { SOURCES } from "@/components/seo/cud/sources";

// Listado publicado por la Ciudad. El enlace va a la página del trámite y no a
// cada PDF, porque las planillas se reemplazan y sus direcciones cambian.
const FORMS = [
  ["Discapacidad intelectual y trastornos mentales, incluidas las demencias", "Planilla P1"],
  ["Epilepsia", "Planilla P3"],
  ["Cardiológica", "Planilla P4"],
  ["Renal", "Planilla P5"],
  ["Visual", "Planilla P6"],
  ["Columna vertebral", "Planilla P7"],
  ["Artritis reumatoidea", "Planilla P8"],
  ["Miastenia gravis", "Planilla P9"],
  ["Esclerosis múltiple", "Planilla P10"],
  ["Auditiva", "Planilla P11"],
  ["Respiratoria, digestiva o hepática", "Sin planilla propia: resumen de historia clínica"],
  ["Otras condiciones", "Planilla general de resumen de historia clínica"],
];

const page: CudPageContent = {
  path: "/informe-medico-para-cud",
  metaTitle: "Informe médico y planillas para el CUD",
  metaDescription: "Qué planilla médica para el CUD corresponde a cada condición en CABA, quién debe completarla y cuándo hace falta un informe de un especialista.",
  breadcrumb: "Informe médico y planillas",
  badge: "Documentación médica",
  title: "Informe médico y planillas para el CUD: cuál necesitás",
  intro: "La planilla es un formulario oficial con preguntas sobre una condición. El informe es un texto del profesional que te atiende. Pueden pedirte uno, otro o ambos.",
  secondaryCta: { label: "Ver planillas de CABA", href: "#planillas" },
  sections: [
    {
      id: "planillas",
      heading: "Qué planilla corresponde a cada condición en CABA",
      body: <>
        <table>
          <caption>Las planillas se descargan de la <a href={SOURCES.caba.href} rel="noopener">página oficial del trámite</a>.</caption>
          <thead><tr><th scope="col">Condición</th><th scope="col">Documento</th></tr></thead>
          <tbody>
            {FORMS.map(([condition, form]) => <tr key={condition}><td>{condition}</td><td>{form}</td></tr>)}
          </tbody>
        </table>
        <p>Donde figura una planilla, la Ciudad también acepta un <Link href="/resumen-historia-clinica-para-cud">resumen de historia clínica</Link>. Si tenés más de una condición, revisá los requisitos de cada una.</p>
      </>,
    },
    {
      heading: "Quién completa la planilla",
      body: <>
        <p>Los formularios publicados por la Ciudad dicen que debe completarlos un <strong>especialista</strong>, con letra clara y sin dejar partes vacías. Tienen carácter de <strong>declaración jurada</strong> y la Junta puede pedirle más información a quien firma.</p>
        <p>Por ejemplo, un oftalmólogo para la planilla visual o un neurólogo para la de epilepsia. Un médico generalista no puede reemplazar esa evaluación ni los estudios que requiere.</p>
      </>,
    },
    {
      heading: "Qué hace útil a un informe médico",
      body: <>
        <ul>
          <li>Describe el diagnóstico, desde cuándo está y cómo evolucionó.</li>
          <li>Menciona los estudios que lo respaldan, con su fecha.</li>
          <li>Detalla tratamientos, rehabilitación y resultados.</li>
          <li>Explica secuelas y qué apoyos necesita la persona cada día.</li>
        </ul>
        <p>También suman los informes de otros profesionales que te atienden, como kinesiología, psicología, fonoaudiología o terapia ocupacional.</p>
      </>,
    },
    {
      heading: "Estudios que suelen acompañarlo",
      body: <>
        <p>En CABA se piden de los últimos 12 meses, cuando correspondan. Algunos ejemplos oficiales:</p>
        <ul>
          <li><strong>Motora:</strong> electromiograma, radiografía, tomografía o resonancia.</li>
          <li><strong>Cardiológica:</strong> electrocardiograma, ecocardiograma o ergometría.</li>
          <li><strong>Respiratoria:</strong> espirometría, test de la marcha o polisomnografía.</li>
          <li><strong>Visual:</strong> agudeza visual con y sin corrección y campo visual.</li>
          <li><strong>Auditiva:</strong> audiometría, logoaudiometría o potenciales evocados.</li>
        </ul>
        <p>No pidas todos por las dudas: el médico y los requisitos de tu condición definen cuáles hacen falta.</p>
      </>,
    },
    {
      heading: "Qué puede aportar una visita a domicilio",
      body: <p>Un médico de DocYa puede evaluarte en tu casa, en CABA, revisar lo que tenés y redactar un informe si corresponde. Si la planilla exige un especialista, te lo va a decir. Leé <Link href="/medico-a-domicilio-para-cud">cómo funciona el médico a domicilio para CUD</Link> antes de pedirlo.</p>,
    },
  ],
  faqs: [
    { question: "¿Qué hago si no sé qué planilla me corresponde?", answer: "La Ciudad permite usar los requisitos de “Otras condiciones” o acercarse a una Sede de Atención Social, donde te orientan e imprimen las planillas si las necesitás." },
    { question: "¿Las planillas de CABA sirven en otra provincia?", answer: "No necesariamente. Cada jurisdicción define su documentación. Hacé la consulta nacional de requisitos con tu localidad y diagnóstico antes de completar un formulario." },
    { question: "¿Puedo completar yo la parte médica?", answer: "No. La parte médica la completa y firma el profesional, y tiene carácter de declaración jurada. Vos completás el formulario de solicitud con tus datos personales." },
  ],
  sources: ["caba", "consulta", "nacion"],
};

export const metadata = cudMetadata(page);

export default function Page() {
  return <CudPage page={page} />;
}
