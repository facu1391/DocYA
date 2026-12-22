import { ArrowRight, Backpack, BriefcaseMedical, ClipboardCheck, HeartPulse } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import homeStyles from "@/components/landing-public/nueva-landing/home-conversion.module.css";

const certificateTypes = [
  { icon: BriefcaseMedical, title: "Certificado laboral", description: "Para consultar por una ausencia al trabajo o una indicación de reposo. La videollamada puede servir si el médico puede evaluar el cuadro a distancia." },
  { icon: Backpack, title: "Certificado escolar", description: "Para jardín, jardín de infantes, colegio o ingreso escolar. Confirmá qué documento y formato pide la institución." },
  { icon: HeartPulse, title: "Certificado de buena salud", description: "Solicitá una evaluación presencial para que el médico valore el estado de salud y revise el formulario del establecimiento." },
  { icon: ClipboardCheck, title: "Apto físico escolar", description: "Para educación física. La aptitud requiere evaluación presencial. El médico puede pedir estudios o indicar que la evaluación continúe en un centro." },
];

export const schoolQuestions = [
  { question: "¿Qué necesito para el certificado de jardín o colegio?", answer: "Pedile a la institución el formulario o la lista de requisitos. Tené a mano los datos del estudiante y los antecedentes o estudios que te hayan pedido. El adulto responsable debe acompañar la evaluación." },
  { question: "¿Puedo hacer el apto físico escolar por videollamada?", answer: "Para evaluar aptitud para educación física corresponde una evaluación presencial. El profesional puede solicitar estudios o derivar a un centro según el caso y lo que pida la institución." },
  { question: "¿Puedo pedir un médico a domicilio en CABA para mi hijo?", answer: "Sí. Elegí atención pediátrica a domicilio e ingresá la dirección. La visita depende de la cobertura y de la disponibilidad de un profesional habilitado." },
  { question: "¿El médico siempre entrega el certificado?", answer: "Solicitás una evaluación. La emisión, las indicaciones y cualquier estudio adicional dependen del profesional. Consultá con el colegio qué formato acepta." },
];

export function SchoolCampaignPhoto({ priority = false, className = "" }: { priority?: boolean; className?: string }) {
  return (
    <figure className={className}>
      <Image src="/how/vuelta-a-clases-2027.webp" width={1200} height={800}
        sizes="(min-width: 1200px) 560px, (min-width: 768px) 46vw, 92vw"
        priority={priority} className="aspect-[3/2] w-full rounded-2xl border border-current/10 object-cover"
        alt="Imagen ilustrativa de una consulta médica infantil en casa, con un adulto acompañante" />
      <figcaption className="mt-2 text-xs text-text-muted">Imagen ilustrativa</figcaption>
    </figure>
  );
}

export function SchoolCertificateDetails({ escolar, homeHref, onRequest }: {
  escolar: boolean;
  homeHref: string;
  onRequest: () => void;
}) {
  const cards = escolar ? [...certificateTypes.slice(1), certificateTypes[0]] : certificateTypes;
  return (
    <section className={`${escolar ? "order-2" : "order-6"} space-y-5 md:col-span-2`} aria-labelledby="certificados-escolares">
      <div className="grid items-center gap-5 rounded-2xl border border-current/15 bg-current/5 p-5 sm:p-7 md:grid-cols-2">
        <div className={escolar ? "md:col-span-2" : undefined}>
          <h2 id="certificados-escolares" className="mb-3 text-2xl font-semibold">Vuelta a clases 2027</h2>
          <p className="mb-3 leading-relaxed text-text-muted">Si el jardín o el colegio pide un certificado de ingreso escolar, de buena salud o para educación física, revisá primero el formulario que te entregó la institución.</p>
          <p className="mb-5 leading-relaxed text-text-muted">En CABA podés solicitar un médico habilitado para atender pacientes pediátricos a domicilio, según cobertura y disponibilidad. La emisión queda a criterio del profesional.</p>
          <Link href={homeHref} onClick={onRequest} className={homeStyles.homeButton + " w-full sm:w-auto"}>
            Solicitar médico a domicilio en CABA <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {!escolar && <SchoolCampaignPhoto />}
      </div>
      {escolar && <p className="text-sm text-text-muted">Si es una emergencia, llamá al 107 o al 911, o acudí a una guardia.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ icon: Icon, title, description }) => (
          <li key={title} className="rounded-xl border border-current/15 p-4">
            <Icon className="mb-3 text-[var(--brand)]" size={22} aria-hidden="true" />
            <h3 className="mb-2 font-semibold">{title}</h3>
            <p className="text-sm leading-relaxed text-text-muted">{description}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 rounded-2xl border border-current/15 p-5 sm:grid-cols-2">
        <div><h3 className="mb-2 font-semibold">Por videollamada</h3><p className="text-sm leading-relaxed text-text-muted">Puede ser adecuada para orientar sobre un cuadro o evaluar una inasistencia si el profesional considera suficiente la atención a distancia.</p></div>
        <div><h3 className="mb-2 font-semibold">Con evaluación presencial</h3><p className="text-sm leading-relaxed text-text-muted">Elegí atención presencial para aptitud física escolar o cuando el formulario o el médico indiquen que hace falta un examen. Algunos casos requieren estudios adicionales.</p></div>
      </div>
    </section>
  );
}
