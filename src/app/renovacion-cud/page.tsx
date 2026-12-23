import Link from "next/link";
import CudPage, { cudMetadata, type CudPageContent } from "@/components/seo/cud/CudPage";
import { SOURCES } from "@/components/seo/cud/sources";

const page: CudPageContent = {
  path: "/renovacion-cud",
  metaTitle: "Renovación del CUD: requisitos y pasos",
  metaDescription: "Cuándo hay que renovar el CUD, quiénes pueden tener uno sin vencimiento, qué hacer si está vencido y qué documentación reunir en Buenos Aires.",
  breadcrumb: "Renovación del CUD",
  badge: "Guía del trámite",
  title: "Renovación del CUD: cuándo corresponde y cómo prepararte",
  intro: "No todos los certificados de discapacidad se renuevan cada cierto tiempo. Primero mirá la fecha del tuyo; después reuní los papeles y pedí el turno.",
  secondaryCta: { label: "Ver los pasos", href: "#pasos" },
  sections: [
    {
      heading: "¿Todos los CUD se renuevan?",
      body: <>
        <p>No. La Ley 27.711 permite emitirlos con o sin fecha de vencimiento. La <a href={SOURCES.sinVencimiento.href} rel="noopener">Resolución 1654/2024</a> fija tres situaciones en las que corresponde uno sin vencimiento:</p>
        <ul>
          <li>Ya tuviste dos certificados y tu perfil de funcionamiento se mantiene constante.</li>
          <li>Tenés más de 60 años y tus condiciones se mantienen constantes desde hace al menos 5.</li>
          <li>Necesitás equipamiento o dispositivos permanentes para preservar funciones vitales.</li>
        </ul>
        <p>La Junta lo determina al evaluarte. Aunque no venza, podés pedir una actualización si cambia tu perfil de funcionamiento.</p>
      </>,
    },
    {
      heading: "CUD vencido o con fecha de 2025 o 2026",
      body: <>
        <p>Una <a href={SOURCES.prorroga.href} rel="noopener">prórroga nacional</a> extendió por un año los certificados con fecha de 2025: siguen vigentes hasta el mismo día de 2026. Los que tenían fecha de 2022, 2023 o 2024 debían renovarse durante 2025.</p>
        <p>No des por hecho que hay otra prórroga. Si tu CUD está vencido o la fecha se acerca, consultá con la Junta de tu jurisdicción y empezá a reunir la documentación.</p>
      </>,
    },
    {
      id: "pasos",
      heading: "Cómo renovar el CUD en la Ciudad de Buenos Aires",
      body: <>
        <ol>
          <li><strong>Buscá los requisitos de tu condición</strong> en la <a href={SOURCES.caba.href} rel="noopener">página oficial de la Ciudad</a>. Si tenés más de una, revisá cada una.</li>
          <li><strong>Reuní la documentación</strong> médica y personal.</li>
          <li><strong>Pedí el turno</strong> por la plataforma TAD, con cuenta miBA nivel 1, o en una Sede de Atención Social. A la sede puede ir otra persona en tu nombre.</li>
          <li><strong>Presentate ante la Junta</strong> con los originales. Podés ir acompañado, pero no podés faltar.</li>
        </ol>
        <p>Los pasos son los mismos que para pedirlo por primera vez, y el trámite es gratuito. Si tu DNI tiene domicilio en otra jurisdicción, usá la <a href={SOURCES.consulta.href} rel="noopener">consulta nacional de requisitos</a>.</p>
      </>,
    },
    {
      heading: "Qué llevar para la renovación",
      body: <>
        <ul>
          <li>DNI vigente, original y copia, con domicilio en CABA.</li>
          <li>Formulario de solicitud del CUD.</li>
          <li>Certificado anterior original, o la denuncia si lo perdiste.</li>
          <li><Link href="/informe-medico-para-cud">Planilla de tu condición</Link> o <Link href="/resumen-historia-clinica-para-cud">resumen de historia clínica</Link>.</li>
          <li>Estudios complementarios de los últimos 12 meses, cuando correspondan.</li>
        </ul>
        <p>Para menores de edad se suman los documentos de quien ejerce el cuidado y conviene llevar un informe escolar.</p>
      </>,
    },
    {
      heading: "Qué puede resolver la Junta",
      body: <ul>
        <li><strong>Otorgarlo.</strong> Vas a poder verlo también en Mi Argentina.</li>
        <li><strong>Dejarlo pendiente.</strong> Te indican qué falta y después pedís un nuevo turno.</li>
        <li><strong>Denegarlo.</strong> Te entregan los motivos por escrito. En CABA podés pedir otra Junta dentro de los 10 días hábiles.</li>
      </ul>,
    },
    {
      heading: "Dónde puede ayudarte DocYa",
      body: <p>Si te falta una evaluación médica reciente y estás en CABA, podés pedir un <Link href="/medico-a-domicilio-para-cud">médico a domicilio para CUD</Link>. No gestionamos turnos con la Junta ni presentamos el trámite por vos.</p>,
    },
  ],
  faqs: [
    { question: "¿Con cuánta anticipación conviene empezar?", answer: "La página de CABA invita a consultar los requisitos si el certificado vence en los próximos 60 días, aunque en el detalle por condición menciona 30 días para presentar el original. Reuní los papeles antes y confirmá el plazo al pedir el turno." },
    { question: "¿La renovación es automática?", answer: "No. En CABA la reevaluación no implica una renovación automática ni asegurada. La Junta vuelve a evaluar el caso con la documentación presentada." },
    { question: "¿Tengo que renovar el CUD si me mudé de provincia?", answer: "El CUD vale en todo el país, así que la mudanza por sí sola no obliga a sacar uno nuevo. Si tenés que renovarlo, consultá con la Junta que corresponde al domicilio de tu DNI." },
  ],
  sources: ["caba", "nacion", "sinVencimiento", "prorroga", "leySimple"],
};

export const metadata = cudMetadata(page);

export default function Page() {
  return <CudPage page={page} />;
}
