import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  path: "/certificado-de-salud",
  language: "es-AR",
  title: "Certificado de salud para el trabajo",
  description: "Qué es el certificado de buena salud, qué te pueden pedir para un trabajo y cuándo alcanza una videollamada o hace falta que un médico te revise en persona.",
  services: ["teleconsulta", "medico"],
  sections: [
    {
      heading: "Qué es un certificado de salud",
      paragraphs: [
        "El certificado de salud, o de buena salud, es un documento en el que un médico deja constancia del estado de una persona en la fecha en que la evaluó. Lo suelen pedir para un trabajo, una institución o un trámite.",
        "No es lo mismo que un certificado médico por enfermedad: ese documenta un problema de salud y, si corresponde, el reposo indicado.",
      ],
    },
    {
      heading: "¿Se puede hacer por videollamada?",
      paragraphs: [
        "Depende de lo que te pidan. Si exigen un examen físico, análisis o estudios, la videollamada no alcanza: necesitás una evaluación presencial. Si solo piden constancia de una consulta médica, el médico define durante la videollamada si puede emitirla.",
        "Antes de pedir la consulta, preguntá en el lugar que te lo solicita qué tiene que decir el certificado, si hay un formulario propio y si aceptan un documento digital. Tené esa información a mano para mostrársela al médico.",
      ],
    },
    {
      heading: "Cómo pedir la evaluación en DocYa",
      paragraphs: [
        "Podés hablar con un médico matriculado por videollamada desde cualquier lugar de Argentina, o pedir una visita a domicilio en la Ciudad de Buenos Aires, según disponibilidad. Contá en el motivo para qué necesitás el certificado.",
        "Si el médico lo emite, el certificado tiene sus datos, firma digital y un código QR para verificarlo, y no se paga aparte. El pago corresponde a la consulta y no garantiza que se emita.",
      ],
    },
  ],
  faqs: [
    {
      question: "¿El certificado de buena salud sirve como examen preocupacional?",
      answer: "No. El examen preocupacional lo organiza el empleador, con los estudios que correspondan al puesto. Un certificado de salud no lo reemplaza.",
    },
    {
      question: "¿Sirve como apto físico para el gimnasio o un deporte?",
      answer: "El apto físico requiere que un médico te examine y, según el caso, estudios. Consultá en el gimnasio o el club qué piden antes de solicitar la consulta.",
    },
    {
      question: "¿Es lo mismo que el Certificado Médico Oficial (CMO)?",
      answer: "No. El Certificado Médico Oficial se hace en hospitales o centros de salud públicos y se usa para trámites de discapacidad ante el Estado. DocYa no lo emite.",
    },
    {
      question: "¿Cuánto cuesta?",
      answer: "Pagás la consulta médica. Si el médico emite un certificado, está incluido y no se paga aparte. Los estudios, si hacen falta, se pagan en el laboratorio o centro donde los hagas.",
    },
  ],
  links: [
    { label: "Certificado médico para trabajo", href: "/certificado-medico-laboral" },
    { label: "Certificado médico online", href: "/certificado-medico-online" },
    { label: "Constancia de atención médica", href: "/constancia-de-atencion-medica" },
    { label: "Médico a domicilio en CABA", href: "/medico-a-domicilio-caba" },
    { label: "Precios de la teleconsulta", href: "/precios" },
  ],
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
