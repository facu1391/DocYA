import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/pt-br/medico-no-hotel-buenos-aires",
  "language": "pt-BR",
  "title": "Médico no hotel em Buenos Aires",
  "description": "Solicite uma visita médica ao seu hotel ou apartamento de temporada na Cidade de Buenos Aires, conforme a disponibilidade de profissionais.",
  "services": [
    "medico"
  ],
  "sections": [
    {
      "heading": "Como preparar a visita ao hotel",
      "paragraphs": [
        "Informe o endereço completo, o nome do hotel, o quarto e as regras de acesso. Avise a recepção de que você está aguardando um profissional. Para apartamentos, inclua o andar e as orientações de entrada."
      ]
    },
    {
      "heading": "O que esperar da consulta presencial",
      "paragraphs": [
        "Um profissional com registro médico verificado avalia você no local. Se for indicado, poderá emitir documentos depois da consulta. Se estiver fora da CABA ou preferir atendimento por vídeo, veja a opção de teleconsulta."
      ]
    }
  ],
  "faqs": [
    {
      "question": "A visita cobre a Grande Buenos Aires?",
      "answer": "A cobertura informada nesta página é para endereços na Cidade Autônoma de Buenos Aires (CABA)."
    },
    {
      "question": "Quanto tempo o médico leva para chegar?",
      "answer": "O tempo varia conforme o endereço, a demanda e a disponibilidade. Acompanhe o andamento pelo pedido."
    }
  ],
  "links": [
    {
      "label": "Read in English",
      "href": "/doctor-at-hotel-buenos-aires"
    },
    {
      "label": "Consulta por vídeo na Argentina",
      "href": "/pt-br/consulta-medica-online-argentina"
    },
    {
      "label": "Outras opções em Buenos Aires",
      "href": "/pt-br/medico-em-buenos-aires"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
