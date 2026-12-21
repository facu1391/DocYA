import type { Metadata } from "next";
import MisDocumentosScreen from "@/components/pedir/MisDocumentosScreen";

export const metadata: Metadata = {
  title: "Mis documentos | DocYa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MisDocumentosPage() {
  return <MisDocumentosScreen />;
}
