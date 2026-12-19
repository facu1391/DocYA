import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/pt-br/medico-em-buenos-aires",
  "language": "pt-BR",
  "title": "Médico em Buenos Aires para viajantes",
  "description": "Precisa de atendimento médico durante a viagem? Peça uma consulta por vídeo ou solicite uma visita ao seu endereço na Cidade de Buenos Aires.",
  "services": [
    "teleconsulta",
    "medico"
  ],
  "sections": [
    {
      "heading": "Escolha o atendimento pelo local onde você está",
      "paragraphs": [
        "Na Cidade Autônoma de Buenos Aires (CABA), você pode pedir uma visita no seu endereço. A teleconsulta está disponível em toda a Argentina. As duas modalidades dependem da disponibilidade de profissionais."
      ]
    },
    {
      "heading": "O que informar ao pedir atendimento",
      "paragraphs": [
        "No pedido, informe sua localização e como o profissional pode entrar em contato. Se a visita for no hotel, inclua as orientações da recepção. Na DocYa, profissionais com registro médico verificado avaliam o caso e orientam os próximos passos."
      ]
    }
  ],
  "faqs": [
    {
      "question": "Preciso ter um plano de saúde argentino?",
      "answer": "O atendimento é particular, pago por consulta. Confira o preço e as opções de pagamento disponíveis antes de confirmar."
    },
    {
      "question": "O médico pode emitir documentos?",
      "answer": "Depois de avaliar o caso, o profissional decide se cabe emitir receita ou atestado."
    }
  ],
  "links": [
    {
      "label": "Consulta por vídeo na Argentina",
      "href": "/pt-br/consulta-medica-online-argentina"
    },
    {
      "label": "Médico no hotel",
      "href": "/pt-br/medico-no-hotel-buenos-aires"
    },
    {
      "label": "Read in English",
      "href": "/doctor-in-buenos-aires"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
