import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/guardia-medica-online",
  "language": "es-AR",
  "title": "Guardia médica online",
  "description": "Solicitá una videollamada médica sin turno previo, sin obra social y sin suscripción. La guardia virtual recibe pedidos las 24 horas, según disponibilidad profesional.",
  "services": [
    "teleconsulta"
  ],
  "sections": [
    {
      "heading": "Cómo funciona la guardia virtual particular",
      "paragraphs": [
        "Abrí DocYa, elegí teleconsulta y revisá el importe antes de confirmar. El sistema busca un médico matriculado y verificado. Cuando un profesional acepta, podés ingresar a la videollamada desde el pedido."
      ]
    },
    {
      "heading": "Cuándo elegir este servicio",
      "paragraphs": [
        "La teleconsulta está disponible en toda Argentina y permite una primera evaluación por video. Si hace falta un examen físico o atención presencial, el profesional puede indicarte dónde continuar."
      ]
    }
  ],
  "faqs": [
    {
      "question": "¿Me atienden inmediatamente?",
      "answer": "Podés iniciar el pedido sin turno previo. El tiempo hasta la atención depende de la disponibilidad y la demanda."
    },
    {
      "question": "¿Puedo recibir una receta o un certificado?",
      "answer": "El médico evalúa si corresponde emitir documentación después de la consulta."
    }
  ],
  "links": [
    {
      "label": "Alternativas a la guardia médica",
      "href": "/centro-de-ayuda/teleconsulta/alternativas-a-la-guardia-medica"
    },
    {
      "label": "Cobertura de teleconsulta",
      "href": "/teleconsulta-argentina"
    },
    {
      "label": "Teleconsulta particular",
      "href": "/teleconsulta-particular"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
