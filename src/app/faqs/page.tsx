import { SOCIAL_IMAGE } from "@/lib/seo/schema";
// src/app/faqs/page.tsx
import FAQs from "@/components/sections/FAQs";
import { patientFaqs, professionalFaqs } from "@/components/sections/faqs-data";
import { teleconsultaPrice } from "@/lib/seo/price";

export const metadata = {
  title: "Preguntas frecuentes",
  description: "Cuánto cuesta una teleconsulta en DocYa, qué incluye, cómo se pide, si hace falta obra social y dónde quedan la receta y el certificado.",
  alternates: { canonical: "/faqs" },
  openGraph: {
    images: [SOCIAL_IMAGE],
    title: "Preguntas frecuentes",
    description: "Precio, documentos y cómo pedir una consulta médica en DocYa.",
    url: "/faqs",
  },
};

export default async function Page() {
  const patients = patientFaqs(await teleconsultaPrice());
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [...patients, ...professionalFaqs].map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: {
        "@type": "Answer",
        text: a,
      },
    })),
  };

  return (
    <>
      <script
        id="ld-faq"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <FAQs patients={patients} />
    </>
  );
}