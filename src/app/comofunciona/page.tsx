import type { Metadata } from "next";
import Link from "next/link";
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

const sections = [
  { id: "perfil", title: "Perfil y matrícula", steps: ["Completá tus datos profesionales, cargá tu matrícula y revisá las zonas y modalidades de atención de tu perfil.", "Esperá la validación de DocYa antes de tomar consultas. En Perfil podés revisar qué información está pendiente."] },
  { id: "solicitudes", title: "Disponibilidad y solicitudes", steps: ["Marcá tu disponibilidad desde Inicio. Tocá una solicitud o su notificación para revisar el motivo, la modalidad y los datos que muestra la app.", "Aceptá cuando puedas iniciar la atención. Si otro profesional se adelantó o la solicitud venció, volvé a las consultas disponibles."] },
  { id: "domicilio", title: "Atención a domicilio", steps: ["Abrí la consulta aceptada para ver las indicaciones de acceso y la dirección. Marcá que estás en camino y confirmá tu llegada desde la consulta.", "Completá la atención, registrá lo que corresponda y finalizá desde esa misma consulta. Si salís de la pantalla, podés recuperar la atención activa al volver a la app."] },
  { id: "teleconsulta", title: "Teleconsulta y chat", steps: ["Al aceptar, abrí la sala desde la consulta y habilitá cámara y micrófono. Podés volver a la sala desde la consulta activa si se interrumpe la conexión.", "Usá Abrir chat dentro de la consulta para comunicarte con ese paciente. Cuando termines, confirmá el cierre desde la sala y esperá que la app muestre la finalización."] },
  { id: "conexion", title: "Si se corta la videollamada", steps: [
    "Volvé a la consulta activa y entrá de nuevo a la misma sala. Revisá tu conexión y los permisos de cámara y micrófono.",
    "Si sigue fallando el video, tocá Abrir chat desde la consulta para avisarle al paciente y coordinar cómo seguir. El chat, cuando está disponible, se puede abrir aunque falle el video.",
    "Si no lográs retomar la atención, contactá a soporte con el número de consulta para revisar el estado antes de darla por finalizada.",
  ] },
  { id: "prioridad", title: "Prioridad por hacer domicilios", steps: [
    "Al completar un domicilio se reinicia el contador de teleconsultas que determina la demora automática de los avisos.",
    "La demora base es de 0 segundos con hasta 5 teleconsultas completadas desde el último domicilio. Pasa a 5 segundos con 6 a 10, a 10 segundos con 11 a 20 y a 15 segundos a partir de 21. El orden de envío también puede depender de los ajustes vigentes.",
  ] },
  { id: "documentos", title: "Recetas, certificados y órdenes", steps: [
    "Emití el documento desde la consulta del paciente que atendiste si corresponde a tu evaluación. Si una receta figura con número pendiente, revisá su estado antes de compartirla como receta emitida.",
    "El paciente puede abrir y descargar sus documentos en Mis consultas desde la web, o en Perfil → Mis documentos desde la app de pacientes.",
    "Cuando el envío automático por WhatsApp está habilitado para el paciente y su número está autorizado, DocYa puede avisarle que el documento está listo. También podés usar Compartir por WhatsApp desde el documento si la opción está disponible.",
  ] },
  { id: "ganancias", title: "Pagos de los lunes y liquidaciones", steps: [
    "DocYa liquida semanalmente las atenciones de lunes a domingo y transfiere el saldo a favor del profesional el lunes siguiente, según la liquidación.",
    "En las consultas cobradas por DocYa, el honorario se incluye en la liquidación. Si el domicilio se paga en efectivo, cobrás al paciente y los cargos correspondientes se compensan en la liquidación.",
    "Desde Perfil → Mis ganancias podés revisar tus movimientos por consulta, pagos y saldo. Si tenés modalidad híbrida activa, podés ver cuáles teleconsultas entraron en el cupo y cuáles se liquidan como extras.",
  ] },
  { id: "honorarios", title: "Honorarios vigentes", steps: [] },
];

export default function ComoFuncionaProPage() {
  return (
    <>
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Profesionales", href: "/profesionales" }, { label: title, href: path }]} jsonLdId="breadcrumbs-comofunciona-pro" />
      <div className="mx-auto max-w-4xl px-6 pb-16 pt-6">
        <h1 className="hero-title mb-4">{title}</h1>
        <p className="mb-7 text-lg text-text-muted">{description}</p>
        <nav aria-label="Temas de la guía" className="mb-8 grid gap-2 sm:grid-cols-2">
          {sections.map(({ id, title }) => <a key={id} className="surface link-primary flex min-h-12 items-center rounded-xl px-4 font-semibold underline underline-offset-4" href={"#" + id}>{title}</a>)}
        </nav>
        <div className="space-y-4">
          {sections.map(({ id, title, steps }) => (
            <section key={id} id={id} className="surface scroll-mt-28 rounded-2xl p-5 sm:p-7" aria-labelledby={id + "-title"}>
              <h2 id={id + "-title"} className="section-title mb-3 text-xl">{title}</h2>
              {steps.length > 0 && <ol className="list-decimal space-y-2 pl-5 leading-relaxed text-text-muted">
                {steps.map(step => <li key={step}>{step}</li>)}
              </ol>}
              {id === "honorarios" && <>
                <p className="mb-3 text-text-muted">Importes que recibe el profesional por consulta según la modalidad y el turno, consultados en el tarifario vigente. Si tenés modalidad híbrida, aplican las condiciones de tu acuerdo.</p>
                <HonorariosVigentes />
              </>}
              {id === "ganancias" && <Link className="link-primary mt-4 inline-flex min-h-11 items-center underline underline-offset-4" href="/miganancia">Abrir Mis ganancias</Link>}
            </section>
          ))}
          <section className="surface rounded-2xl p-5 sm:p-7" aria-labelledby="ayuda-pro">
            <h2 id="ayuda-pro" className="section-title mb-2 text-xl">Ayuda con una consulta</h2>
            <p className="text-text-muted">Si una consulta o un pago requiere revisión, indicá su número al equipo de soporte. Compartí información clínica únicamente por los canales de atención habilitados.</p>
            <Link className="link-primary mt-3 inline-flex min-h-11 items-center underline underline-offset-4" href="/contacto">Contactar a DocYa</Link>
          </section>
        </div>
      </div>
    </>
  );
}

