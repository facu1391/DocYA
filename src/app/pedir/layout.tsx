import type { Metadata } from "next";
import { SOCIAL_IMAGE } from "@/lib/seo/schema";
import "./pedir.css";
import PatientSessionGuard from "@/components/pedir/PatientSessionGuard";
import { Suspense } from "react";
import ConversionObserver from "@/components/pedir/ConversionObserver";

export const metadata: Metadata = {
  title: "Pedí atención médica | DocYa",
  description:
    "Pedí atención cuando la necesitás, sin turnos. Buscamos profesionales disponibles en tiempo real. Médico a domicilio en zonas de cobertura o teleconsulta en Argentina.",
  alternates: { canonical: "/pedir" },
  openGraph: {
    images: [SOCIAL_IMAGE],
    title: "DocYa — Pedí atención médica ahora",
    description: "Atención médica para el momento, sin turnos. Médico a domicilio en zonas de cobertura o teleconsulta desde cualquier lugar de Argentina.",
    url: "/pedir",
  },
};

export default function PedirLayout({ children }: { children: React.ReactNode }) {
  return <div className="pedir-experience"><PatientSessionGuard><Suspense fallback={null}><ConversionObserver /></Suspense>{children}</PatientSessionGuard></div>;
}
