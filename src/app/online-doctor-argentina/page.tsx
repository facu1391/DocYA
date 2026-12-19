import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/online-doctor-argentina",
  "language": "en",
  "title": "Online doctor in Argentina",
  "description": "Request a video consultation with a licensed physician from anywhere in Argentina. Review the price before confirming, and join once a professional accepts.",
  "services": [
    "teleconsulta"
  ],
  "sections": [
    {
      "heading": "Request a medical consultation online",
      "paragraphs": [
        "Open DocYa, choose a video consultation and enter the details of the person receiving care. Use the consultation request to enter the video room when a verified, licensed physician accepts."
      ]
    },
    {
      "heading": "Use the service anywhere in Argentina",
      "paragraphs": [
        "The same online service covers all provinces, subject to professional availability. A clinician can discuss your concern and recommend follow-up or an in-person assessment."
      ]
    }
  ],
  "faqs": [
    {
      "question": "Do I have to be in Buenos Aires?",
      "answer": "No. You can request a video consultation from any province in Argentina."
    },
    {
      "question": "Can I get a prescription or certificate?",
      "answer": "The physician decides after assessing you whether a medical document is appropriate."
    }
  ],
  "links": [
    {
      "label": "En español: teleconsulta en Argentina",
      "href": "/teleconsulta-argentina"
    },
    {
      "label": "Em português: consulta online",
      "href": "/pt-br/consulta-medica-online-argentina"
    },
    {
      "label": "Practical information for visitors",
      "href": "/medical-care-tourists-argentina"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
