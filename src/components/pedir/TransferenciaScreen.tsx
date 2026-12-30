"use client";

import { patientFetch } from "@/lib/pedir/session";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Clock3, Copy, Landmark, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { usePedirTheme } from "./theme";
import { TRANSFER_HOURS_ES, useTransfersAutomatic, useTransfersOpen } from "@/lib/pedir/transferHours";
import {
  leerPagoPendienteLocal,
  limpiarPagoPendiente,
  reconstruirPagoDesdeConsulta,
  solicitarConsulta,
} from "@/lib/pedir/pendingPayment";

const API = process.env.NEXT_PUBLIC_API_BASE!;

type PedirUser = { id: string; access_token?: string };
type Estado = "sin_aviso" | "pendiente" | "aprobada" | "rechazada" | "activada";

export default function TransferenciaScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const consultaId = params.get("consulta_id") ?? "";
  const tipo = params.get("tipo") ?? "medico";
  const monto = Number(params.get("monto") || 0);
  const { dark, bg, inputBg, brandBorder: border, text, muted } = usePedirTheme();
  const [user, setUser] = useState<PedirUser | null>(null);
  const [alias, setAlias] = useState("docya.sas");
  const [cvu, setCvu] = useState("0000003100049989113284");
  const [estado, setEstado] = useState<Estado>("sin_aviso");
  const [creditoDisponible, setCreditoDisponible] = useState(false);
  const [saldoCredito, setSaldoCredito] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const activando = useRef(false);
  const verificando = useTransfersOpen();
  const automatica = useTransfersAutomatic() === true;
  // Hasta saber el monto propio no se muestra ninguno: podría transferir el que no es.
  const [aTransferir, setATransferir] = useState<{ monto: number; exacto: boolean } | null>(null);
  const [otraCuenta, setOtraCuenta] = useState(false);
  const [titular, setTitular] = useState("");
  const [copiado, setCopiado] = useState("");
  const [recibida, setRecibida] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pedir_user");
      if (!raw) { router.replace("/pedir"); return; }
      setUser(JSON.parse(raw));
    } catch { router.replace("/pedir"); }
  }, [router]);

  useEffect(() => {
    patientFetch(`${API}/pagos/transferencia/datos`).then(r => r.ok ? r.json() : null).then(data => {
      if (data?.alias) setAlias(data.alias);
      if (data?.cvu) setCvu(data.cvu);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.access_token || !monto) return;
    const uri = `${API}/pagos/transferencia/credito-disponible?paciente_uuid=${encodeURIComponent(user.id)}&monto=${monto}`;
    patientFetch(uri, { headers: { Authorization: `Bearer ${user.access_token}` }, cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        setCreditoDisponible(data?.suficiente === true);
        setSaldoCredito(Number(data?.saldo || 0));
      })
      .catch(() => {});
  }, [monto, user]);

  useEffect(() => {
    if (!user?.access_token || !consultaId) return;
    let vigente = true;
    patientFetch(`${API}/pagos/transferencia/${consultaId}/monto`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
      body: JSON.stringify({ paciente_uuid: user.id }),
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (vigente) setATransferir(data?.monto ? { monto: data.monto, exacto: data.exacto === true } : { monto, exacto: false }); })
      .catch(() => { if (vigente) setATransferir({ monto, exacto: false }); });
    return () => { vigente = false; };
  }, [consultaId, monto, user]);

  const activar = useCallback(async () => {
    if (activando.current || !user) return;
    activando.current = true;
    setLoading(true);
    try {
      const local = leerPagoPendienteLocal();
      const pending = local && String(local.consulta_id) === consultaId ? local : await reconstruirPagoDesdeConsulta(consultaId, user);
      if (!pending) throw new Error("No encontramos los datos de esta solicitud. Volve a iniciarla.");
      const result = await solicitarConsulta({ ...pending, metodo_pago: "transferencia", access_token: user.access_token });
      limpiarPagoPendiente();
      router.replace(`/pedir/buscando?consulta_id=${result.consulta_id}&tipo=${tipo}&metodo=transferencia`);
    } catch (e) {
      activando.current = false;
      setLoading(false);
      setError(e instanceof Error ? e.message : "No pudimos iniciar la consulta.");
    }
  }, [consultaId, router, tipo, user]);

  const consultarEstado = useCallback(async () => {
    if (!user?.access_token || !consultaId) return;
    const res = await patientFetch(`${API}/pagos/transferencia/${consultaId}/estado?paciente_uuid=${encodeURIComponent(user.id)}`, {
      headers: { Authorization: `Bearer ${user.access_token}` }, cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    const nuevo = data.estado as Estado;
    setRecibida(data.recibida === true);
    // Al volver a la página se retoma lo ya informado; si se rechazó, puede volver a avisar.
    if (estado === "sin_aviso" && (nuevo === "sin_aviso" || nuevo === "rechazada")) return;
    setEstado(nuevo);
    if (nuevo === "aprobada") await activar();
    if (nuevo === "activada") {
      limpiarPagoPendiente();
      router.replace(`/pedir/buscando?consulta_id=${consultaId}&tipo=${tipo}&metodo=transferencia`);
    }
  }, [activar, consultaId, estado, router, tipo, user]);

  useEffect(() => {
    if (estado === "sin_aviso") void consultarEstado().catch(() => undefined);
  }, [consultarEstado, estado]);

  useEffect(() => {
    // Con un monto propio se reconoce aunque se olvide de tocar el botón.
    if (estado !== "pendiente" && !(estado === "sin_aviso" && aTransferir?.exacto)) return;
    const poll = () => { void consultarEstado().catch(e => setError(e instanceof Error ? e.message : "No pudimos consultar el estado.")); };
    const id = window.setInterval(poll, estado === "pendiente" ? 3000 : 6000);
    poll();
    return () => window.clearInterval(id);
  }, [aTransferir?.exacto, consultarEstado, estado]);

  const avisar = async () => {
    if (!user?.access_token) return;
    setLoading(true); setError("");
    try {
      const res = await patientFetch(`${API}/pagos/transferencia/avisar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
        body: JSON.stringify({ consulta_id: Number(consultaId), paciente_uuid: user.id, usar_credito: creditoDisponible, titular: otraCuenta && titular.trim() ? titular.trim() : undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "No pudimos avisar la transferencia.");
      setAlias(data.alias || alias); setCvu(data.cvu || cvu); setEstado(data.estado || "pendiente");
      if (data.estado === "aprobada") await activar();
    } catch (e) { setError(e instanceof Error ? e.message : "Error inesperado."); }
    finally { setLoading(false); }
  };

  const copiar = async (valor: string) => {
    try { await navigator.clipboard.writeText(valor); setCopiado(valor); window.setTimeout(() => setCopiado(""), 2000); } catch {}
  };
  const exacto = aTransferir?.exacto === true;
  const informada = estado === "pendiente" || estado === "aprobada" || estado === "activada";
  const ayuda = `https://wa.me/5491168700607?text=${encodeURIComponent(`Hola DocYa, transferí para mi consulta #${consultaId} y quiero saber cómo sigue.`)}`;
  const valor = aTransferir?.monto || monto;
  const dinero = valor ? `$${valor.toLocaleString("es-AR")}` : "el monto indicado";

  return (
    <main style={{ minHeight: "100vh", background: bg, color: text, padding: "36px 18px", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <Landmark size={38} color="#2dd4bf" style={{ display: "block", margin: "0 auto" }} />
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: "12px 0 6px" }}>{informada ? "Recibimos tu aviso" : creditoDisponible ? "Tenés un pago disponible" : "Pagá por transferencia"}</h1>
          <p style={{ color: muted, lineHeight: 1.5, margin: 0 }}>
            {informada
              ? <>Transferencia de <strong style={{ color: text }}>{dinero}</strong> para la consulta #{consultaId}.</>
              : creditoDisponible
              ? <>Tu saldo de <strong style={{ color: text }}>${saldoCredito.toLocaleString("es-AR")}</strong> alcanza para esta consulta. No tenés que volver a transferir.</>
              : exacto || !aTransferir
              ? "Copiá los datos, transferí desde tu banco o billetera y tocá el botón."
              : <>Transferí <strong style={{ color: text }}>{dinero}</strong> y después tocá el botón para que verifiquemos el ingreso.</>}
          </p>
        </div>

        {!creditoDisponible && !informada && <section style={{ background: inputBg, border: `1px solid ${border}`, borderRadius: 20, padding: 20 }}>
          {!aTransferir && <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}><Loader2 className="animate-spin" color="#2dd4bf" aria-label="Preparando el monto" /></div>}
          {exacto && <div style={{ marginBottom: 24, padding: 16, borderRadius: 16, border: "1.5px solid #2dd4bf", background: "rgba(45,212,191,.08)" }}>
            <div style={{ fontSize: 14, color: muted, fontWeight: 700 }}>Transferí exactamente</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <strong style={{ fontSize: 40, lineHeight: "48px", letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums" }}>{dinero}</strong>
              <button type="button" onClick={() => copiar(String(valor))} aria-label="Copiar monto" style={{ border: `1px solid ${border}`, background: "transparent", color: "#2dd4bf", borderRadius: 12, padding: 12, cursor: "pointer" }}>{copiado === String(valor) ? <Check size={18} /> : <Copy size={18} />}</button>
            </div>
            <div style={{ marginTop: 8, fontSize: 14, lineHeight: "20px", color: text }}>Este monto es único para tu consulta: así reconocemos tu pago. <strong>No lo redondees.</strong></div>
          </div>}
          {aTransferir && [{ label: "Alias", value: alias }, { label: "CVU", value: cvu }].map(item => (
            <div key={item.label} style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 12, color: muted, textTransform: "uppercase", fontWeight: 800 }}>{item.label}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 5 }}>
                <strong style={{ fontSize: 18, wordBreak: "break-all" }}>{item.value}</strong>
                <button type="button" onClick={() => copiar(item.value)} aria-label={`Copiar ${item.label}`} style={{ border: `1px solid ${border}`, background: "transparent", color: "#2dd4bf", borderRadius: 10, padding: 9, cursor: "pointer" }}>{copiado === item.value ? <Check size={17} /> : <Copy size={17} />}</button>
              </div>
            </div>
          ))}
          {exacto && <div style={{ marginBottom: 16 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 32, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={otraCuenta} onChange={e => setOtraCuenta(e.target.checked)} style={{ width: 18, height: 18, accentColor: "#00b3a6" }} />
              Transfiero desde la cuenta de otra persona
            </label>
            {otraCuenta && <input value={titular} onChange={e => setTitular(e.target.value)} maxLength={80} autoComplete="off" aria-label="Nombre del titular de la cuenta" placeholder="Nombre del titular (opcional)" style={{ width: "100%", boxSizing: "border-box", marginTop: 8, padding: "12px 16px", fontSize: 16, borderRadius: 12, border: `1px solid ${border}`, background: "transparent", color: text }} />}
          </div>}
          <div style={{ display: "flex", gap: 9, color: muted, fontSize: 13, lineHeight: 1.45 }}><ShieldCheck size={18} color="#2dd4bf" style={{ flexShrink: 0 }} />{automatica && exacto ? "Apenas se acredita, tu consulta empieza sola. A cualquier hora." : <>Verificamos cada transferencia de {TRANSFER_HOURS_ES}. {verificando ? "La consulta empieza cuando la aprobamos." : "Ahora estamos fuera de ese horario: si transferís, la verificamos cuando volvamos."}</>}</div>
        </section>}

        {estado === "sin_aviso" && <button onClick={avisar} disabled={loading || (!creditoDisponible && !aTransferir)} style={{ width: "100%", marginTop: 18, padding: 16, border: 0, borderRadius: 16, background: "#00b3a6", color: "white", fontWeight: 900, fontSize: 16, cursor: "pointer" }}>{loading ? <Loader2 className="animate-spin" size={20} /> : creditoDisponible ? "Usar pago disponible" : "Ya hice la transferencia"}</button>}
        {estado === "sin_aviso" && !creditoDisponible && <p style={{ textAlign: "center", fontSize: 14, margin: "16px 0 0" }}><Link href={`/pedir/solicitar?tipo=${tipo}`} style={{ color: muted }}>Todavía no transferí: pagar de otra forma</Link></p>}
        {estado === "pendiente" && <div style={{ marginTop: 18, padding: 18, borderRadius: 16, background: "rgba(245,158,11,.12)", color: dark ? "#fbbf24" : "#92400e", display: "flex", gap: 12, alignItems: "flex-start" }}><Clock3 size={22} style={{ flexShrink: 0 }} /><div><strong>{recibida ? "¡Tu transferencia ya llegó!" : "Estamos verificando tu transferencia"}</strong><div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 3 }}>{recibida && "La estamos confirmando. "}{exacto && !recibida && <>Tiene que ser de <strong>{dinero}</strong> exactos. {automatica && <>Si mandaste otro importe, la revisa una persona de {TRANSFER_HOURS_ES}. </>}</>}{!verificando && !automatica && <>Las verificamos de {TRANSFER_HOURS_ES}. </>}Dejá esta página abierta: cuando la aprobemos, tu consulta sigue sola. Si la cerrás, volvé a entrar a DocYa con tu cuenta. No hace falta que pagues ni pidas de nuevo.</div><a href={ayuda} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8, fontSize: 13, fontWeight: 800, color: "inherit" }}>¿Tarda? Escribinos por WhatsApp</a></div></div>}
        {estado === "rechazada" && <div style={{ marginTop: 18, padding: 18, borderRadius: 16, background: "rgba(239,68,68,.12)", color: "#f87171", display: "flex", gap: 12 }}><XCircle size={22} /><div><strong>No pudimos verificarla</strong><div style={{ fontSize: 13, marginTop: 3 }}>Revisa el importe o comunicate con soporte antes de volver a avisar.</div></div></div>}
        {(estado === "aprobada" || estado === "activada") && <div style={{ marginTop: 18, padding: 18, borderRadius: 16, background: "rgba(16,185,129,.12)", color: "#34d399", display: "flex", gap: 12 }}><Check size={22} /><strong>Transferencia aprobada. Iniciando consulta...</strong></div>}
        {loading && estado !== "sin_aviso" && <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}><Loader2 className="animate-spin" color="#2dd4bf" /></div>}
        {error && <p style={{ color: "#f87171", textAlign: "center", marginTop: 16 }}>{error}</p>}
      </div>
    </main>
  );
}
