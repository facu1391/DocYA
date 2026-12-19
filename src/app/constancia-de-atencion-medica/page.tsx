import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/constancia-de-atencion-medica",
  "language": "es-AR",
  "title": "Constancia de atención médica",
  "description": "Si necesitás acreditar que te atendiste, consultá al profesional si corresponde emitir una constancia para presentar en el trabajo u otra institución.",
  "services": [
    "teleconsulta",
    "medico"
  ],
  "sections": [
    {
      "heading": "Qué acredita la constancia",
      "paragraphs": [
        "La constancia puede dejar registro de la atención, su fecha y el profesional que te atendió. Para justificar una ausencia, verificá con la institución qué documento solicita y si requiere un formato particular."
      ]
    },
    {
      "heading": "Cuándo pedirla",
      "paragraphs": [
        "Cuando empiece la consulta, explicale al médico matriculado y verificado para qué necesitás el comprobante. Podés solicitar atención por video en toda Argentina o una visita en CABA, según disponibilidad. El documento se emite después de la evaluación, si corresponde."
      ]
    }
  ],
  "faqs": [
    {
      "question": "¿Un certificado de asistencia médica indica reposo?",
      "answer": "Una constancia de asistencia acredita la atención. El reposo requiere una indicación médica específica."
    },
    {
      "question": "¿Puedo pedir la constancia sin atenderme?",
      "answer": "La constancia de DocYa corresponde a una atención realizada y su emisión queda a criterio profesional."
    }
  ],
  "links": [
    {
      "label": "Compará certificado y constancia",
      "href": "/centro-de-ayuda/certificados/diferencia-entre-certificado-medico-y-constancia-de-atencion"
    },
    {
      "label": "Cómo verificar un certificado digital",
      "href": "/centro-de-ayuda/certificados/como-verificar-un-certificado-medico-digital"
    },
    {
      "label": "Evaluación por reposo",
      "href": "/certificado-medico-de-reposo"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
