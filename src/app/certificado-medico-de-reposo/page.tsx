import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/certificado-medico-de-reposo",
  "language": "es-AR",
  "title": "Certificado médico de reposo",
  "description": "Solicitá una evaluación por videollamada o a domicilio. Si el médico indica reposo, puede documentar la indicación y el período que corresponda.",
  "services": [
    "teleconsulta",
    "medico"
  ],
  "sections": [
    {
      "heading": "Cómo se determina el reposo",
      "paragraphs": [
        "Contale al médico desde cuándo tenés síntomas y qué tareas realizás. Un profesional matriculado y verificado evalúa tu situación y decide si indica reposo, por cuánto tiempo y si requiere atención presencial."
      ]
    },
    {
      "heading": "Cómo solicitar la evaluación",
      "paragraphs": [
        "Entrá a DocYa y elegí videollamada desde cualquier provincia argentina o una visita en CABA, según disponibilidad. Si lo necesitás para el trabajo, consultá qué datos te pide tu empleador y comentáselo al profesional durante la atención."
      ]
    }
  ],
  "faqs": [
    {
      "question": "¿Puedo elegir los días de reposo?",
      "answer": "La duración la determina el médico según la evaluación. La consulta no garantiza un certificado ni un número de días."
    },
    {
      "question": "¿Una constancia acredita reposo?",
      "answer": "La constancia acredita la atención. Si corresponde reposo, el profesional lo indica por separado."
    }
  ],
  "links": [
    {
      "label": "Guía para pedir una evaluación por reposo",
      "href": "/centro-de-ayuda/certificados/como-obtener-un-certificado-medico-de-reposo"
    },
    {
      "label": "Certificados para el trabajo",
      "href": "/certificado-medico-laboral"
    },
    {
      "label": "Constancia de atención",
      "href": "/constancia-de-atencion-medica"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
