import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import RelatedLinks from "@/components/seo/RelatedLinks";
import WhatsAppCta from "@/components/seo/WhatsAppCta";
import { buildFaqJsonLd, buildServiceJsonLd, SOCIAL_IMAGE, type FaqItem } from "@/lib/seo/schema";

const PATH = "/medico-por-whatsapp";
const API = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const DESCRIPTION =
  "Pedí un médico por WhatsApp y atendete por videollamada con un profesional matriculado. Escribí o mandá un audio, sin crear una cuenta, desde toda Argentina.";

export const metadata: Metadata = {
  title: "Médico por WhatsApp en Argentina",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: "Médico por WhatsApp en Argentina | DocYa", description: DESCRIPTION, url: PATH, type: "website", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image", title: "Médico por WhatsApp | DocYa", description: DESCRIPTION, images: [SOCIAL_IMAGE] },
};

async function quote(turno: "diurna" | "nocturna"): Promise<number | null> {
  try {
    const response = await fetch(`${API}/tarifas/teleconsulta?turno=${turno}`, { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
    const amount = response.ok ? (await response.json()).monto : null;
    return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : null;
  } catch {
    return null;
  }
}

/** "$21.000", o los dos importes si de noche cambia. Sin tarifa confirmada no se muestra ninguno. */
async function currentPrice(): Promise<string | null> {
  const [day, night] = await Promise.all([quote("diurna"), quote("nocturna")]);
  if (!day || !night) return null;
  const money = (amount: number) => `$${amount.toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
  return day === night ? money(day) : `${money(day)} de día y ${money(night)} de noche`;
}

const STEPS = [
  ["Escribí o mandá un audio", "Contá qué te pasa con tus palabras. Te responde DocYa IA, nuestra asistente virtual."],
  ["Pasá tus datos y pagá", "Te pide nombre, documento y dónde estás. Ves el precio antes de confirmar y pagás con Mercado Pago."],
  ["Entrá a la videollamada", "Cuando un médico acepta, te llega el enlace al mismo chat. Lo tocás y hablás con el médico."],
];

const EXAMPLE = [
  [true, "Hola, me duele la garganta desde ayer y tengo un poco de fiebre."],
  [false, "Lamento que te sientas mal. ¿Tenés dificultad para respirar, dolor fuerte en el pecho u otro síntoma que te asuste?"],
  [true, "No, nada de eso."],
  [false, "Bien. Te pido unos datos y pedimos la videollamada con el médico."],
] as const;

function faqs(price: string | null): FaqItem[] {
  return [
    {
      question: "¿El médico me atiende por chat de WhatsApp?",
      answer: "No. Por WhatsApp hacés el pedido con ayuda de nuestra asistente virtual. La consulta es por videollamada con un médico matriculado, que puede verte, escucharte y hacerte preguntas.",
    },
    {
      question: "¿La consulta médica por WhatsApp es gratis?",
      answer: `Escribirnos y sacarte dudas sobre cómo funciona es gratis. La consulta con el médico es paga${price ? `: cuesta ${price}` : ""}. Siempre ves el precio antes de confirmar, y no necesitás obra social ni prepaga.`,
    },
    {
      question: "¿Me pueden dar una receta o un certificado?",
      answer: "Sí, si el médico lo considera necesario después de atenderte. En ese caso los emite en formato digital y te avisamos por WhatsApp cuando están listos. Están incluidos en el precio de la consulta: no se pagan aparte. No se entregan sin una consulta.",
    },
    {
      question: "¿Puedo pedir un médico para mi hijo o para otra persona?",
      answer: "Sí. Una persona adulta puede pedirlo para un menor a su cargo o para otro adulto. Si es para un menor, el adulto responsable tiene que estar con él durante la videollamada.",
    },
    {
      question: "¿Tengo que descargar una aplicación o crear una cuenta?",
      answer: "No. Pedís la consulta desde WhatsApp y entrás a la videollamada con el enlace que te llega al chat. Necesitás un celular con cámara y buena conexión a internet.",
    },
    {
      question: "¿Puedo pedir un médico a domicilio por WhatsApp?",
      answer: "Por WhatsApp solo se piden videollamadas. El médico a domicilio se pide desde la web o la app de DocYa, donde también ves las zonas disponibles.",
    },
    {
      question: "¿DocYa está habilitada?",
      answer: "Sí. DocYa está inscripta en el ReNaPDiS, el registro de plataformas digitales sanitarias del Ministerio de Salud de la Nación, con el ID 0259.",
    },
  ];
}

export default async function MedicoPorWhatsappPage() {
  const price = await currentPrice();
  const questions = faqs(price);
  const jsonLd = [
    buildServiceJsonLd({
      id: `${PATH}#service`,
      name: "Médico por WhatsApp",
      alternateName: ["Consulta médica por WhatsApp", "Médico online por WhatsApp"],
      description: "Pedido de consulta médica por WhatsApp, con atención por videollamada de profesionales matriculados en toda Argentina.",
      url: PATH,
      areaServedName: "Argentina",
      areaServedType: "Country",
    }),
    buildFaqJsonLd(questions),
  ];

  return (
    <>
      <Breadcrumbs
        jsonLdId="ld-breadcrumb-medico-por-whatsapp"
        items={[{ label: "Inicio", href: "/" }, { label: "Médico por WhatsApp", href: PATH }]}
      />

      <header className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-6 pt-6 pb-12 lg:grid-cols-[1.15fr_.85fr] lg:gap-16 md:pb-16">
        <div>
          <h1 className="hero-title mb-5">Médico por <span className="highlight-text">WhatsApp</span></h1>
          <p className="mb-7 max-w-xl text-lg leading-relaxed text-text-muted md:text-xl">
            Pedí un médico por WhatsApp y atendete por videollamada, desde cualquier lugar de Argentina. Podés escribir o mandar un audio.
          </p>
          <WhatsAppCta />
          <p className="mt-5 text-base leading-relaxed">
            {price && <><strong>Consulta: {price}.</strong>{" "}</>}Sin obra social y sin crear una cuenta.
          </p>
          <p className="mt-2 max-w-xl text-base leading-relaxed">
            Incluye receta, certificado y órdenes para estudios, si el médico los indica. No se pagan aparte.
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted">
            Si es una emergencia, no esperes una respuesta: llamá al 107 o al 911.
          </p>
        </div>
        <figure className="surface rounded-3xl p-5 md:p-6">
          <figcaption className="mb-4 text-sm font-semibold text-text-muted">Ejemplo de conversación</figcaption>
          <ul className="grid gap-3">
            {EXAMPLE.map(([patient, text]) => (
              <li key={text} className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${patient ? "justify-self-end bg-[#0f7a3d] text-white" : "justify-self-start bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]"}`}>
                <span className="sr-only">{patient ? "Paciente: " : "DocYa IA: "}</span>{text}
              </li>
            ))}
          </ul>
        </figure>
      </header>

      <section className="mx-auto w-full max-w-[1200px] px-6 py-10 md:py-14">
        <h2 className="section-title mb-8 text-2xl md:text-3xl">Cómo pedir una consulta médica por WhatsApp</h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, text], index) => (
            <li key={title}>
              <span aria-hidden="true" className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-[#0f7a3d] text-lg font-bold text-white">{index + 1}</span>
              <h3 className="mb-1.5 text-lg font-semibold">{title}</h3>
              <p className="leading-relaxed text-text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-10 md:py-14">
        <h2 className="section-title mb-5 text-2xl md:text-3xl">Qué podés consultar</h2>
        <div className="space-y-4 text-base leading-relaxed text-text-muted md:text-lg">
          <p>
            Sirve para síntomas leves o moderados, como dolor de garganta, tos, malestar estomacal o alergias, y para dudas sobre un tratamiento. El médico te evalúa por video y te dice cómo seguir. Si corresponde, puede hacerte una <Link href="/receta-medica-online" className="link-primary underline">receta</Link>, un <Link href="/certificado-medico-online" className="link-primary underline">certificado</Link> o una <Link href="/orden-medica-online" className="link-primary underline">orden de estudios</Link>.
          </p>
          <p>
            No es para emergencias. Si hay dificultad para respirar, dolor fuerte en el pecho, desmayo, convulsiones o sangrado abundante, llamá al 107 o al 911, o andá a la guardia más cercana.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-10 md:py-14">
        <h2 className="section-title mb-6 text-2xl md:text-3xl">Preguntas frecuentes</h2>
        {questions.map(({ question, answer }) => (
          <details key={question} className="group border-b border-border py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
              {question}<span aria-hidden="true" className="text-2xl leading-none text-[var(--brand)] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-text-muted">{answer}</p>
          </details>
        ))}
        <div className="mt-10 text-center"><WhatsAppCta /></div>
      </section>

      <RelatedLinks
        title="Otras formas de atenderte"
        links={[
          { label: "Médico online", href: "/medico-online", description: "Pedí la videollamada desde la web" },
          { label: "Teleconsulta pediátrica", href: "/teleconsulta-pediatrica", description: "Consulta para niños por videollamada" },
          { label: "Médico a domicilio en CABA", href: "/medico-a-domicilio-caba", description: "Un médico va a tu casa" },
        ]}
      />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
