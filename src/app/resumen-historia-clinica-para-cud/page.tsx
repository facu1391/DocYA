import Link from "next/link";
import CudPage, { cudMetadata, type CudPageContent } from "@/components/seo/cud/CudPage";
import { SOURCES } from "@/components/seo/cud/sources";

const page: CudPageContent = {
  path: "/resumen-historia-clinica-para-cud",
  metaTitle: "Resumen de historia clínica para CUD",
  metaDescription: "Qué debe incluir el resumen de historia clínica para el CUD, quién lo firma en CABA y cómo reunir tus antecedentes si te atendiste en varios lugares.",
  breadcrumb: "Resumen de historia clínica",
  badge: "Documentación médica",
  title: "Resumen de historia clínica para el CUD: qué debe incluir",
  intro: "Es una síntesis firmada de tu diagnóstico, tu evolución y cómo afecta tu vida diaria. En CABA puede presentarse en lugar de la planilla.",
  secondaryCta: { label: "Ver qué debe incluir", href: "#contenido" },
  sections: [
    {
      id: "contenido",
      heading: "Qué debe incluir el resumen",
      body: <>
        <p>Cuando se usa en lugar de la planilla, <a href={SOURCES.caba.href} rel="noopener">la Ciudad pide</a> que explique dos cosas:</p>
        <ul>
          <li>Las <strong>secuelas</strong> en las funciones mentales o corporales.</li>
          <li>Las <strong>limitaciones</strong> en las actividades de la vida diaria.</li>
        </ul>
        <p>Algunas condiciones suman datos propios. En epilepsia, por ejemplo, debe describir los tres esquemas terapéuticos que no tuvieron buena respuesta.</p>
        <p>Además, ayuda que cuente en orden cuándo empezó el cuadro, qué tratamientos hiciste, si hubo internaciones y cómo estás hoy.</p>
      </>,
    },
    {
      heading: "Cómo contar las limitaciones de todos los días",
      body: <>
        <p>El médico necesita ejemplos concretos. Antes de la consulta, anotá qué podés hacer solo, qué hacés con ayuda y qué ya no podés hacer. Pensá en:</p>
        <ul>
          <li>Bañarte, vestirte, comer e ir al baño.</li>
          <li>Moverte dentro de casa y salir a la calle.</li>
          <li>Comunicarte, recordar y organizarte.</li>
          <li>Tomar la medicación y hacer trámites.</li>
        </ul>
        <p>Contalo como es en un día habitual, sin exagerar ni minimizar.</p>
      </>,
    },
    {
      heading: "Quién lo firma",
      body: <p>En CABA, el <strong>médico tratante o de cabecera</strong>. Para menores también puede firmarlo su pediatra. Un médico que te ve por primera vez puede resumir lo que constata y los papeles que le mostrás, pero la Junta podría pedir la firma de quien sigue tu caso. Preguntalo antes.</p>,
    },
    {
      heading: "Si tus antecedentes están en varios lugares",
      body: <>
        <p>La historia clínica es tuya: podés pedir una copia en cada institución donde te atendiste. Para armar un resumen confiable, juntá:</p>
        <ul>
          <li>Epicrisis o altas de internaciones y cirugías.</li>
          <li>Informes de especialistas y de rehabilitación.</li>
          <li>Estudios con su informe, no solo las imágenes.</li>
          <li>Recetas o una lista de la medicación actual.</li>
        </ul>
        <p>Ordenalos por fecha. Si faltan datos importantes, el médico puede negarse a completar un período que no puede respaldar.</p>
      </>,
    },
    {
      heading: "Pedir una evaluación en tu casa",
      body: <p>Si reuniste tus antecedentes y necesitás que un médico te evalúe en CABA, podés pedir un <Link href="/medico-a-domicilio-para-cud">médico a domicilio para CUD</Link>. Podrá hacer un resumen solo si la documentación es suficiente. Si te pidieron un formulario, mirá la guía de <Link href="/informe-medico-para-cud">informes y planillas</Link>.</p>,
    },
  ],
  faqs: [
    { question: "¿Presento el resumen o la planilla?", answer: "En CABA, para varias condiciones podés presentar la planilla específica o el resumen de historia clínica. Revisá el listado oficial, porque el contenido pedido cambia según la condición." },
    { question: "¿Es lo mismo que la historia clínica completa?", answer: "No. La historia clínica reúne todos los registros de tu atención. El resumen es un documento breve, redactado y firmado por un médico, con lo relevante para la evaluación." },
    { question: "¿Pueden hacer el resumen si no tengo estudios?", answer: "Es difícil. Sin antecedentes, el médico solo puede documentar lo que encuentra en la consulta. Puede indicarte estudios o sugerirte que pidas copias de tu historia clínica." },
  ],
  sources: ["caba", "nacion", "consulta"],
};

export const metadata = cudMetadata(page);

export default function Page() {
  return <CudPage page={page} />;
}
