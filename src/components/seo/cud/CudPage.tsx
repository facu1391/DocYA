import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Info, Plus, ShieldCheck } from "lucide-react";
import NeutralMeasurement from "@/components/marketing/NeutralMeasurement";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import RelatedLinks from "@/components/seo/RelatedLinks";
import { buildArticleJsonLd, buildFaqJsonLd, SITE_URL, type FaqItem } from "@/lib/seo/schema";
import { CUD_REQUEST_HREF } from "@/lib/pedir/cudRequest";
import { REVIEWED_ON, REVIEWED_ON_LABEL, SOURCES, type SourceKey } from "./sources";
import styles from "./cud.module.css";

export const CUD_MAIN_PATH = "/medico-a-domicilio-para-cud";

const GUIDES = [
  { label: "Médico a domicilio para CUD", href: CUD_MAIN_PATH, description: "Cómo es la evaluación en tu casa y cómo pedirla" },
  { label: "Renovación del CUD", href: "/renovacion-cud", description: "Cuándo corresponde y qué pasos seguir" },
  { label: "Certificado médico para el CUD", href: "/certificado-medico-para-cud", description: "Qué debe indicar y quién lo firma" },
  { label: "Resumen de historia clínica", href: "/resumen-historia-clinica-para-cud", description: "Qué información tiene que reunir" },
  { label: "Informe médico y planillas", href: "/informe-medico-para-cud", description: "Qué planilla corresponde a cada caso" },
];

export interface CudPageContent {
  path: string;
  metaTitle: string;
  metaDescription: string;
  breadcrumb: string;
  badge: string;
  title: string;
  intro: string;
  secondaryCta: { label: string; href: string };
  sections: { id?: string; heading: string; body: ReactNode }[];
  faqs: FaqItem[];
  sources: SourceKey[];
}

export function cudMetadata(page: CudPageContent): Metadata {
  const title = `${page.metaTitle} | DocYa`;
  const images = [{ url: "/og/docya-atencion-medica-v2.png", width: 1200, height: 630, alt: "DocYa. Tu médico, estés donde estés" }];
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    // Otras páginas y sitios reciben solo el dominio, no la dirección de esta página.
    referrer: "origin",
    alternates: { canonical: page.path },
    openGraph: { type: "website", siteName: "DocYa", locale: "es_AR", title, description: page.metaDescription, url: page.path, images },
    twitter: { card: "summary_large_image", title, description: page.metaDescription, images },
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

function RequestCta() {
  // Enlace nativo: el pedido empieza en un documento nuevo, sin medición de Google.
  return <a className="btn-primary" href={CUD_REQUEST_HREF} data-request-cta>Solicitar médico a domicilio</a>;
}

export default function CudPage({ page, children }: { page: CudPageContent; children?: ReactNode }) {
  const isMain = page.path === CUD_MAIN_PATH;
  const webPage = {
    ...buildArticleJsonLd({
      id: `${page.path}#webpage`, headline: page.title, description: page.metaDescription, url: page.path,
      datePublished: "2026-12-23", dateModified: REVIEWED_ON,
    }),
    about: { "@type": "Thing", name: "Certificado Único de Discapacidad (CUD)" },
    citation: page.sources.map((key) => SOURCES[key].href),
    ...(isMain ? { mainEntity: { "@id": `${SITE_URL}${CUD_MAIN_PATH}#service` } } : {}),
  };

  return (
    <div className={styles.page}>
      <NeutralMeasurement path={page.path} />
      <Breadcrumbs
        jsonLdId="ld-breadcrumb-cud"
        items={[
          { label: "Inicio", href: "/" },
          { label: "Médico a domicilio CABA", href: "/medico-a-domicilio-caba" },
          ...(isMain ? [] : [{ label: "Médico a domicilio para CUD", href: CUD_MAIN_PATH }]),
          { label: page.breadcrumb, href: page.path },
        ]}
      />

      <header className="mx-auto w-full max-w-[1200px] px-6 pb-10 pt-6 md:pb-14">
        <p className={`badge-trusted ${styles.badge} mb-5 w-fit`}><ShieldCheck size={16} aria-hidden="true" />{page.badge}</p>
        <h1 className={`${styles.title} mb-5 max-w-4xl`}>{page.title}</h1>
        <p className="mb-7 max-w-2xl text-lg leading-relaxed text-text-muted md:text-xl">{page.intro}</p>
        <div className={styles.actions}>
          <RequestCta />
          <a className="btn-outline-primary" href={page.secondaryCta.href}>{page.secondaryCta.label}</a>
        </div>
      </header>

      <aside aria-label="Aclaración importante" className="mx-auto w-full max-w-[1200px] px-6">
        <div className={`surface ${styles.notice} flex gap-4 p-5 md:p-6`}>
          <Info size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--brand)]" />
          <p className="leading-relaxed">
            <strong>DocYa no emite el CUD ni garantiza que lo otorguen o renueven.</strong>{" "}
            Lo decide la Junta Evaluadora que corresponde a tu domicilio, y el trámite es gratuito. El médico evalúa
            a la persona y, si corresponde, confecciona documentación dentro de sus competencias.
          </p>
        </div>
      </aside>

      {children}

      {page.sections.map(({ id, heading, body }) => (
        <section key={heading} id={id} className="mx-auto w-full max-w-3xl px-6 py-8 md:py-10">
          <h2 className="mb-4 text-2xl font-bold leading-tight tracking-tight md:text-3xl">{heading}</h2>
          <div className={styles.prose}>{body}</div>
        </section>
      ))}

      <section id="preguntas" className="mx-auto w-full max-w-3xl px-6 py-8 md:py-10">
        <h2 className="mb-5 text-2xl font-bold leading-tight tracking-tight md:text-3xl">Preguntas frecuentes</h2>
        <div className="space-y-3">
          {page.faqs.map(({ question, answer }) => (
            <details key={question} className={`surface ${styles.faq} px-5 py-3`}>
              <summary>{question}<Plus size={20} aria-hidden="true" /></summary>
              <p className="pb-3 pt-2 leading-relaxed text-text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-8">
        <h2 className="mb-3 text-xl font-bold">Fuentes oficiales</h2>
        <ul className={styles.prose}>
          {page.sources.map((key) => (
            <li key={key}><a href={SOURCES[key].href} rel="noopener">{SOURCES[key].label}</a></li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-text-muted">
          Información revisada el <time dateTime={REVIEWED_ON}>{REVIEWED_ON_LABEL}</time>. Los requisitos pueden cambiar
          y varían según la jurisdicción: confirmalos antes de iniciar el trámite.
        </p>
      </section>

      <RelatedLinks title="Más sobre el CUD y la documentación médica" links={GUIDES.filter((guide) => guide.href !== page.path)} />

      <section className="mx-auto w-full max-w-3xl px-6 pb-20 pt-8 text-center">
        <h2 className="mb-3 text-2xl font-bold tracking-tight md:text-3xl">¿Necesitás una evaluación médica en tu casa?</h2>
        <p className="mb-7 text-lg text-text-muted">
          Pedí un médico a domicilio en la Ciudad de Buenos Aires. El motivo ya queda cargado y ves el importe antes de confirmar.
        </p>
        <div className={`${styles.actions} justify-center`}><RequestCta /></div>
        <p className="mt-6 text-sm text-text-muted">
          Este servicio no es para emergencias. Ante una emergencia médica en CABA, llamá al{" "}
          <a className="link-primary underline" href="tel:107">SAME (107)</a>.
        </p>
      </section>

      <JsonLd data={webPage} />
      {isMain && <JsonLd data={buildFaqJsonLd(page.faqs)} />}
    </div>
  );
}
