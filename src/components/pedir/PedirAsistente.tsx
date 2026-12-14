"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import { chatTelemetry, chatAuthHeaders, chatAction, chatConversationId } from "@/lib/chat-analytics";
import { ArrowLeft, Bot, Send, LoaderCircle, MessageCircle, Video, Stethoscope } from "lucide-react";
import { prepareDraft } from "@/lib/chat-draft";
import shimmer from "./TextShimmer.module.css";

type Role = "user" | "assistant";
type Message = { role: Role; content: string };
type Service = "teleconsulta" | "domicilio";

type Answer = { response?: string; emergencia?: boolean; ruta?: string; pediatria?: boolean };

// Immediate local fallback even when offline. Keep in sync with chat_orientation.ALARM.
function immediateDanger(message: string) {
  const text = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  return /no (?:puedo |puede |esta )?respira|me ahogo|se ahoga|falta (?:el |de )?aire|(?:cuesta|dificultad (?:para|al)) respirar|labios (?:azules|morados)|(?:dolor|duele|presion|opresion|aprieta).{0,30}pecho|inconsciente|no (?:responde|despierta)|convulsion|perdio (?:el conocimiento|la conciencia)|(?:debilidad|paralisis|confusion) (?:repentina|subita)|no puede hablar|sangrado abundante|no para de sangrar|quiero (?:morir|matarme)|can.t breathe|cannot breathe|chest pain|unresponsive|heavy bleeding|overdose|sobredosis/.test(text);
}

type Props = {
  apiUrl: string;
  locale: "es" | "en";
  dark: boolean;
  muted: string;
  text: string;
  border: string;
  onRequest: (service: Service, motivo: string, child: boolean) => void;
  publicChat?: {
    send: (messages: Message[]) => Promise<Answer>;
    onAction: (service: Service) => void;
    launcher: (open: () => void) => ReactNode;
  };
};

const QUICK_QUESTIONS = {
  es: ["Tengo síntomas", "Mi hijo se siente mal", "Necesito una receta o certificado", "Tengo una pregunta sobre DocYa"],
  en: ["I have symptoms", "My child feels unwell", "I need a prescription or certificate", "I have a question about DocYa"],
};

const WELCOME = {
  es: "¡Hola! Soy DocYa IA. Contame qué te pasa y te oriento sobre las opciones de atención. También puedo ayudarte con precios, cobertura y servicios. ¿Cómo te sentís hoy?",
  en: "Hi! I'm DocYa AI. Tell me what's happening and I can explain your care options. How are you feeling?",
};

export default function PedirAsistente({ apiUrl, locale, dark, muted, text, border, onRequest, publicChat }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Answer>({});
  const [share, setShare] = useState(false);
  const [price, setPrice] = useState<number>();
  const emergency = result.emergencia || result.ruta === "emergencia";
  const urgent = emergency || result.ruta === "guardia";
  const service = result.ruta === "teleconsulta" || result.ruta === "domicilio" ? result.ruta : null;
  useEffect(() => {
    if (!service || urgent) return;
    const controller = new AbortController();
    const endpoint = service === "teleconsulta" ? "teleconsulta" : "consulta-medico";
    fetch(apiUrl + "/tarifas/" + endpoint, { signal: controller.signal, cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const amount = Number(data?.monto);
        if (!controller.signal.aborted && Number.isFinite(amount) && amount > 0) setPrice(amount);
      }).catch(() => {});
    return () => controller.abort();
  }, [apiUrl, service, urgent]);
  const listRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isEnglish = locale === "en";
  const panel = dark ? "#0c222a" : "#ffffff";
  const surface = dark ? "#112d36" : "#f2f8f8";
  const bubble = dark ? "#142f38" : "#eef6f6";
  const teal = "#14b8a6";

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, open]);

  const motivoDesdeChat = () => {
    const supportTopics = /precio|cuesta|tarifa|certificado|receta|orden|documento|qr|firma|horario|turno|cardiolog|especialidad|cómo funciona|como funciona|how does|price|document/i;
    const healthTerms = /dolor|duele|fiebre|tos|mareo|v[oó]mit|n[aá]use|diarrea|sangrad|respir|garganta|cabeza|pecho|espalda|est[oó]mago|abdomen|alergia|herida|malestar|s[ií]ntoma|me siento|me pasa|cough|fever|pain|symptom/i;
    return messages
      .filter(message => message.role === "user" && !QUICK_QUESTIONS[locale].includes(message.content) && healthTerms.test(message.content) && !supportTopics.test(message.content))
      .slice(-2)
      .map(message => message.content.trim())
      .join(". ")
      .slice(0, 400);
  };

  const send = async (rawText = input) => {
    const content = rawText.trim();
    if (!content || loading || urgent) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setShare(false);
    setPrice(undefined);
    if (immediateDanger(content)) {
      setResult({ ruta: "emergencia" });
      return;
    }
    setResult({});
    setLoading(true);
    try {
      const data = publicChat ? await publicChat.send(next.slice(-7)) : await (async () => {
      const response = await fetch(`${apiUrl}/chat-ia`, {
        method: "POST", signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json", ...chatAuthHeaders() },
        body: JSON.stringify({ orientacion: true, idioma: locale, messages: next.slice(-7), telemetry: chatTelemetry(conversationRef.current ||= chatConversationId()) }),
      });
      if (!response.ok) throw new Error("chat request failed");
      return await response.json() as Answer;
      })();
      const answer = typeof data.response === "string" && data.response.trim()
        ? data.response
        : (isEnglish ? "I couldn't prepare an answer right now. Please try again." : "No pude preparar una respuesta ahora. Intentá de nuevo.");
      setMessages([...next, { role: "assistant", content: answer }]);
      setResult(data.response?.trim() ? data : {});
    } catch {
      setMessages([...next, { role: "assistant", content: isEnglish
        ? "I couldn’t assess your message. If urgent, seek emergency care now. In Argentina call 911 or 107 where available."
        : "No pude evaluar tu mensaje. Si es urgente, acudí a una guardia ahora. En una emergencia llamá al 911 o al 107 donde esté disponible." }]);
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send();
  };

  const startRequest = (service: Service) => {
    if (publicChat) publicChat.onAction(service);
    else if (conversationRef.current) chatAction(apiUrl, conversationRef.current, service);
    setOpen(false);
    const draft = share ? motivoDesdeChat() : "";
    prepareDraft(service === "domicilio" ? "medico" : service, draft);
    onRequest(service, draft, result.pediatria === true);
  };

  return (
    <>
      {publicChat ? publicChat.launcher(() => setOpen(true)) : <button
        type="button"
        className="pedir-ai-launcher wa-card"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        style={{ width: "100%", color: text, borderColor: "rgba(20,184,166,.3)", background: dark ? "rgba(20,184,166,.10)" : "rgba(20,184,166,.08)" }}
      >
        <span className="pedir-ai-launcher-icon"><Image src="/docya-ai-icon.png" alt="" width={46} height={46} /></span>
        <span className="pedir-ai-launcher-copy">
          <strong className={`${shimmer.title}${dark ? ` ${shimmer.dark}` : ""}`}>{isEnglish ? "Get guidance from DocYa AI" : "Orientarme con DocYa IA"}</strong>
          <small style={{ color: muted }}>{isEnglish ? "Ask a question or get help requesting care" : "Contame qué te pasa y conocé tus opciones de atención"}</small>
        </span>
        <span className="pedir-ai-launcher-arrow" aria-hidden="true">›</span>
      </button>}

      {open && (
        <div className={`pedir-ai-overlay${publicChat ? " public-ai-overlay" : ""}`}>
          <section className="pedir-ai-dialog" role="dialog" aria-modal="true" aria-labelledby="pedir-ai-title" style={{ color: text, background: panel, borderColor: border }}>
            <header className="pedir-ai-header" style={{ borderColor: border }}>
              <button type="button" className="pedir-ai-back" onClick={() => setOpen(false)} aria-label={publicChat ? "Volver al inicio" : isEnglish ? "Back to request" : "Volver a pedir atención"}>
                <ArrowLeft size={22} />
              </button>
              <Image className="pedir-ai-mark" src="/docya-ai-icon.png" alt="DocYa IA" width={48} height={48} priority />
              <div className="pedir-ai-heading">
                <h2 id="pedir-ai-title">DocYa IA</h2>
                <p style={{ color: muted }}>{isEnglish ? "Online · Here to help" : "En línea · Estoy para ayudarte"}</p>
              </div>
            </header>

            <div className="pedir-ai-notice" style={{ color: muted, background: surface }}>
              <Bot size={15} color={teal} />
              <span>{isEnglish ? "General guidance only; it doesn't replace a medical professional or emergency care." : "Orientación con IA. No reemplaza al médico ni a emergencias. Evitá nombres, DNI y datos de contacto."}</span>
            </div>

            <div className="pedir-ai-messages" ref={listRef} aria-live="polite">
              <div className="pedir-ai-message assistant" style={{ background: bubble }}>{WELCOME[locale]}</div>
              {messages.map((message, index) => (
                <div key={`${index}-${message.role}`} className={`pedir-ai-message ${message.role}`} style={{ background: message.role === "user" ? teal : bubble, color: message.role === "user" ? "#fff" : text }}>
                  {message.content}
                </div>
              ))}
              {loading && <div className="pedir-ai-message assistant pedir-ai-loading" style={{ background: bubble, color: muted }}><span className="pedir-ai-dots" />{isEnglish ? "Thinking…" : "Estoy pensando…"}</div>}
            </div>

            {messages.length === 0 && (
              <div className="pedir-ai-suggestions">
                {QUICK_QUESTIONS[locale].map(question => (
                  <button type="button" key={question} onClick={() => void send(question)} disabled={loading} style={{ color: text, borderColor: border, background: surface }}>{question}</button>
                ))}
              </div>
            )}

            {result.ruta === "solicitud" && !urgent && !loading && <div className="pedir-ai-actions">
              <button type="button" onClick={() => startRequest("teleconsulta")}><Video size={17} />{isEnglish ? "Video visit" : "Teleconsulta"}</button>
              <button type="button" onClick={() => startRequest("domicilio")}><Stethoscope size={17} />{isEnglish ? "Home visit" : "Médico a domicilio"}</button>
            </div>}

            {service && !urgent && !loading && (
              <div className="pedir-ai-actions">
                {!publicChat && motivoDesdeChat() && <label style={{ width: "100%", fontSize: 13 }}>
                  <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} />{" "}
                  {isEnglish ? "Copy this excerpt to the editable request" : "Copiar este extracto al motivo de consulta editable"}
                  <small style={{ display: "block", maxHeight: "10dvh", overflow: "auto", overflowWrap: "anywhere" }}>{motivoDesdeChat()}</small>
                </label>}
                <button type="button" onClick={() => startRequest(service)}>
                  {service === "teleconsulta" ? <Video size={17} /> : <Stethoscope size={17} />}
                  {service === "teleconsulta" ? (isEnglish ? "Request video visit" : "Pedir teleconsulta") : (isEnglish ? "Request home visit" : "Pedir médico a domicilio")}
                  {result.pediatria && (isEnglish ? " · Pediatrics" : " · Pediatría")}
                  {price && " · ARS " + price.toLocaleString("es-AR")}
                </button>
              </div>
            )}

            {urgent && <div className="pedir-ai-emergency" role="alert" style={{ color: dark ? "#fecaca" : "#991b1b" }}>
              <strong>{emergency
                ? (isEnglish ? "Call emergency services now. Do not wait for DocYa." : "Llamá a emergencias ahora. No esperes una consulta de DocYa.")
                : (isEnglish ? "Go to an emergency department now." : "Acudí ahora a una guardia.")}</strong>
              <p>{isEnglish ? "In Argentina, for emergencies (107 where available)" : "En Argentina, para emergencias (107 según localidad)"}</p>
              <div style={{ display: "flex", gap: 12 }}>{["911", "107"].map(n => <a key={n} href={"tel:" + n} style={{ background: "#b91c1c", color: "white", padding: "12px 14px", borderRadius: 12, fontWeight: 700 }}>{isEnglish ? "Call " : "Llamar al "}{n}</a>)}</div>
            </div>}

            {urgent && <button type="button" style={{ color: muted, padding: 12 }} onClick={() => {
              setMessages([]);
              conversationRef.current = "";
              setResult({});
            }}>{isEnglish ? "Start a different conversation" : "Iniciar otra conversación"}</button>}
            {!urgent && <>
            <form className="pedir-ai-form" onSubmit={submit} style={{ borderColor: border, background: surface }}>
              <input
                ref={inputRef}
                value={input}
                onChange={event => setInput(event.target.value)}
                placeholder={isEnglish ? "Ask about DocYa or tell me what's going on…" : "Preguntá sobre DocYa o contame qué te pasa…"}
                aria-label={isEnglish ? "Your message" : "Tu mensaje"}
                maxLength={1200}
                disabled={loading}
              />
              <button type="submit" disabled={loading || !input.trim()} aria-label={isEnglish ? "Send message" : "Enviar mensaje"}>
                {loading ? <LoaderCircle size={19} className="pedir-ai-spin" /> : <Send size={18} />}
              </button>
            </form>

            {(!messages.length || result.ruta === "informacion") && <a className="pedir-ai-whatsapp" onClick={() => { if (!publicChat && conversationRef.current) chatAction(apiUrl, conversationRef.current, "whatsapp"); }} href="https://wa.me/5491168700607" target="_blank" rel="noreferrer" style={{ color: muted }}>
              <MessageCircle size={15} color="#25d366" />{isEnglish ? "Prefer to talk to a person? Contact us on WhatsApp" : "¿Preferís hablar con una persona? Contactanos por WhatsApp"}
            </a>}
            </>}
          </section>
        </div>
      )}
    </>
  );
}
