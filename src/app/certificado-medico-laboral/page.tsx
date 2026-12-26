// src/app/certificado-medico-laboral/page.tsx
//
// Profundiza el angulo laboral del hub /certificado-medico-online (que
// cubre laboral, escolar y reposo en una sola pagina general). Tambien
// cubre "certificado medico para el trabajo" via alternateName, en lugar
// de crear una pagina aparte para ese sinonimo.

import type { Metadata } from "next";
import { SOCIAL_IMAGE } from "@/lib/seo/schema";
import { Briefcase, FileCheck2, Clock3, ShieldCheck } from "lucide-react";
import { buildServiceJsonLd } from "@/lib/seo/schema";
import { teleconsultaPrice } from "@/lib/seo/price";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import SeoHero from "@/components/seo/SeoHero";
import DifferentiatorBanner from "@/components/seo/DifferentiatorBanner";
import SeoContentSection from "@/components/seo/SeoContentSection";
import BenefitsGrid from "@/components/seo/BenefitsGrid";
import SeoFaqSection from "@/components/seo/SeoFaqSection";
import RelatedLinks from "@/components/seo/RelatedLinks";
import SeoFinalCta from "@/components/seo/SeoFinalCta";

const PATH = "/certificado-medico-laboral";

const metadata: Metadata = {
  title: "Certificado médico para trabajo, online con firma digital",
  alternates: { canonical: PATH },
  openGraph: {
    images: [SOCIAL_IMAGE],
    title: "Certificado médico para trabajo | DocYa",
    description:
      "Certificado médico laboral con firma digital, emitido tras una consulta real por teleconsulta o a domicilio.",
    url: PATH,
    type: "website",
  },
  twitter: {
    images: [SOCIAL_IMAGE],
    card: "summary_large_image",
    title: "Certificado médico laboral | DocYa",
    description: "Para justificar una ausencia al trabajo, con firma digital.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const price = await teleconsultaPrice();
  return {
    ...metadata,
    description: `¿Faltaste por enfermedad? Hablá con un médico por videollamada, sin turno.${price ? ` ${price}, todo incluido.` : ""} Si corresponde, te da el certificado con firma digital.`,
  };
}

const FAQS = [
  {
    question: "¿El certificado laboral es válido para presentar a mi empleador?",
    answer:
      "Si el profesional lo emite, incluye sus datos y firma digital. Consultá con tu empleador los requisitos de presentación y aceptación.",
  },
  {
    question: "¿El certificado se paga aparte de la teleconsulta?",
    answer:
      "No. Si el médico indica un certificado, está incluido en el precio de la teleconsulta. El pago corresponde a la consulta y no garantiza que se emita.",
  },
  {
    question: "¿Sirve para trabajadores autónomos o monotributistas?",
    answer:
      "Sí, cualquier persona que necesite un respaldo médico de su ausencia, sea en relación de dependencia o autónomo, puede solicitar el certificado tras la consulta.",
  },
  {
    question: "¿Cuántos días de reposo puede indicar el certificado?",
    answer:
      "Eso lo determina el médico según tu cuadro en el momento de la consulta; no es un dato que se define de antemano ni un trámite automático.",
  },
  {
    question: "¿Dónde encuentro el certificado para justificar una inasistencia?",
    answer:
      "Si el médico lo emite, podés abrirlo o descargarlo desde Mi historial de atención. Consultá con tu empleador cómo y cuándo presentarlo.",
  },
  {
    question: "¿Cómo solicito una evaluación por reposo laboral?",
    answer:
      "Al pedir atención, explicá por qué necesitás la evaluación. Durante la consulta, contale al médico cuándo comenzaron los síntomas y qué tareas realizás. El profesional evalúa si corresponde indicar reposo y emitir un certificado.",
  },
  {
    question: "¿Puedo pedirlo por teleconsulta o necesito una visita a domicilio?",
    answer:
      "Podés elegir cualquiera de las dos modalidades: si tu cuadro no requiere examen físico, alcanza con una teleconsulta; si preferís una evaluación presencial, podés pedir una visita a domicilio.",
  },
];

export default function CertificadoMedicoLaboralPage() {
  const serviceJsonLd = buildServiceJsonLd({
    id: `${PATH}#service`,
    name: "Certificado médico laboral",
    alternateName: ["Certificado médico para el trabajo", "Certificado médico para justificar ausencia laboral"],
    description:
      "Emisión de certificado médico laboral con firma digital, tras una consulta real por teleconsulta o a domicilio con un médico matriculado.",
    url: PATH,
    areaServedName: "Argentina",
    areaServedType: "Country",
  });

  return (
    <>
      <Breadcrumbs
        jsonLdId="ld-breadcrumb-certificado-laboral"
        items={[
          { label: "Inicio", href: "/" },
          { label: "Certificado médico online", href: "/certificado-medico-online" },
          { label: "Certificado médico laboral", href: PATH },
        ]}
      />

      <SeoHero
        badge="Válido para presentar ante tu empleador"
        title="Certificado médico"
        titleHighlight="para el trabajo"
        description="Solicitá una consulta por una ausencia laboral. El médico evalúa tu caso y puede emitir un certificado con firma digital si corresponde."
        primaryCta={{ label: "Pedir consulta ahora", href: "/pedir" }}
        secondaryCta={{ label: "Ver otros certificados", href: "/certificado-medico-online" }}
        whatsapp
      />

      <DifferentiatorBanner ctaLabel="Pedir consulta médica" />

      <SeoContentSection
        heading="Cómo conseguir un certificado médico para el trabajo"
        paragraphs={[
          "Para conseguir un certificado médico para el trabajo tenés que atenderte con un médico. Con DocYa podés hacerlo por videollamada: pedís la consulta, contás qué te pasa y desde cuándo y, si el médico considera que corresponde, emite el certificado laboral con firma digital y código QR.",
          "El certificado laboral se emite después de que un médico matriculado evalúa tu situación, ya sea por teleconsulta o en una visita a domicilio. No es un documento automático: siempre hay una consulta real de por medio en la que el profesional determina si corresponde reposo o justificación de la ausencia.",
          "Si el médico decide emitirlo, el certificado queda disponible en Mis consultas > Documentos > Certificados. Podés abrirlo desde la app y consultar con tu empleador cómo presentarlo.",
        ]}
      />

      <BenefitsGrid
        heading="Qué incluye el certificado laboral"
        items={[
          {
            icon: <Briefcase size={22} />,
            title: "Justificación válida ante RRHH",
            description: "Incluye los datos habituales para presentar en tu trabajo o ante el área de personal.",
          },
          {
            icon: <FileCheck2 size={22} />,
            title: "Firma digital verificable",
            description: "El certificado queda firmado digitalmente por el médico matriculado que te atendió.",
          },
          {
            icon: <Clock3 size={22} />,
            title: "Disponible el mismo día",
            description: "Se genera en la app apenas termina la consulta, sin demoras administrativas.",
          },
          {
            icon: <ShieldCheck size={22} />,
            title: "Emitido tras una consulta real",
            description: "Siempre después de que un médico evalúa tu cuadro, no es un trámite automático.",
          },
        ]}
      />

      <SeoFaqSection
        jsonLdId="ld-faq-certificado-laboral"
        title="Preguntas frecuentes sobre el certificado médico laboral"
        items={FAQS}
      />

      <RelatedLinks
        title="Servicios relacionados"
        links={[
          { label: "Certificado médico de reposo", href: "/certificado-medico-de-reposo" },
          { label: "Certificado de salud para el trabajo", href: "/certificado-de-salud" },
          { label: "Constancia de atención", href: "/constancia-de-atencion-medica" },
          { label: "Certificado médico online", href: "/certificado-medico-online", description: "Laboral, escolar o de reposo" },
          { label: "Certificado médico escolar", href: "/certificado-medico-escolar", description: "Para justificar la inasistencia a clase" },
          { label: "Teleconsulta particular", href: "/teleconsulta-particular", description: "Sin obra social ni prepaga" },
          { label: "Receta médica online", href: "/receta-medica-online", description: "Recetas digitales válidas" },
          { label: "Centro de Ayuda DocYa", href: "/centro-de-ayuda/certificados", description: "Más dudas sobre certificados médicos" },
          { label: "Contacto", href: "/contacto", description: "¿Tenés otra duda? Escribinos" },
        ]}
      />

      <SeoFinalCta
        heading="Pedí tu certificado médico laboral"
        subtitle="Solicitá una consulta; el médico decidirá si corresponde emitir el certificado."
        ctaLabel="Solicitar consulta"
      />

      <script
        id="ld-service-certificado-laboral"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
    </>
  );
}
