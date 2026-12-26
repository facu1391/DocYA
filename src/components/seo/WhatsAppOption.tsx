"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useWhatsappAssistant, whatsappOrderLink } from "@/lib/whatsapp-assistant";

/** Segunda opción, debajo del botón de la web. Hasta conocer el número lleva a la página que lo explica. */
export default function WhatsAppOption() {
  const url = useWhatsappAssistant();
  if (url === null) return null;
  const link = url ? { href: whatsappOrderLink(url, false), target: "_blank", rel: "noopener noreferrer" } : { href: "/medico-por-whatsapp" };
  return (
    <p className="mt-3 text-base text-text-muted">
      <a {...link} className="group inline-flex min-h-11 items-center gap-2">
        <FaWhatsapp size={22} aria-hidden="true" className="shrink-0 text-[#1c9a52]" />
        <span>¿Te resulta más fácil? <span className="font-semibold text-foreground underline underline-offset-4 group-hover:no-underline">Pedilo por WhatsApp</span></span>
      </a>
    </p>
  );
}
