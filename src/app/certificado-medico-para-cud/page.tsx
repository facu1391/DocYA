import Link from "next/link";
import CudPage, { cudMetadata, type CudPageContent } from "@/components/seo/cud/CudPage";
import { SOURCES } from "@/components/seo/cud/sources";

const page: CudPageContent = {
  path: "/certificado-medico-para-cud",
  metaTitle: "Certificado médico para el CUD",
  metaDescription: "Qué es el certificado médico para el CUD, en qué se diferencia del CUD, qué debe indicar, qué antigüedad se acepta y quién puede firmarlo.",
  breadcrumb: "Certificado médico para el CUD",
  badge: "Documentación médica",
  title: "Certificado médico para el CUD: qué debe indicar y quién lo firma",
  intro: "Es el documento en el que un médico deja constancia de tu diagnóstico para presentarlo en el trámite. No reemplaza al certificado de discapacidad.",
  secondaryCta: { label: "Ver qué debe indicar", href: "#contenido" },
  sections: [
    {
      heading: "Certificado médico y CUD no son lo mismo",
      body: <>
        <p>El <strong>certificado médico</strong> lo firma un profesional después de atenderte. El <strong>CUD</strong> es un documento público que prueba la discapacidad en todo el país y lo otorga el Estado, a través de una Junta Evaluadora interdisciplinaria.</p>
        <p>Por eso ningún médico particular, tampoco los de DocYa, puede darte el CUD. Su certificado es una de las pruebas que la Junta considera.</p>
      </>,
    },
    {
      id: "contenido",
      heading: "Qué debe indicar",
      body: <>
        <p>La guía nacional <a href={SOURCES.leySimple.href} rel="noopener">Ley simple</a> pide que tenga el diagnóstico completo. Para que sea útil, conviene que se lea con claridad:</p>
        <ul>
          <li>Tus datos personales, iguales a los del DNI.</li>
          <li>El diagnóstico completo, sin abreviaturas confusas.</li>
          <li>El estado actual y el tratamiento que seguís.</li>
          <li>La fecha, la firma, el sello y la matrícula del profesional.</li>
        </ul>
        <p>El CUD no se otorga por el nombre de una enfermedad. La Junta mira las secuelas y las limitaciones en la vida diaria, así que un certificado que solo menciona el diagnóstico puede quedar corto.</p>
      </>,
    },
    {
      heading: "Antigüedad del certificado",
      body: <>
        <p>La guía nacional indica que no tenga más de <strong>6 meses</strong>. CABA no publica ese plazo para la planilla o el resumen, pero pide que los estudios complementarios sean de los últimos <strong>12 meses</strong> cuando correspondan.</p>
        <p>Como los criterios varían, confirmá el plazo con la <a href={SOURCES.consulta.href} rel="noopener">consulta nacional de requisitos</a> o con tu Junta.</p>
      </>,
    },
    {
      heading: "¿Alcanza con un certificado en CABA?",
      body: <>
        <p>Puede que no. La <a href={SOURCES.caba.href} rel="noopener">Ciudad de Buenos Aires</a> pide una planilla según la condición o, en su lugar, un resumen de historia clínica. Antes de sacar un certificado suelto, revisá cuál te corresponde:</p>
        <ul>
          <li><Link href="/informe-medico-para-cud">Planillas e informes por condición</Link></li>
          <li><Link href="/resumen-historia-clinica-para-cud">Resumen de historia clínica</Link></li>
        </ul>
      </>,
    },
    {
      heading: "Cómo pedir la evaluación",
      body: <>
        <p>Lo más indicado es el médico que conoce tu caso. Si necesitás una evaluación presencial y estás en CABA, podés pedir un <Link href="/medico-a-domicilio-para-cud">médico a domicilio para documentación del CUD</Link>. El certificado se emite solo si la evaluación lo respalda.</p>
        <p>Si buscás un certificado para faltar al trabajo o a la escuela, es otro documento: mirá <Link href="/certificado-medico-online">certificado médico laboral, escolar o de reposo</Link>.</p>
      </>,
    },
  ],
  faqs: [
    { question: "¿Puede firmarlo cualquier médico?", answer: "Un médico matriculado puede certificar lo que constató en su evaluación. Que ese documento alcance para el trámite depende de la Junta: CABA pide la firma del médico tratante o de cabecera en el resumen, y de un especialista en las planillas." },
    { question: "¿Sirve un certificado de una teleconsulta?", answer: "No encontramos una regla oficial que lo resuelva para todos los casos. Consultá con la Junta antes de presentarlo. Si hace falta un examen físico, corresponde una evaluación presencial." },
    { question: "¿El médico está obligado a darme el certificado?", answer: "No. Solo puede certificar lo que surge de la evaluación y de la documentación que revisó. Si no hay respaldo suficiente, puede indicarte estudios o derivarte." },
  ],
  sources: ["leySimple", "caba", "nacion", "consulta"],
};

export const metadata = cudMetadata(page);

export default function Page() {
  return <CudPage page={page} />;
}
