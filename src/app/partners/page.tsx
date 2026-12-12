import type { Metadata } from "next";
import PartnerPortal from "./portal";

export const metadata: Metadata = {
  title: "DocYa Partners",
  description: "Portal para empresas de asistencia al viajero.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function PartnersPage() {
  return <PartnerPortal />;
}
