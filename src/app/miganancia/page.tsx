import type { Metadata } from "next";
import MisGanancias from "./MisGanancias";

export const metadata: Metadata = {
  title: "Mis ganancias | DocYa Pro",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return <MisGanancias />;
}
