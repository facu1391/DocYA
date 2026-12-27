"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Clock3 } from "lucide-react";
import { leerPagoPendienteLocal, type PedirUser } from "@/lib/pedir/pendingPayment";
import { patientFetch } from "@/lib/pedir/session";

/** En el inicio: la transferencia informada sigue en verificación. Al aprobarse, la consulta continúa. */
export default function TransferenciaPendiente({ api, user, english, dark }: {
  api: string;
  user: PedirUser;
  english: boolean;
  dark: boolean;
}) {
  const router = useRouter();
  const [ruta, setRuta] = useState("");
  const { id, access_token: token } = user;

  useEffect(() => {
    const pago = leerPagoPendienteLocal();
    if (!token || pago?.metodo_pago !== "transferencia" || String(pago.paciente_uuid) !== String(id)) return;
    let vigente = true;
    let esperaba = false;
    const consultaId = String(pago.consulta_id);
    const revisar = async () => {
      try {
        const res = await patientFetch(`${api}/pagos/transferencia/${encodeURIComponent(consultaId)}/estado?paciente_uuid=${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
        });
        if (!res.ok || !vigente) return;
        const data = await res.json();
        if (!vigente) return;
        const query = new URLSearchParams({ consulta_id: consultaId, tipo: pago.tipo, monto: String(data.monto || "") });
        const destino = `/pedir/transferencia?${query.toString()}`;
        // Si ya estaba aprobada al entrar, el inicio la retoma por su cuenta.
        if (esperaba && data.estado === "aprobada") router.replace(destino);
        esperaba = data.estado === "pendiente";
        setRuta(esperaba ? destino : "");
      } catch { /* Se vuelve a consultar en unos segundos. */ }
    };
    void revisar();
    const timer = window.setInterval(() => void revisar(), 10000);
    return () => { vigente = false; window.clearInterval(timer); };
  }, [api, id, router, token]);

  if (!ruta) return null;
  return (
    <button type="button" onClick={() => router.push(ruta)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, textAlign: "left", margin: "0 0 14px", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(245,158,11,.4)", background: "rgba(245,158,11,.12)", color: dark ? "#fbbf24" : "#92400e", cursor: "pointer" }}>
      <Clock3 size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: "block", fontSize: 14 }}>{english ? "We're verifying your transfer" : "Estamos verificando tu transferencia"}</strong>
        <span style={{ fontSize: 12.5 }}>{english ? "You don't need to pay or request again." : "No hace falta que pagues ni pidas de nuevo."}</span>
      </span>
      <ChevronRight size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
    </button>
  );
}
