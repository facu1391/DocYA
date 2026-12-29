"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { hasAnsweredHowHeard, sendHowHeard, type HowHeard } from "@/lib/marketing/adsLanding";
import { usePedirTheme } from "./theme";

const OPTIONS: { value: HowHeard; es: string; en: string }[] = [
  { value: "google", es: "Google", en: "Google" },
  { value: "instagram", es: "Instagram", en: "Instagram" },
  { value: "recomendacion", es: "Me lo recomendaron", en: "Recommended to me" },
  { value: "otro", es: "Otro", en: "Other" },
];

export default function HowHeardQuestion({ consultationId, token }: { consultationId: string; token: string }) {
  const { locale } = useI18n();
  const { text, muted, border, softPanel } = usePedirTheme();
  const [state, setState] = useState<"hidden" | "asking" | "thanks">("hidden");
  const en = locale === "en";

  useEffect(() => { if (!hasAnsweredHowHeard()) setState("asking"); }, []);

  if (state === "hidden") return null;
  if (state === "thanks") return <p role="status" style={{ margin: "0 0 16px", textAlign: "center", fontSize: 13, color: muted }}>{en ? "Thank you!" : "¡Gracias!"}</p>;
  return (
    <fieldset style={{ margin: "0 0 16px", padding: 0, border: 0, minWidth: 0 }}>
      <legend style={{ width: "100%", padding: 0, marginBottom: 10, textAlign: "center", fontSize: 14, color: muted }}>
        {en ? "How did you hear about us? (optional)" : "¿Cómo nos conociste? (opcional)"}
      </legend>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
        {OPTIONS.map(option => (
          <button
            key={option.value}
            type="button"
            onClick={() => { setState("thanks"); void sendHowHeard(consultationId, token, option.value); }}
            style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: `1px solid ${border}`, background: softPanel, color: text, fontSize: 14, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" }}
          >
            {en ? option.en : option.es}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
