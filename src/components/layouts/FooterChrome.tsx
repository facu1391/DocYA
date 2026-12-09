// components/layouts/FooterChrome.tsx
"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Footer from "@/components/layouts/Footer";
import FloatingCTA from "@/components/fab/FloatingCTA";
import ScrollToTopButton from "@/components/fab/ScrollToTopButton";

function VisionFooter() {
  const locale = useSearchParams()?.get("lang") === "en" ? "en" : "es";
  return <Footer audience="public" locale={locale} />;
}

export default function FooterChrome() {
  const pathname = usePathname();

  const hideOnReferidos = pathname?.startsWith("/referidos");

  if (hideOnReferidos) return null;

  if (pathname === "/vision") {
    return (
      <Suspense fallback={null}>
        <VisionFooter />
      </Suspense>
    );
  }

  return (
    <>
      <Footer />
      {pathname !== "/" && pathname !== "/certificados/ads" && <FloatingCTA />}
      <ScrollToTopButton />
    </>
  );
}
