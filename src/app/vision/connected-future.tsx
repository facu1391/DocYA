import { Building2, DoorOpen, HeartHandshake, Hospital, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { createVisionTranslator } from "./copy";
import type { Locale } from "@/lib/i18n/context";
import styles from "./vision.module.css";

const actors = [
  { name: "Pacientes", icon: UserRound },
  { name: "Médicos independientes", icon: Stethoscope },
  { name: "Obras sociales", icon: HeartHandshake },
  { name: "Prepagas", icon: ShieldCheck },
  { name: "Hospitales y sanatorios", icon: Hospital },
  { name: "Aseguradoras", icon: Building2 },
] as const;

const stages = [
  { title: "Atención particular", detail: "Acceso por teleconsulta o consulta a domicilio para pacientes particulares." },
  { title: "Convenios institucionales", detail: "Acuerdos con obras sociales, prepagas, aseguradoras e instituciones sanitarias." },
  { title: "Integración de coberturas", detail: "Identificar la cobertura desde DocYa y acceder a las prestaciones incluidas en el convenio." },
  { title: "Puerta de entrada al sistema", detail: "Acceder a atención de baja complejidad con DocYa, independientemente de la cobertura de cada persona." },
] as const;

export default function ConnectedFuture({ locale }: { locale: Locale }) {
  const t = createVisionTranslator(locale);
  return (
    <section className={`${styles.section} ${styles.future}`} aria-labelledby="future-title">
      <div className={styles.container}>
        <div className={styles.futureGrid}>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>{t("El futuro que queremos construir")}</p>
            <h2 id="future-title">{t("Una salud conectada")}</h2>
            <p>{t("Nuestra visión va mucho más allá de ofrecer consultas médicas particulares. Queremos que cualquier persona pueda usar DocYa con su cobertura médica y acceder a las prestaciones cubiertas por su plan sin volver a pagarlas.")}</p>
            <p>{t("Para lograrlo, buscamos establecer convenios e integraciones con obras sociales, prepagas, aseguradoras e instituciones sanitarias. Queremos convertirnos en sus aliados tecnológicos y asistenciales.")}</p>
            <p>{t("Imaginamos que, ante una consulta de baja complejidad, puedas abrir DocYa, identificar tu cobertura y acceder a una teleconsulta o a un médico a domicilio.")}</p>
          </div>
          <figure className={`${styles.ecosystem} ${styles.reveal}`}>
            <figcaption>{t("Ecosistema sanitario que queremos conectar")}</figcaption>
            <div className={styles.ecosystemMap}>
              <svg viewBox="0 0 500 360" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength="1" d="M250 180H190Q169 180 169 158V69Q169 52 147 52H92 M250 180H310Q331 180 331 158V69Q331 52 353 52H408 M92 180H408 M250 180H190Q169 180 169 202V291Q169 308 147 308H92 M250 180H310Q331 180 331 202V291Q331 308 353 308H408" />
              </svg>
              <div className={styles.ecosystemHub}><DoorOpen size={31} aria-hidden="true" /><strong>DocYa</strong></div>
              <ul>
                {actors.map(({name, icon: Icon}) => <li key={name}><Icon size={20} aria-hidden="true" /><span>{t(name)}</span></li>)}
              </ul>
            </div>
          </figure>
        </div>

        <div className={styles.futureBenefits}>
          <h3>{t("Qué buscamos lograr")}</h3>
          <ul>
            <li>{t("Facilitar el acceso a la atención médica.")}</li>
            <li>{t("Evitar gastos adicionales innecesarios para los pacientes.")}</li>
            <li>{t("Descongestionar las guardias hospitalarias.")}</li>
            <li>{t("Optimizar los costos de las obras sociales y prepagas.")}</li>
            <li>{t("Conectar a los actores del sistema sanitario en una única plataforma tecnológica.")}</li>
          </ul>
        </div>

        <div className={styles.roadmap}>
          <h3>{t("Cómo queremos llegar")}</h3>
          <ol>
            {stages.map(({title, detail}, index) => (
              <li key={title}><span className={styles.stageNumber} aria-hidden="true">{index + 1}</span><strong>{t(title)}</strong><p>{t(detail)}</p></li>
            ))}
          </ol>
          <p className={styles.note}>{t("La integración de coberturas es un objetivo futuro. El acceso a cada prestación dependerá de los convenios vigentes y las condiciones del plan.")}</p>
        </div>

        <blockquote className={styles.futureQuote}>{t("Si ya tenés cobertura médica, acceder a la salud debería ser más fácil.")}</blockquote>
      </div>
    </section>
  );
}
