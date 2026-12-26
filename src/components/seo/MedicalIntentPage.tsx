import type { Metadata } from "next";
import Breadcrumbs from "./Breadcrumbs";
import RelatedLinks from "./RelatedLinks";
import SeoContentSection from "./SeoContentSection";
import PublicMedicalPrices from "./PublicMedicalPrices";
import WhatsAppOption from "./WhatsAppOption";
import { buildServiceJsonLd, SITE_URL, type FaqItem } from "@/lib/seo/schema";
import { careAlternates } from "@/lib/seo/localized-care";

export interface MedicalIntent {
  path: string;
  language: "es-AR" | "en" | "pt-BR";
  title: string;
  description: string;
  sections: { heading: string; paragraphs: string[] }[];
  faqs: FaqItem[];
  services: ("teleconsulta" | "medico")[];
  links: { label: string; href: string }[];
}

const copy = {
  "es-AR": { home: "Inicio", request: "Solicitar atención", faq: "Preguntas frecuentes", related: "Información relacionada", emergency: "DocYa no reemplaza a los servicios de emergencias. Ante una emergencia médica en CABA, llamá al SAME (107). Fuera de CABA, comunicate con el servicio de emergencias local." },
  en: { home: "Home", request: "Request medical care", faq: "Frequently asked questions", related: "Related information", emergency: "DocYa does not replace emergency services. For a medical emergency in Buenos Aires City, call SAME on 107. Elsewhere, contact local emergency services." },
  "pt-BR": { home: "Início", request: "Solicitar atendimento", faq: "Perguntas frequentes", related: "Veja também", emergency: "A DocYa não substitui o atendimento de emergência. Em uma emergência médica na Cidade de Buenos Aires, ligue para o SAME (107). Fora da cidade, acione o serviço de emergência local." },
};

export function medicalIntentMetadata(page: MedicalIntent): Metadata {
  const title = `${page.title} | DocYa`;
  const url = `${SITE_URL}${page.path}`;
  const images = [`${SITE_URL}/og/og-docya.jpg.png`];
  return {
    title: page.title,
    description: page.description,
    alternates: careAlternates(page.path),
    openGraph: { type: "website", siteName: "DocYa", title, description: page.description, url, images,
      locale: { "es-AR": "es_AR", en: "en_US", "pt-BR": "pt_BR" }[page.language] },
    twitter: { card: "summary_large_image", title, description: page.description, images },
  };
}

export default function MedicalIntentPage({ page }: { page: MedicalIntent }) {
  const labels = copy[page.language];
  const cta = `${SITE_URL}/pedir`;
  const service = buildServiceJsonLd({
    id: `${page.path}#service`, url: page.path, name: page.title, description: page.description,
    areaServedName: page.services.includes("teleconsulta") ? "Argentina" : "Ciudad Autónoma de Buenos Aires",
    areaServedType: page.services.includes("teleconsulta") ? "Country" : "City",
    inLanguage: page.language,
  });

  return (
    <div lang={page.language}>
      <Breadcrumbs items={[{ label: labels.home, href: "/" }, { label: page.title, href: page.path }]}
        jsonLdId="medical-breadcrumbs" />
      <header className="mx-auto max-w-[1200px] px-6 pb-12 pt-8">
        <h1 className="hero-title mb-4 max-w-3xl">{page.title}</h1>
        <p className="mb-7 max-w-2xl text-lg text-text-muted">{page.description}</p>
        <a className="btn-primary inline-flex rounded-full px-7 py-3" href={cta}>{labels.request}</a>
        {page.language === "es-AR" && page.services.includes("teleconsulta") && <WhatsAppOption />}
      </header>
      <PublicMedicalPrices language={page.language} services={page.services} />
      {page.sections.map((section) => <SeoContentSection key={section.heading} {...section} />)}
      <aside className="mx-auto max-w-3xl px-6 py-5 text-sm text-text-muted">
        <a className="link-primary" href="https://buenosaires.gob.ar/salud/same/institucional-same">{labels.emergency}</a>
      </aside>
      <section className="mx-auto max-w-3xl space-y-3 px-6 py-10">
        <h2 className="section-title mb-4 text-2xl">{labels.faq}</h2>
        {page.faqs.map(({ question, answer }) => (
          <details key={question} className="surface rounded-xl p-4">
            <summary className="cursor-pointer font-semibold">{question}</summary>
            <p className="mt-2 text-text-muted">{answer}</p>
          </details>
        ))}
      </section>
      <RelatedLinks title={labels.related} links={page.links} />
      <div className="mx-auto max-w-3xl px-6 pb-16">
        <a className="btn-primary inline-flex rounded-full px-7 py-3" href={cta}>{labels.request}</a>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(service).replace(/</g, "\\u003c") }} />
    </div>
  );
}
