"use client";

import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { useWhatsappAssistant, whatsappOrderLink } from "@/lib/whatsapp-assistant";

const BUTTON = "inline-flex min-h-[60px] items-center justify-center gap-3 rounded-2xl bg-[#0f7a3d] px-7 py-3.5 text-lg font-bold text-white transition-colors hover:bg-[#0c6532] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#0f7a3d]";

/** Abre el chat del asistente. Mientras no se conoce el número, o si está cerrado, lleva a /pedir. */
export default function WhatsAppCta() {
  const url = useWhatsappAssistant();
  if (!url) {
    return <Link href="/pedir" className={BUTTON}>{url === null ? "Pedir desde la web" : <><FaWhatsapp size={26} aria-hidden="true" />Pedir por WhatsApp</>}</Link>;
  }
  return (
    <a href={whatsappOrderLink(url, false)} target="_blank" rel="noopener noreferrer" className={BUTTON}>
      <FaWhatsapp size={26} aria-hidden="true" />Pedir por WhatsApp
    </a>
  );
}
