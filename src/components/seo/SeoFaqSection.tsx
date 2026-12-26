// src/components/seo/SeoFaqSection.tsx
// Con <details> las respuestas viajan en el HTML: las leen buscadores e IA que no ejecutan JavaScript.
import { Plus } from "lucide-react";
import { buildFaqJsonLd, type FaqItem } from "@/lib/seo/schema";

interface SeoFaqSectionProps {
  items: FaqItem[];
  jsonLdId?: string;
  title?: string;
  subtitle?: string;
}

export default function SeoFaqSection({
  items,
  jsonLdId,
  title = "Preguntas frecuentes",
  subtitle,
}: SeoFaqSectionProps) {
  return (
    <section className="py-16 md:py-20">
      <div className="mx-auto w-full max-w-4xl px-6">
        <h2 className="section-title text-3xl md:text-4xl text-center mb-3">{title}</h2>
        {subtitle && (
          <p className="text-text-muted text-center max-w-2xl mx-auto mb-10">{subtitle}</p>
        )}

        <div className="space-y-4">
          {items.map((item, i) => (
            <details
              key={item.question}
              className="group surface overflow-hidden rounded-2xl border px-2 open:border-[color-mix(in_srgb,var(--brand)_45%,transparent)]"
            >
              <summary className="flex cursor-pointer list-none items-start gap-4 rounded-xl p-5 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold text-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--brand)_30%,transparent)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-base font-medium md:text-lg">{item.question}</span>
                <Plus aria-hidden="true" className="ml-auto mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)] transition-transform group-open:rotate-45" />
              </summary>
              <p className="px-6 pb-6 text-sm leading-relaxed text-text-muted md:text-base">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>

      {jsonLdId && (
        <script
          id={jsonLdId}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(items)).replace(/</g, "\\u003c") }}
        />
      )}
    </section>
  );
}
