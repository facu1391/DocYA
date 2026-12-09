import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TeleconsultaAds from "../teleconsulta-ads/TeleconsultaAds";

export const metadata: Metadata = {
  title: "Guía de certificados médicos laborales y escolares",
  description: "Conocé cómo solicitar una evaluación por certificado laboral o escolar y dónde consultar el documento digital si el médico lo emite.",
  alternates: { canonical: "/certificados" },
  referrer: "no-referrer",
};

export default async function CertificadosPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) {
      query.append(key, item);
    }
  }
  const hasClickId = ["gclid", "gbraid", "wbraid"].some(key => /^[A-Za-z0-9_-]{10,256}$/.test(query.get(key) ?? ""));
  const taggedGoogleAd = query.get("utm_source")?.toLowerCase() === "google" &&
    ["cpc", "ppc", "paidsearch"].includes(query.get("utm_medium")?.toLowerCase() ?? "");
  if (hasClickId || taggedGoogleAd) redirect(`/certificados/ads?${query}`);
  return <TeleconsultaAds certificados paid={false} />;
}
