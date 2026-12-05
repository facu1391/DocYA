import Link from "next/link";
import { Activity, ArrowRight, CarFront, Clock3, Hospital, House, UserRound, UsersRound, Video } from "lucide-react";
import { translateInvestor, type InvestorLocale } from "@/lib/i18n/investors";
import styles from "./investors.module.css";

const risks = [
  { label: "Bajo", share: 0.845, tone: styles.riskLow },
  { label: "Intermedio", share: 0.129, tone: styles.riskMedium },
  { label: "Alto", share: 0.026, tone: styles.riskHigh },
];

export default function InvestorAccess({ locale }: { locale: InvestorLocale }) {
  const t = (text: string) => translateInvestor(locale, text);
  const number = new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", {
    maximumFractionDigits: 1,
  });
  const percentSuffix = locale === "es" ? "\u00a0%" : "%";

  return (
    <section id="problema" className={styles.access} aria-labelledby="investor-access-title">
      <div className={styles.container}>
        <h2 id="investor-access-title">{t("La atención que falta entre el turno y la guardia")}</h2>
        <p className={styles.accessLead}>{t("Cuando conseguir un turno lleva días, la guardia puede ser la opción más accesible.")}</p>

        <figure className={styles.accessEvidence}>
          <div className={styles.accessGrid}>
            <div className={styles.accessData}>
              <h3>{t("Tiempo de espera")}</h3>
              <div className={styles.waitStat}>
                <strong>{t("1 de cada 4")}</strong>
                <div className={styles.waitIcons} aria-hidden="true">
                  {[0, 1, 2, 3].map((position) => <UserRound key={position} />)}
                </div>
              </div>
              <p>{t("pacientes esperó más de dos horas en horarios de alta demanda.")}</p>
            </div>

            <div className={styles.accessData}>
              <h3>{t("Consultas según el riesgo")}</h3>
              <div className={styles.riskBar} aria-hidden="true">
                {risks.map(({ label, share, tone }) => (
                  <span key={label} className={tone} style={{ flexGrow: share }} />
                ))}
              </div>
              <ul className={styles.riskLegend}>
                {risks.map(({ label, share, tone }) => (
                  <li key={label}>
                    <strong>{number.format(share * 100)}{percentSuffix}</strong>
                    <span><i className={tone} aria-hidden="true" />{t(label)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <figcaption>
            {t("Relevamiento de 28 centros privados, marzo a mayo de 2024.")}{" "}
            {t("El riesgo se promedió entre los centros que midieron la gravedad.")}{" "}
            <a href="https://comunicacion.adecra.org.ar/wp-content/uploads/2024/10/Cuadernillo-DM-IV-confecha.pdf#page=3">{t("Estudio de Adecra+Cedim")}</a>
          </figcaption>
        </figure>

        <div className={styles.accessGrid}>
          <article className={styles.accessCard}>
            <h3>{t("La guardia prioriza por gravedad")}</h3>
            <p>{t("El triaje determina quién necesita atención primero.")}</p>
            <ol className={styles.triageRows}>
              <li>
                <Activity size={20} aria-hidden="true" />
                <div><strong>{t("Dificultad respiratoria grave")}</strong><small>{t("Llega después y recibe atención prioritaria.")}</small></div>
              </li>
              <li>
                <Clock3 size={20} aria-hidden="true" />
                <div><strong>{t("Dolor de garganta leve, sin signos de alarma")}</strong><small>{t("Llega primero y puede esperar horas.")}</small></div>
              </li>
            </ol>
            <ul className={styles.waitCosts}>
              <li><CarFront size={16} aria-hidden="true" />{t("Costo del traslado")}</li>
              <li><UsersRound size={16} aria-hidden="true" />{t("Posible exposición a virus en la sala de espera")}</li>
            </ul>
          </article>

          <article className={`${styles.accessCard} ${styles.accessSolution}`}>
            <h3>{t("DocYa lleva la consulta a casa")}</h3>
            <p>{t("Consultas de baja complejidad con un médico matriculado, sin turno previo y según disponibilidad.")}</p>
            <ul className={styles.accessModes}>
              <li><Video size={22} aria-hidden="true" />{t("Teleconsulta")}</li>
              <li><House size={22} aria-hidden="true" />{t("Médico a domicilio")}</li>
            </ul>
            <p>{t("El médico evalúa y deriva si hace falta atención hospitalaria.")}</p>
          </article>
        </div>

        <div className={styles.accessImpact}>
          <Hospital size={24} aria-hidden="true" />
          <div>
            <h3>{t("El impacto que buscamos")}</h3>
            <p>{t("Menos traslados evitables y más capacidad en la guardia para urgencias y emergencias.")}</p>
          </div>
          <Link href="/vision" className={styles.visionLink}>{t("Conocé nuestra visión")} <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
