import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Banknote, BellRing, CalendarCheck, CircleCheck, ClipboardCheck, ClipboardList, Clock,
  DoorOpen, FileCheck2, FileText, FlaskConical, Headset, House, IdCard, LogIn, MapPin, MapPinCheck, MessageCircle,
  Navigation, Pill, RotateCcw, Smartphone, Stethoscope, TriangleAlert, Video, Wallet, WifiOff, Zap, type LucideIcon,
} from "lucide-react";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import HonorariosVigentes from "./HonorariosVigentes";

const path = "/comofunciona";
const title = "Cómo funciona DocYa Pro";
const description = "Guía para profesionales de DocYa. Aprendé a atender por video o a domicilio, emitir documentos y consultar tus honorarios y pagos.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
  twitter: { card: "summary", title, description },
};

const ACCENT = "text-teal-700 dark:text-teal-300";
const TINT = "bg-teal-600/10 dark:bg-teal-300/10";

type Item = { icon: LucideIcon; title: string; text: ReactNode };

const overview: Item[] = [
  { icon: BellRing, title: "Te avisamos", text: "Llega la solicitud a tu celular." },
  { icon: CircleCheck, title: "Aceptás", text: "La toma el primero que acepta." },
  { icon: Stethoscope, title: "Atendés", text: "Por video o en el domicilio." },
  { icon: FileCheck2, title: "Emitís", text: "Receta, certificado u orden." },
  { icon: Wallet, title: "Cobrás", text: "El lunes siguiente." },
];

const topics = [
  { id: "perfil", icon: IdCard, label: "Antes de empezar" },
  { id: "solicitudes", icon: BellRing, label: "Recibir consultas" },
  { id: "teleconsulta", icon: Video, label: "Atender por video" },
  { id: "conexion", icon: WifiOff, label: "Si se corta el video" },
  { id: "domicilio", icon: House, label: "Atender a domicilio" },
  { id: "prioridad", icon: Zap, label: "Ventaja por domicilios" },
  { id: "documentos", icon: FileText, label: "Recetas y certificados" },
  { id: "ganancias", icon: CalendarCheck, label: "Cuándo cobrás" },
  { id: "honorarios", icon: Banknote, label: "Cuánto cobrás" },
];

const requirements: Item[] = [
  { icon: IdCard, title: "Cargá tus datos y tu matrícula", text: "Desde Perfil. Ahí mismo ves si falta algo." },
  { icon: MapPin, title: "Revisá tus zonas y modalidades", text: "Definen qué consultas podés recibir." },
  { icon: BadgeCheck, title: "Esperá la validación de DocYa", text: "Cuando tu cuenta está validada, ya podés tomar consultas." },
];

const requests: Item[] = [
  { icon: Smartphone, title: "Ponete disponible", text: "Se activa desde Inicio, cuando vos quieras." },
  { icon: ClipboardList, title: "Mirá la solicitud", text: "Tocá el aviso para ver el motivo y si es por video o a domicilio." },
  { icon: CircleCheck, title: "Aceptá si podés atender ya", text: "Si otro profesional la tomó antes o venció, volvé a las consultas disponibles." },
];

const video: Item[] = [
  { icon: DoorOpen, title: "Entrá a la sala", text: "Abrila desde la consulta que aceptaste." },
  { icon: Video, title: "Permití la cámara y el micrófono", text: "El celular te lo pide al entrar. Sin eso, el paciente no te ve ni te escucha." },
  { icon: MessageCircle, title: "Usá el chat si lo necesitás", text: "Con Abrir chat le escribís a ese paciente sin salir de la consulta." },
  { icon: ClipboardCheck, title: "Cerrá la consulta", text: "Terminala desde la sala y esperá a que la app confirme que quedó finalizada." },
];

const connection: Item[] = [
  { icon: RotateCcw, title: "Volvé a entrar a la misma sala", text: "Abrí la consulta activa. Revisá tu internet y los permisos de cámara y micrófono." },
  { icon: MessageCircle, title: "¿Sigue sin andar? Escribile por el chat", text: "Tocá Abrir chat y avisale cómo van a seguir. Puede funcionar aunque falle el video." },
  { icon: Smartphone, title: "¿No contesta? Probá con el WhatsApp de DocYa", text: "Si te aparece la opción, está en Contactar, dentro de la sala. Le escribís desde la app y le llega a su WhatsApp, sin mostrar tu número." },
  { icon: Headset, title: "¿No pudiste retomar? Hablá con soporte", text: "Pasanos el número de consulta y vemos juntos cómo cerrarla." },
];

const homeVisit: Item[] = [
  { icon: MapPin, title: "Mirá la dirección", text: "En la consulta aceptada están también las indicaciones para entrar." },
  { icon: Navigation, title: "Avisá que estás en camino", text: "Marcalo en la consulta, así el paciente sabe que vas." },
  { icon: MapPinCheck, title: "Confirmá tu llegada", text: "Hacelo cuando ya estés en el lugar." },
  { icon: ClipboardCheck, title: "Atendé, registrá y finalizá", text: "Todo desde la misma consulta. Si salís de la app, al volver la encontrás activa." },
];

const documents: Item[] = [
  { icon: Pill, title: "Recetas", text: "Si dice «número pendiente», todavía no está lista: esperá antes de compartirla." },
  { icon: FileCheck2, title: "Certificados", text: "Emitilos solo si corresponde a lo que evaluaste." },
  { icon: FlaskConical, title: "Órdenes", text: "Para estudios o derivaciones." },
];

const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TINT} ${ACCENT}`}>
      <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t py-10 first:border-t-0 first:pt-0 sm:py-12">
      <h2 id={`${id}-title`} className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{title}</h2>
      <p className="mb-7 mt-2 max-w-[60ch] text-text-muted">{lead}</p>
      {children}
    </section>
  );
}

/** Pasos en orden, unidos por una línea. */
function Steps({ items }: { items: Item[] }) {
  return (
    <ol>
      {items.map(({ icon, title, text }, index) => (
        <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
          {index < items.length - 1 && <span aria-hidden="true" className="absolute bottom-1 left-[21px] top-12 w-0.5 rounded bg-teal-600/20 dark:bg-teal-300/20" />}
          <IconTile icon={icon} />
          <div className="min-w-0 pt-0.5">
            <h3 className="font-semibold leading-snug"><span className={`mr-1.5 ${ACCENT}`}>{index + 1}.</span>{title}</h3>
            <p className="mt-1 max-w-[58ch] leading-relaxed text-text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Note({ icon: Icon, warning, children }: { icon: LucideIcon; warning?: boolean; children: ReactNode }) {
  return (
    <p className={`mt-7 flex gap-3 rounded-xl p-4 leading-relaxed ${warning ? "bg-amber-100 text-amber-950 dark:bg-amber-300/15 dark:text-amber-100" : TINT}`}>
      <Icon size={20} className={`mt-0.5 shrink-0 ${warning ? "" : ACCENT}`} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

const textLink = `inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4 ${ACCENT}`;

export default function ComoFuncionaProPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Profesionales", href: "/profesionales" }, { label: title, href: path }]} jsonLdId="breadcrumbs-comofunciona-pro" />
      <div id="guia-pro" className="mx-auto w-full max-w-[1200px] px-6 pb-24 pt-4">
        <header>
          <h1 className="max-w-[16ch] text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-[52ch] text-lg text-text-muted">Todo lo que necesitás saber, desde que te llega una consulta hasta que la cobrás.</p>
        </header>

        <ol aria-label="El recorrido de una consulta" className="mt-9 grid gap-6 rounded-2xl bg-[#0a272c] dark:bg-[#123d46] p-6 text-white sm:p-8 lg:grid-cols-5 lg:gap-4">
          {overview.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="relative flex items-center gap-4 lg:flex-col lg:items-start">
              {index < overview.length - 1 && <ArrowRight size={20} aria-hidden="true" className="absolute right-1 top-3.5 hidden text-teal-300/60 lg:block" />}
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-300 text-[#0a272c]"><Icon size={24} strokeWidth={1.9} aria-hidden="true" /></span>
              <div>
                <p className="text-lg font-semibold leading-tight">{title}</p>
                <p className="mt-1 text-sm leading-snug text-teal-50/80">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Temas de la guía" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="grid gap-x-3 sm:grid-cols-2 lg:grid-cols-1">
              {topics.map(({ id, icon: Icon, label }) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-medium hover:bg-teal-600/10 dark:hover:bg-teal-300/10">
                    <Icon size={18} className={`shrink-0 ${ACCENT}`} aria-hidden="true" />{label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 max-w-3xl">
            <Section id="perfil" title="Antes de empezar" lead="Tres cosas que se hacen una sola vez.">
              <Steps items={requirements} />
            </Section>

            <Section id="solicitudes" title="Recibir consultas" lead="Vos decidís cuándo estar disponible y qué consultas tomar.">
              <Steps items={requests} />
            </Section>

            <Section id="teleconsulta" title="Atender por video" lead="Después de aceptar una teleconsulta, el paciente te espera en la sala.">
              <Steps items={video} />
            </Section>

            <Section id="conexion" title="Si se corta la videollamada" lead="Pasa, y casi siempre se resuelve. Probá en este orden:">
              <Steps items={connection} />
              <Note icon={TriangleAlert} warning><strong>No la des por finalizada</strong> si no pudiste completar la atención. Primero hablá con soporte.</Note>
            </Section>

            <Section id="domicilio" title="Atender a domicilio" lead="La consulta te acompaña desde que salís hasta que terminás.">
              <Steps items={homeVisit} />
            </Section>

            <Section id="prioridad" title="Ventaja por hacer domicilios" lead="Si hacés domicilios, las teleconsultas te llegan antes que al resto.">
              <dl className="grid grid-cols-2 overflow-hidden rounded-2xl bg-[#0a272c] dark:bg-[#123d46] text-white">
                <div className="flex flex-col-reverse justify-end p-4 sm:p-7">
                  <dt className="mt-1 text-teal-50/80">antes te llega el aviso</dt>
                  <dd className="whitespace-nowrap text-xl font-bold leading-none text-teal-300 sm:text-5xl">5 segundos</dd>
                </div>
                <div className="flex flex-col-reverse justify-end border-l border-white/15 p-4 sm:p-7">
                  <dt className="mt-1 text-teal-50/80">dura la ventaja</dt>
                  <dd className="whitespace-nowrap text-xl font-bold leading-none text-teal-300 sm:text-5xl">10 días</dd>
                </div>
              </dl>
              <ul className="mt-6 space-y-4">
                {([
                  [House, "Se activa sola cuando terminás un domicilio."],
                  [RotateCcw, "Con cada domicilio nuevo, los 10 días vuelven a empezar."],
                  [Clock, "Si pasa el tiempo y hacés muchas teleconsultas sin ningún domicilio, el aviso puede llegarte hasta 15 segundos después que a otros. Al terminar un domicilio, eso se reinicia."],
                ] as [LucideIcon, string][]).map(([Icon, text]) => (
                  <li key={text} className="flex gap-3 leading-relaxed">
                    <Icon size={20} className={`mt-1 shrink-0 ${ACCENT}`} aria-hidden="true" /><span>{text}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section id="documentos" title="Recetas, certificados y órdenes" lead="Se emiten desde la consulta del paciente que atendiste.">
              <ul className="space-y-6">
                {documents.map(({ icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <IconTile icon={icon} />
                    <div className="pt-0.5"><h3 className="font-semibold">{title}</h3><p className="mt-1 leading-relaxed text-text-muted">{text}</p></div>
                  </li>
                ))}
              </ul>
              <div className="mt-8 rounded-2xl border p-5 sm:p-6">
                <h3 className="font-semibold">¿Cómo los recibe el paciente?</h3>
                <ul className="mt-3 space-y-3 text-text-muted">
                  <li className="flex gap-3"><LogIn size={20} className={`mt-0.5 shrink-0 ${ACCENT}`} aria-hidden="true" /><span><strong className="text-foreground">En la web:</strong> en Mis consultas.</span></li>
                  <li className="flex gap-3"><Smartphone size={20} className={`mt-0.5 shrink-0 ${ACCENT}`} aria-hidden="true" /><span><strong className="text-foreground">En la app:</strong> en Perfil, Mis documentos.</span></li>
                  <li className="flex gap-3"><MessageCircle size={20} className={`mt-0.5 shrink-0 ${ACCENT}`} aria-hidden="true" /><span><strong className="text-foreground">Por WhatsApp:</strong> si lo autorizó, DocYa le avisa cuando están listos. También podés usar Compartir por WhatsApp, si te aparece.</span></li>
                </ul>
              </div>
            </Section>

            <Section id="ganancias" title="Cuándo cobrás" lead="Juntamos tus consultas de lunes a domingo y te transferimos el lunes siguiente.">
              <div role="img" aria-label="Las consultas de lunes a domingo se pagan el lunes siguiente" className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <div className={`flex-1 rounded-2xl p-4 ${TINT}`}>
                  <p className="mb-3 text-sm font-medium">Semana que trabajás</p>
                  <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold sm:text-sm">
                    {weekdays.map((day) => <span key={day} className="rounded-lg bg-card py-2.5 dark:bg-white/10">{day}</span>)}
                  </div>
                </div>
                <div className="flex items-center gap-4 rounded-2xl bg-[#0a272c] dark:bg-[#123d46] p-4 text-white sm:w-44 sm:flex-col sm:items-start sm:justify-between sm:gap-2">
                  <Wallet size={24} className="text-teal-300" aria-hidden="true" />
                  <p><span className="block text-lg font-bold leading-tight">Lunes</span><span className="text-sm text-teal-50/80">Te transferimos</span></p>
                </div>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <div><IconTile icon={Wallet} /><h3 className="mt-3 font-semibold">Si el paciente le pagó a DocYa</h3><p className="mt-1 leading-relaxed text-text-muted">Tu honorario entra completo en la liquidación de esa semana.</p></div>
                <div><IconTile icon={Banknote} /><h3 className="mt-3 font-semibold">Si te pagó en efectivo</h3><p className="mt-1 leading-relaxed text-text-muted">Te quedás con ese dinero. Lo que le corresponde a DocYa se descuenta en la liquidación.</p></div>
              </div>
              <p className="mt-7 max-w-[62ch] leading-relaxed text-text-muted">En Mis ganancias ves cada consulta, tus pagos y tu saldo. Si tenés modalidad híbrida, también qué teleconsultas entraron en tu cupo y cuáles se pagan como extras.</p>
              <Link className={`mt-2 ${textLink}`} href="/miganancia">Abrir Mis ganancias<ArrowRight size={18} aria-hidden="true" /></Link>
            </Section>

            <Section id="honorarios" title="Cuánto cobrás por consulta" lead="Es lo que recibís vos, con los valores de hoy. Si tenés modalidad híbrida, valen las condiciones de tu acuerdo.">
              <HonorariosVigentes />
            </Section>

            <section aria-labelledby="ayuda-pro" className="rounded-2xl bg-[#0a272c] dark:bg-[#123d46] p-6 text-white sm:p-8">
              <Headset size={28} className="text-teal-300" aria-hidden="true" />
              <h2 id="ayuda-pro" className="mt-4 text-2xl font-bold tracking-tight">¿Tenés un problema con una consulta o un pago?</h2>
              <p className="mt-2 max-w-[56ch] leading-relaxed text-teal-50/85">Escribinos con el número de consulta y lo revisamos. No mandes datos médicos del paciente por ese medio.</p>
              <Link href="/contacto" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-teal-300 px-5 font-semibold text-[#0a272c] hover:bg-teal-200">Contactar a DocYa<ArrowRight size={18} aria-hidden="true" /></Link>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
