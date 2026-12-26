import MedicalIntentPage, { medicalIntentMetadata, type MedicalIntent } from "@/components/seo/MedicalIntentPage";

const page = {
  "path": "/urgent-care-buenos-aires",
  "language": "en",
  "title": "Urgent care in Buenos Aires: doctor online or at your door",
  "description": "Not feeling well in Buenos Aires? Request a licensed doctor by video, or at your home or hotel. No appointment or insurance needed. Subject to availability.",
  "services": [
    "teleconsulta",
    "medico"
  ],
  "sections": [
    {
      "heading": "Choose how to request care today",
      "paragraphs": [
        "Start a video request for a non-emergency medical concern or enter your address to request an in-person visit within Buenos Aires City. Check the current price in DocYa before confirming. Same-day availability varies."
      ]
    },
    {
      "heading": "What happens once a physician accepts",
      "paragraphs": [
        "A verified, licensed physician reviews your concern and explains next steps. The physician may recommend in-person care and may issue documents after assessment when appropriate."
      ]
    }
  ],
  "faqs": [
    {
      "question": "Do I need an appointment or a local health plan?",
      "answer": "You can request private care without booking in advance or using an Argentine health plan."
    },
    {
      "question": "How is this different from a hospital emergency department?",
      "answer": "DocYa connects you with a physician for consultations. For a medical emergency, contact emergency services directly."
    }
  ],
  "links": [
    {
      "label": "Doctors for visitors in Buenos Aires",
      "href": "/doctor-in-buenos-aires"
    },
    {
      "label": "Hotel visit information",
      "href": "/doctor-at-hotel-buenos-aires"
    },
    {
      "label": "Video consultations across Argentina",
      "href": "/online-doctor-argentina"
    }
  ]
} satisfies MedicalIntent;

export const metadata = medicalIntentMetadata(page);

export default function Page() {
  return <MedicalIntentPage page={page} />;
}
