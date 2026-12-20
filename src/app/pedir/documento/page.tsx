import type { Metadata } from "next";
import DocumentoAvisoScreen from "@/components/pedir/DocumentoAvisoScreen";

export const metadata: Metadata = {
  title: "Tu documento | DocYa",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function DocumentoPage() {
  return <DocumentoAvisoScreen />;
}
