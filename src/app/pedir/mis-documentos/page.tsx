import type { Metadata } from "next";
import ConsultasScreen from "@/components/pedir/ConsultasScreen";

export const metadata: Metadata = {
  title: "Mis documentos | DocYa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MisDocumentosPage() {
  return <ConsultasScreen soloDocumentos />;
}
