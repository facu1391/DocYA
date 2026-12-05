import { Building2, Clock3, ClipboardList, PersonStanding } from "lucide-react";
import styles from "./vision.module.css";
import evidence from "./guard-evidence.module.css";

const risks = [
  { label: "Bajo riesgo", value: 84.5, className: evidence.low },
  { label: "Riesgo intermedio", value: 12.9, className: evidence.medium },
  { label: "Alto riesgo", value: 2.6, className: evidence.high },
];

const stats = [
  { value: "1.045.900", label: "consultas registradas en 90 días", icon: ClipboardList },
  { value: "28", label: "instituciones privadas de salud relevadas", icon: Building2 },
  { value: "101,9 min", label: "de espera promedio en el horario de 14 a 22", icon: Clock3 },
];

const percent = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 1 });

export default function GuardEvidence() {
  return (
    <section className={`${styles.section} ${evidence.section}`} aria-labelledby="guard-evidence-title">
      <div className={styles.container}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Adecra+Cedim · 2024 · Guardias privadas relevadas</p>
          <h2 id="guard-evidence-title">Más de 8 de cada 10 consultas en guardias son de bajo riesgo.</h2>
          <p>Un problema documentado por las propias instituciones sanitarias de Argentina.</p>
        </div>

        <div className={`${evidence.charts} ${styles.reveal}`}>
          <figure className={evidence.card}>
            <div className={evidence.people} aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <PersonStanding key={index} className={index < 8 ? evidence.highlight : undefined} strokeWidth={2.3} />
              ))}
            </div>
            <figcaption><strong>84,5 %</strong> de bajo riesgo en promedio</figcaption>
          </figure>

          <figure className={evidence.card} aria-labelledby="risk-distribution-title">
            <figcaption id="risk-distribution-title">Distribución de las consultas por riesgo</figcaption>
            <div className={evidence.bar} aria-hidden="true">
              {risks.map(({ label, value, className }) => (
                <span key={label} className={className} style={{ flexBasis: `${value}%` }} />
              ))}
            </div>
            <ul className={evidence.legend}>
              {risks.map(({ label, value, className }) => (
                <li key={label}>
                  <span className={className} aria-hidden="true" /> {label}
                  <strong>{percent.format(value / 100)}</strong>
                </li>
              ))}
            </ul>
          </figure>
        </div>

        <dl className={`${evidence.stats} ${styles.reveal}`}>
          {stats.map(({ value, label, icon: Icon }) => (
            <div className={evidence.card} key={label}>
              <dt><Icon size={23} aria-hidden="true" />{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className={evidence.takeaway}>
          <p>El problema no es que las personas necesiten atención médica. Es que no tienen suficientes alternativas para acceder a ella. Muchas consultas de bajo riesgo podrían atenderse mediante telemedicina, atención domiciliaria o servicios de atención primaria, reservando los recursos hospitalarios para quienes realmente los necesitan.</p>
          <p><strong>DocYa nace para cambiar esta realidad.</strong></p>
        </div>

        <p className={styles.note}>Los porcentajes de riesgo corresponden al promedio de los centros relevados que contaban con mediciones de gravedad. La atención a domicilio es adecuada para algunos casos de bajo riesgo, según evaluación profesional.</p>
        <p className={styles.note}><a href="https://comunicacion.adecra.org.ar/wp-content/uploads/2024/10/Cuadernillo-DM-IV-confecha.pdf">Leé el estudio original de Adecra+Cedim (2024, PDF)</a></p>
      </div>
    </section>
  );
}
