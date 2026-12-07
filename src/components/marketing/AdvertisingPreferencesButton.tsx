"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/marketing/measurement";
import { useI18n, type Locale } from "@/lib/i18n/context";

export default function AdvertisingPreferencesButton({ className, locale }: { className?: string; locale?: Locale }) {
  const { locale: preferredLocale } = useI18n();
  return <button type="button" className={className} data-ad-preferences
    onClick={()=>window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}>
    {(locale ?? preferredLocale) === "en" ? "Privacy preferences" : "Preferencias de privacidad"}
  </button>;
}
