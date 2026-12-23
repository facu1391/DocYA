import { CUD_REASON } from "@/lib/pedir/cudRequest";

interface CudRequestNoticeProps {
  id: string;
  english: boolean;
  text: string;
  muted: string;
}

export default function CudRequestNotice({ id, english, text, muted }: CudRequestNoticeProps) {
  return (
    <div id={id} style={{ marginBottom: 18, paddingBottom: 18, borderBottom: "1px solid rgba(0,179,166,0.18)" }}>
      <p style={{ margin: 0, color: text, fontSize: 16, fontWeight: 800 }}>{CUD_REASON}</p>
      <p style={{ margin: "8px 0 0", color: muted, fontSize: 14, lineHeight: 1.55 }}>
        {english
          ? "In-person medical assessment to prepare reports, certificates or other documents for a new or renewed disability certificate (CUD), as appropriate."
          : "Evaluación médica presencial para la preparación de informes, certificados o documentación relacionada con la solicitud o renovación del Certificado Único de Discapacidad, según corresponda."}
      </p>
      <p style={{ margin: "10px 0 0", color: text, fontSize: 14, lineHeight: 1.55 }}>
        {english
          ? "Have your test results, previous reports and required forms ready for the visit. You can add details below. Issuing documents depends on the medical assessment."
          : "Tené a mano tus estudios, informes previos y los formularios que te pidieron. Abajo podés agregar información, por ejemplo qué planilla necesitás. La emisión de documentación depende de la evaluación médica."}
      </p>
    </div>
  );
}
