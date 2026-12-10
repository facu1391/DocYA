import Link from "next/link";
import {
  Activity, ArrowRight, BriefcaseBusiness, CalendarDays, CarFront, Clock3, Hospital,
  MapPin, ShieldCheck, Stethoscope, UserRound, UsersRound,
} from "lucide-react";
import { translateInvestor, type InvestorLocale } from "@/lib/i18n/investors";
import styles from "./investors.module.css";

const risks = [
  { label: "Bajo", share: 0.845, tone: styles.riskLow },
  { label: "Intermedio", share: 0.129, tone: styles.riskMedium },
  { label: "Alto", share: 0.026, tone: styles.riskHigh },
];

const accessOptions = [
  { label: "Turnos médicos", icon: CalendarDays, items: ["Demoras de días", "Atención programada", "Disponibilidad limitada"] },
  { label: "DocYa", icon: MapPin, items: ["Atención bajo demanda, sin turno previo", "Teleconsultas y médicos a domicilio", "Geolocalización en tiempo real"] },
  { label: "Guardias hospitalarias", icon: Hospital, items: ["Urgencias y emergencias", "Priorización por gravedad", "Posibles esperas largas para casos de bajo riesgo"] },
];

const waitingCosts = [
  { label: "Horas de espera", icon: Clock3 },
  { label: "Costo de traslados potencialmente evitables", icon: CarFront },
  { label: "Posible exposición a infecciones en salas de espera", icon: UsersRound },
  { label: "Presión sobre los recursos hospitalarios", icon: Hospital },
  { label: "Pérdida de tiempo productivo", icon: BriefcaseBusiness },
];

const opportunities = [
  { label: "Pacientes", icon: UsersRound, description: "Atención sin turno ni traslados innecesarios, cuando la condición clínica lo permite." },
  { label: "Hospitales y clínicas", icon: Hospital, description: "Potencial de reducir las consultas de baja complejidad que pueden atenderse fuera de la guardia." },
  { label: "Obras sociales y prepagas", icon: ShieldCheck, description: "Tecnología con potencial para optimizar costos asistenciales y mejorar la experiencia de sus afiliados." },
  { label: "Médicos independientes", icon: Stethoscope, description: "Oportunidades de ingresos con autonomía profesional y flexibilidad laboral." },
];

export default function InvestorAccess({ locale }: { locale: InvestorLocale }) {
  const t = (text: string) => translateInvestor(locale, text);
  const number = new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", { maximumFractionDigits: 1 });
  const percentSuffix = locale === "es" ? " %" : "%";
  const formatPercent = (share: number) => number.format(share * 100) + percentSuffix;

  return (
    <section id="problema" className={styles.access} aria-labelledby="investor-access-title">
      <div className={styles.container}>
        <h2 id="investor-access-title">{t("La atención que falta entre el turno y la guardia")}</h2>
        <p className={styles.accessLead}>{t("El sistema de salud no ofrece una alternativa suficientemente ágil y accesible para resolver consultas médicas de baja complejidad. Los pacientes terminan recurriendo a guardias hospitalarias, incluso cuando cuentan con cobertura médica.")}</p>

        <figure className={styles.accessEvidence}>
          <div className={styles.accessGrid}>
            <div className={`${styles.accessData} ${styles.accessDataPrimary}`}>
              <h3>{t("Consultas según el riesgo")}</h3>
              <strong className={styles.riskStat}>{formatPercent(risks[0].share)}</strong>
              <p>{t("de las consultas fueron clasificadas como de bajo riesgo, en promedio.")}</p>
              <div className={styles.riskBar} aria-hidden="true">
                {risks.map(({ label, share, tone }) => (
                  <span key={label} className={tone} style={{ flexGrow: share }} />
                ))}
              </div>
              <ul className={styles.riskLegend}>
                {risks.map(({ label, share, tone }) => (
                  <li key={label}><i className={tone} aria-hidden="true" />{t(label)} <strong>{formatPercent(share)}</strong></li>
                ))}
              </ul>
            </div>

            <div className={styles.accessData}>
              <h3>{t("Tiempo de espera")}</h3>
              <div className={styles.waitIcons} aria-hidden="true">
                {[0, 1, 2, 3].map((position) => <UserRound key={position} />)}
              </div>
              <strong className={styles.waitStat}>{t("1 de cada 4 pacientes")}</strong>
              <p>{t("esperó más de dos horas en horarios de alta demanda.")}</p>
            </div>
          </div>

          <figcaption>
            {t("Relevamiento de 28 centros privados, marzo a mayo de 2024.")}{" "}
            {t("El riesgo se promedió entre los centros que midieron la gravedad. La modalidad de atención depende de la evaluación profesional.")}{" "}
            <a href="https://comunicacion.adecra.org.ar/wp-content/uploads/2024/10/Cuadernillo-DM-IV-confecha.pdf#page=3">{t("Estudio de Adecra+Cedim")}</a>
          </figcaption>
        </figure>

        <div className={styles.accessGroup}>
          <h3 className={styles.accessHeading}>{t("Dónde encaja DocYa")}</h3>
          <ul className={styles.accessOptions}>
            {accessOptions.map(({ label, icon: Icon, items }) => (
              <li key={label} className={label === "DocYa" ? styles.accessOptionFocus : undefined}>
                <div className={styles.accessOptionHeading}>
                  <Icon size={22} aria-hidden="true" />
                  <h4>{t(label)}</h4>
                </div>
                <ul>
                  {items.map((item) => <li key={item}>{t(item)}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>

        <div className={`${styles.accessGroup} ${styles.accessData} ${styles.accessDataPrimary}`}>
          <h3>{t("Cobertura médica de nuestros pacientes")}</h3>
          <strong className={styles.riskStat}>{formatPercent(0.69)}</strong>
          <p>{t("de los pacientes de DocYa tienen cobertura médica. Aun con cobertura, eligen DocYa para acceder a atención sin turno previo.")}</p>
          <p>{t("Fuente: datos internos de DocYa.")}</p>
        </div>

        <div className={`${styles.accessGroup} ${styles.accessTriage}`}>
          <div>
            <h3 className={styles.accessHeading}>{t("La guardia prioriza por gravedad")}</h3>
            <p>{t("El triaje permite que la guardia cumpla su función de atender primero a quienes necesitan atención urgente.")}</p>
            <ol className={styles.triageRows}>
              <li>
                <Activity size={20} aria-hidden="true" />
                <div>
                  <strong>{t("Dificultad respiratoria grave")}</strong>
                  <small>{t("Llega después y recibe atención prioritaria.")}</small>
                </div>
              </li>
              <li>
                <Clock3 size={20} aria-hidden="true" />
                <div>
                  <strong>{t("Dolor de garganta leve, sin signos de alarma")}</strong>
                  <small>{t("Llega primero y puede esperar varias horas.")}</small>
                </div>
              </li>
            </ol>
          </div>
          <div>
            <h4>{t("El costo de recurrir a la guardia")}</h4>
            <ul className={styles.waitCosts}>
              {waitingCosts.map(({ label, icon: Icon }) => (
                <li key={label}><Icon size={17} aria-hidden="true" />{t(label)}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.accessGroup}>
          <h3 className={styles.accessHeading}>{t("Una oportunidad para transformar el acceso a la salud")}</h3>
          <ul className={styles.accessOpportunities}>
            {opportunities.map(({ label, icon: Icon, description }) => (
              <li key={label}>
                <Icon size={22} aria-hidden="true" />
                <h4>{t(label)}</h4>
                <p>{t(description)}</p>
              </li>
            ))}
          </ul>
          <p className={styles.accessMarket}>
            <strong>{t("B2C, B2B y B2B2C")}</strong>{" "}
            {t("A partir de la atención particular, DocYa puede crecer mediante acuerdos con instituciones y convenios con financiadores para atender a sus afiliados. La red de médicos independientes permite proyectar una expansión en Argentina y Latinoamérica, según la disponibilidad local y la regulación de cada mercado.")}
          </p>
        </div>

        <div className={`${styles.accessGroup} ${styles.accessVision}`}>
          <div>
            <h3 className={styles.accessHeading}>{t("Queremos ser la primera puerta de acceso al sistema de salud.")}</h3>
            <p>{t("DocYa complementa a las guardias hospitalarias con una alternativa para las consultas que pueden atenderse fuera del hospital.")}</p>
            <p>{t("Nuestra visión es integrar pacientes, médicos independientes, obras sociales y prepagas en una misma plataforma. Con futuros convenios, los afiliados podrían pedir atención bajo demanda sin un pago adicional para las prestaciones incluidas en su cobertura.")}</p>
          </div>
          <Link href={locale === "en" ? "/vision?lang=en" : "/vision"} className={styles.primary}>{t("Conocé nuestra visión")} <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
