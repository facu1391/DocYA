import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/pt-br/consulta-medica-online-argentina",
  "language": "pt-BR",
  "title": "Consulta médica online na Argentina",
  "description": "Solicite uma consulta médica por vídeo de qualquer província da Argentina. Confira o preço antes de confirmar e aguarde a disponibilidade de um profissional.",
  "services": [
    "teleconsulta"
  ],
  "sections": [
    {
      "heading": "Como entrar na consulta por vídeo",
      "paragraphs": [
        "Abra a DocYa, escolha a opção de teleconsulta e confirme os dados de quem vai ser atendido. Depois que um médico com registro verificado aceitar o pedido, abra a sala pelo próprio pedido."
      ]
    },
    {
      "heading": "Prepare-se para o atendimento",
      "paragraphs": [
        "Escolha um lugar reservado com boa conexão e deixe à mão os nomes dos medicamentos que usa. Após a avaliação, o médico pode orientar os próximos passos ou recomendar atendimento presencial."
      ]
    }
  ],
  "faqs": [
    {
      "question": "A consulta funciona fora de Buenos Aires?",
      "answer": "Sim, a modalidade por vídeo está disponível em toda a Argentina, conforme a disponibilidade de profissionais."
    },
    {
      "question": "Vou receber uma receita ou um atestado?",
      "answer": "O profissional decide se o documento é indicado após avaliar o caso."
    }
  ],
  "links": [
    {
      "label": "Em espanhol: teleconsulta na Argentina",
      "href": "/teleconsulta-argentina"
    },
    {
      "label": "Read in English",
      "href": "/online-doctor-argentina"
    },
    {
      "label": "Opções para quem está em Buenos Aires",
      "href": "/pt-br/medico-em-buenos-aires"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
