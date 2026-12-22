import type { Metadata } from "next";
import TeleconsultaAds from "../../teleconsulta-ads/TeleconsultaAds";

export const metadata: Metadata = {
  title: "Certificado médico digital con evaluación | DocYa",
  description: "Solicitá una teleconsulta sin turno con un médico matriculado. Si corresponde, puede emitir un certificado médico digital con QR.",
  alternates: { canonical: "/certificados" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function CertificadosAdsPage({ searchParams }: {
  searchParams: Promise<{ tipo?: string | string[] }>;
}) {
  const { tipo } = await searchParams;
  return <TeleconsultaAds certificados escolar={tipo === "escolar"} />;
}
