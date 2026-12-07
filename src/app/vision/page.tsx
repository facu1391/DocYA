import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Activity, ArrowDown, AudioLines, Bed, Building2, ClipboardPlus,
  Clock3, Coins, FileCheck2, FileText, Globe2, HeartHandshake, HeartPulse,
  Hospital, Layers3, MessageCircle, Network, Route, ShieldAlert, ShieldPlus,
  Snowflake, Stethoscope, Target, Thermometer, TriangleAlert, UserRound,
  UsersRound, Video,
} from "lucide-react";
import { CareNetwork, WaitingRoom } from "./vision-illustrations";
import TriageSimulation from "./triage-simulation";
import ConnectedFuture from "./connected-future";
import GuardEvidence from "./guard-evidence";
import { createVisionTranslator } from "./copy";
import type { Locale } from "@/lib/i18n/context";
import styles from "./vision.module.css";

const socialImage = "/og/og-docya.jpg.png";
const logo = "https://res.cloudinary.com/dqsacd9ez/image/upload/v1788908618/docyanuevo_f1ukcy.png";

type PageProps = { searchParams: Promise<{ lang?: string | string[] }> };

async function pageLocale(searchParams: PageProps["searchParams"]): Promise<Locale> {
  const { lang } = await searchParams;
  return (Array.isArray(lang) ? lang[0] : lang) === "en" ? "en" : "es";
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const locale = await pageLocale(searchParams);
  const t = createVisionTranslator(locale);
  const title = t("Nuestra visión | DocYa – La primera puerta de entrada a la salud");
  const description = t("Descubrí cómo DocYa busca transformar el acceso a la salud, ofreciendo una alternativa para consultas de baja complejidad y promoviendo un uso más eficiente de las guardias hospitalarias.");
  const url = locale === "en" ? "/vision?lang=en" : "/vision";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: { "es-AR": "/vision", en: "/vision?lang=en" } },
    openGraph: {
      title, description, url, type: "website", siteName: "DocYa", locale: locale === "en" ? "en_US" : "es_AR",
      images: [{ url: socialImage, alt: "DocYa" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [socialImage], site: "@docya_ar" },
  };
}

const levels = [
  { color: "Rojo", tone: styles.red, name: "Emergencia crítica", example: "Paro cardiorrespiratorio.", icon: HeartPulse },
  { color: "Naranja", tone: styles.orange, name: "Muy urgente", example: "Dificultad respiratoria importante.", icon: Activity },
  { color: "Amarillo", tone: styles.yellow, name: "Urgente", example: "Dolor abdominal intenso.", icon: TriangleAlert },
  { color: "Verde", tone: styles.green, name: "Menor urgencia", example: "Faringitis leve sin signos de alarma.", icon: Stethoscope },
  { color: "Azul", tone: styles.blue, name: "No urgente", example: "Afecciones menores que pueden esperar.", icon: Clock3 },
] as const;

const consequences = [
  { label: "Saturación hospitalaria", icon: Hospital },
  { label: "Largas horas de espera", icon: Clock3 },
  { label: "Uso ineficiente de recursos sanitarios", icon: Layers3 },
  { label: "Mayores costos asistenciales", icon: Coins },
] as const;

const consults = [
  { label: "Dolor de garganta leve", icon: AudioLines },
  { label: "Síntomas gripales", icon: Thermometer },
  { label: "Resfriados", icon: Snowflake },
  { label: "Malestar gastrointestinal leve", icon: Activity },
  { label: "Dolor lumbar leve", icon: Bed },
  { label: "Consultas médicas generales", icon: Stethoscope },
  { label: "Evaluación para recetas médicas", icon: FileText },
  { label: "Evaluación para certificados médicos", icon: FileCheck2 },
  { label: "Orientación médica", icon: MessageCircle },
] as const;

const emergencies = [
  "Dolor intenso en el pecho.",
  "Dificultad respiratoria grave.",
  "Pérdida de conocimiento.",
  "Hemorragias importantes.",
  "Síntomas compatibles con un ACV, como dificultad repentina para hablar o pérdida súbita de fuerza.",
  "Traumatismos graves.",
] as const;

const careOptions = [
  { label: "Teleconsulta médica", icon: Video },
  { label: "Médico a domicilio", icon: Stethoscope },
  { label: "Evaluación profesional", icon: ClipboardPlus },
  { label: "Derivación hospitalaria cuando corresponda", icon: Route },
] as const;

const benefits = [
  { label: "Pacientes", icon: UsersRound, goals: ["Menos esperas innecesarias.", "Mayor comodidad.", "Acceso más sencillo a profesionales."] },
  { label: "Hospitales y sanatorios", icon: Building2, goals: ["Menor presión por consultas de baja complejidad.", "Más recursos disponibles para urgencias y emergencias."] },
  { label: "Obras sociales y prepagas", icon: ShieldPlus, goals: ["Potencial reducción de costos asistenciales.", "Mejores canales de atención.", "Mejor experiencia para sus afiliados."] },
  { label: "Profesionales médicos", icon: Stethoscope, goals: ["Mayor autonomía.", "Flexibilidad laboral.", "Nuevas oportunidades de atención."] },
  { label: "Sistema sanitario", icon: Globe2, goals: ["Distribución más eficiente de la demanda.", "Mejor aprovechamiento de los recursos.", "Mayor accesibilidad."] },
] as const;

export default async function VisionPage({ searchParams }: PageProps) {
  const locale = await pageLocale(searchParams);
  const t = createVisionTranslator(locale);
  return (
    <div className={styles.page} lang={locale === "en" ? "en" : "es-AR"}>
      <section className={styles.hero} aria-labelledby="vision-title">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div>
            <p className={styles.eyebrow}>{t("Nuestra visión")}</p>
            <h1 id="vision-title">{t("Estamos transformando la manera en que las personas")}{" "}<em>{t("acceden a la salud.")}</em></h1>
            <p className={styles.heroLead}>
              {t("Queremos construir un sistema de salud más eficiente, accesible e inteligente, donde cada paciente reciba la atención adecuada, en el lugar adecuado y en el momento adecuado.")}
            </p>
            <p className={styles.heroSlogan}>{t("DocYa. La primera puerta de entrada a la salud.")}</p>
            <a href="#la-espera" className={styles.primaryButton}>{t("Descubrí nuestra visión")}{" "}<ArrowDown size={17} aria-hidden="true" /></a>
          </div>
          <CareNetwork locale={locale} />
        </div>
      </section>

      <section id="la-espera" className={styles.section} aria-labelledby="waiting-title" tabIndex={-1}>
        <div className={`${styles.container} ${styles.split}`}>
          <WaitingRoom locale={locale} />
          <div className={styles.copy}>
            <h2 id="waiting-title">{t("¿Alguna vez esperaste horas en una guardia?")}</h2>
            <p>{t("¿Alguna vez fuiste a una guardia por un dolor de garganta, síntomas gripales o malestar estomacal y terminaste esperando dos, tres o incluso más horas para ser atendido?")}</p>
            <p><strong>{t("Existe una razón médica detrás de esa espera. Y probablemente nadie te la haya explicado.")}</strong></p>
            <p className={styles.waitTimes}>{t("2 horas")}{" "}<span>—</span>{" "}{t("3 horas")}{" "}<span>—</span>{" "}{t("o más")}</p>
            <p className={styles.note}>{t("Ejemplos ilustrativos de posibles esperas. Los tiempos reales varían y estas cifras no son estadísticas oficiales ni tiempos garantizados.")}</p>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.surface}`} aria-labelledby="triage-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <h2 id="triage-title">{t("Así funciona realmente una guardia hospitalaria")}</h2>
            <p>{t("Las guardias hospitalarias están diseñadas principalmente para atender urgencias y emergencias médicas. Cuando ingresás, el equipo de salud realiza una evaluación inicial llamada")}{" "}<strong>{t("triaje")}</strong>{" "}{t("para determinar la gravedad del cuadro y su prioridad de atención.")}</p>
            <p><strong>{t("La gravedad determina quién recibe atención primero, aunque haya llegado después.")}</strong></p>
          </div>
          <ol className={`${styles.levels} ${styles.reveal}`} aria-label={t("Niveles de triaje, de mayor a menor prioridad")}>
            {levels.map(({ color, tone, name, example, icon: Icon }, index) => (
              <li key={name} className={`${styles.level} ${tone}`}>
                <span className={styles.iconBox}><Icon size={23} aria-hidden="true" /></span>
                <p className={styles.priority}>{t("Prioridad")}{" "}{index + 1} · {color}</p>
                <h3>{t(name)}</h3>
                <p className={styles.example}>{t(example)}</p>
              </li>
            ))}
          </ol>
          <p className={styles.note}>{t("Representación educativa. La clasificación real depende de la evaluación clínica y del protocolo de cada institución.")}{" "}<a href="https://www.argentina.gob.ar/sites/default/files/2023/10/di-2022-668-apn-dne_hp_anexo_i.pdf#page=16">{t("Protocolo de ejemplo")}</a>.</p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="simulation-title">
        <div className={`${styles.container} ${styles.simulationGrid}`}>
          <div className={styles.copy}>
            <h2 id="simulation-title">{t("¿Por qué una persona con dolor de garganta puede esperar tanto?")}</h2>
            <p>{t("Seguí la llegada de tres pacientes y observá cómo cambia el orden de atención tras la evaluación del equipo de salud.")}</p>
            <blockquote className={styles.quote}>{t("No estás esperando porque los médicos no quieran atenderte. Estás esperando porque existen pacientes que necesitan atención antes que vos.")}</blockquote>
            <p>{t("Eso es correcto. Así debe funcionar una guardia hospitalaria.")}</p>
          </div>
          <TriageSimulation locale={locale} />
        </div>
      </section>

      <section className={`${styles.section} ${styles.surface}`} aria-labelledby="problem-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>{t("Entonces, ¿dónde está el verdadero problema?")}</p>
            <h2 id="problem-title">{t("No todos los pacientes necesitan una guardia.")}</h2>
            <p>{t("Ante la falta de alternativas de atención médica inmediata, muchas personas recurren a las guardias hospitalarias para resolver problemas de salud de baja complejidad.")}</p>
            <p>{t("Las guardias cumplen su función al priorizar los cuadros más graves. Cuando el sistema carece de una alternativa rápida y accesible para las consultas no urgentes, aumenta la presión sobre los servicios de urgencias.")}</p>
          </div>
          <ul className={styles.consequences}>
            {consequences.map(({label, icon: Icon}) => (
              <li key={label}><Icon size={23} aria-hidden="true" /><span>{t(label)}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <GuardEvidence locale={locale} />

      <section className={`${styles.section} ${styles.paradigm}`} aria-labelledby="model-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>{t("DocYa propone un cambio de paradigma")}</p>
            <h2 id="model-title">{t("Cada paciente en el nivel de atención adecuado.")}</h2>
          </div>
          <div className={`${styles.modelGrid} ${styles.reveal}`}>
            <div className={styles.currentModel}>
              <h3>{t("Modelo actual")}</h3>
              <ol className={styles.chain}>
                <li><UsersRound aria-hidden="true" /><span><b>{t("Pacientes con síntomas")}</b><small>{t("Distintos niveles de gravedad")}</small></span></li>
                <li><Hospital aria-hidden="true" /><span><b>{t("Guardia hospitalaria")}</b><small>{t("Un canal para todos")}</small></span></li>
                <li><Clock3 aria-hidden="true" /><span><b>{t("Espera según prioridad")}</b><small>{t("El equipo de salud realiza el triaje")}</small></span></li>
              </ol>
            </div>
            <div className={styles.proposedModel}>
              <h3>{t("Modelo propuesto por DocYa")}</h3>
              <div className={styles.modelStart}><UserRound size={21} aria-hidden="true" />{" "}{t("Paciente que necesita atención médica")}</div>
              <div className={styles.branches}>
                <div className={styles.routinePath}>
                  <p>{t("Baja complejidad, sin signos de alarma")}</p>
                  <ArrowDown size={18} aria-hidden="true" />
                  <strong>DocYa</strong>
                  <ul className={styles.careOptions}>
                    {careOptions.map(({label, icon: Icon}) => <li key={label}><Icon size={17} aria-hidden="true" />{t(label)}</li>)}
                  </ul>
                </div>
                <div className={styles.urgentPath}>
                  <p>{t("Urgencia grave o emergencia")}</p>
                  <ArrowDown size={18} aria-hidden="true" />
                  <strong>{t("Servicio de emergencias o guardia hospitalaria")}</strong>
                  <p>{t("Acceso directo")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="consult-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <h2 id="consult-title">{t("¿Cuándo podés utilizar DocYa?")}</h2>
            <p>{t("Para consultas de baja complejidad sin signos de alarma, podés solicitar una evaluación con un profesional de la salud.")}</p>
          </div>
          <div className={styles.consultGrid}>
            <ul className={styles.consults} aria-label={t("Motivos frecuentes de consulta")}>
              {consults.map(({label, icon: Icon}) => <li key={label}><span className={styles.iconBox}><Icon size={20} aria-hidden="true" /></span>{t(label)}</li>)}
            </ul>
            <aside className={styles.emergency} aria-labelledby="emergency-title">
              <span className={styles.iconBox}><ShieldAlert size={23} aria-hidden="true" /></span>
              <h3 id="emergency-title">{t("Cuándo buscar atención de urgencia")}</h3>
              <p>{t("Ante estos signos de alarma, llamá al servicio de emergencias de tu localidad o acudí directamente a una guardia.")}</p>
              <ul>{emergencies.map((item) => <li key={item}>{t(item)}</li>)}</ul>
              <a href="https://www.argentina.gob.ar/salud/primerosauxilios">{t("Primeros auxilios y emergencias")}</a>
            </aside>
          </div>
          <p className={styles.note}>{t("Estos ejemplos son orientativos y no reemplazan una evaluación médica. Ante signos de alarma, buscá atención urgente.")}</p>
        </div>
      </section>

      <section className={`${styles.section} ${styles.surface}`} aria-labelledby="impact-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <h2 id="impact-title">{t("Un sistema de salud más eficiente para todos")}</h2>
            <p>{t("Estos son los beneficios que DocYa busca generar como aliado del sistema sanitario.")}</p>
          </div>
          <div className={styles.benefits}>
            {benefits.map(({label, icon: Icon, goals}) => (
              <div key={label} className={styles.benefit}>
                <span className={styles.iconBox}><Icon size={22} aria-hidden="true" /></span>
                <h3>{t(label)}</h3>
                <ul>{goals.map((goal) => <li key={goal}>{t(goal)}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ConnectedFuture locale={locale} />

      <section className={styles.section} aria-labelledby="mission-title">
        <div className={styles.container}>
          <div className={styles.heading}><h2 id="mission-title">{t("Nuestra misión y nuestra visión")}</h2></div>
          <div className={styles.missionGrid}>
            <div><Target aria-hidden="true" /><h3>{t("Nuestra misión")}</h3><p>{t("Facilitar el acceso a la atención médica mediante la tecnología, conectando pacientes con profesionales de la salud de manera rápida, sencilla y accesible.")}</p></div>
            <div><Network aria-hidden="true" /><h3>{t("Nuestra visión")}</h3><p>{t("Convertir a DocYa en la primera puerta de entrada al sistema de salud para consultas de baja complejidad, transformando la manera en que las personas acceden a la atención médica y promoviendo un sistema sanitario más eficiente, accesible y sostenible.")}</p></div>
            <div><HeartHandshake aria-hidden="true" /><h3>{t("Nuestro propósito")}</h3><p>{t("Queremos que las guardias hospitalarias puedan concentrarse en su función de atender urgencias y emergencias.")}</p></div>
          </div>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="closing-title">
        <div className={styles.container}>
          <h2 id="closing-title">{t("El futuro de la salud empieza por cambiar la forma en que accedemos a ella.")}</h2>
          <p>{t("Estamos construyendo una nueva puerta de entrada al sistema de salud.")}</p>
          <div className={styles.brandLockup}>
            <Image src={logo} alt="DocYa" width={146} height={42} />
            <strong>{t("La primera puerta de entrada a la salud.")}</strong>
          </div>
          <div className={styles.actions}>
            <Link href="/pedir" className={styles.primaryButton}>{t("Solicitar atención médica")}</Link>
            <Link href={locale === "en" ? "/inversores?lang=en" : "/inversores"} className={styles.secondaryButton}>{t("Conocé nuestro proyecto")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
