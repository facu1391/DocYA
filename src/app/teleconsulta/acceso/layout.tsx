import type { Metadata } from "next";

// Enlace personal a una consulta: no tiene que aparecer en Google.
export const metadata: Metadata = { title: "Acceso a tu teleconsulta", robots: { index: false, follow: false } };

export default function AccesoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
