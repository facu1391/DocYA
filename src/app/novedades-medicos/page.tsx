import type { Metadata } from "next";
import Image from "next/image";
import { CheckCircle2, House, Moon, Video } from "lucide-react";
import styles from "./novedades.module.css";

export const metadata: Metadata = {
  title: "Novedades para médicos | DocYa Pro",
  robots: { index: false, follow: false },
};

// Lo que se anuncia. Tiene que coincidir con Monitoreo → Configuración → Honorario fijo
// y con Monitoreo → Prioridad de teleconsultas → Beneficio por domicilios.
const DESDE = "enero de 2027";
const VENTAJA_SEGUNDOS = 5;
const HONORARIOS = [
  { label: "Domicilio de día", hours: "de 7 a 20 h", before: 32000, now: 42000, Icon: House },
  { label: "Domicilio de noche", hours: "de 20 a 7 h", before: 44000, now: 55000, Icon: Moon },
  { label: "Teleconsulta", hours: "a toda hora", before: 16000, now: 14000, Icon: Video },
];

const PREGUNTAS = [
  ["¿Cuentan los domicilios que ya hice?", "Sí. Si hiciste alguno el mes pasado, ya tenés el beneficio este mes."],
  ["¿Pasa algo si no acepto un domicilio?", "No, no hay ninguna penalización. Aceptá los que te queden bien."],
  ["Trabajo en consultorio. ¿Puedo ganarlo igual?", "Sí. Ponete disponible cuando salís. Cuenta cualquier domicilio del mes: a la tarde, a la noche o el fin de semana."],
  ["¿Y si el paciente cancela después de que acepté?", "Te cuenta igual para el beneficio. Si no lo ves sumado, escribinos."],
  ["¿Puedo seguir haciendo solo teleconsultas?", `Sí. Las seguís recibiendo como siempre. Cuando hay médicos con el beneficio libres, a ellos les llega el aviso ${VENTAJA_SEGUNDOS} segundos antes.`],
  ["¿Y si en mi zona no hay domicilios?", "Los avisos te llegan sin espera, igual que hasta ahora."],
  ["¿Qué pasa con las consultas en efectivo?", "Cobrás en el momento. La diferencia con tu honorario se descuenta de tu saldo, como hasta ahora."],
  ["¿Cuándo me pagan?", "Igual que hasta ahora, cada semana."],
  ["Tengo un acuerdo mensual con DocYa. ¿Cambia algo?", "Tu acuerdo sigue vigente. Cualquier cambio lo hablamos antes con vos."],
];

const pesos = (value: number) => `$${value.toLocaleString("es-AR")}`;

export default function Page() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <Image src="/logo-pro-light.png" alt="DocYa Pro" width={2574} height={999} priority />
          <h1>Hacer domicilios ahora te conviene más</h1>
          <p>Honorario fijo por consulta y prioridad en las teleconsultas. Desde {DESDE}.</p>
        </header>

        <section className={styles.card} aria-labelledby="honorarios">
          <h2 id="honorarios">Lo que cobrás por consulta</h2>
          <p className={styles.note}>Un monto fijo, sin porcentajes ni descuentos de comisión.</p>
          <ul className={styles.fees}>
            {HONORARIOS.map(({ label, hours, before, now, Icon }) => (
              <li key={label}>
                <Icon size={22} aria-hidden />
                <span>{label}<small>{hours} · antes {pesos(before)}</small></span>
                <strong>{pesos(now)}</strong>
              </li>
            ))}
          </ul>
          <p className={styles.note}>Un domicilio de día vale lo mismo que 3 teleconsultas.</p>
        </section>

        <section className={`${styles.card} ${styles.benefit}`} aria-labelledby="beneficio">
          <h2 id="beneficio">Tu beneficio por hacer domicilios</h2>
          <p>Con <strong>1 solo domicilio en el mes</strong> recibís las teleconsultas <strong>{VENTAJA_SEGUNDOS} segundos antes</strong> que el resto de los médicos de tu zona.</p>
          <ul>
            <li><CheckCircle2 size={19} aria-hidden /> Vale ese mes y todo el mes siguiente.</li>
            <li><CheckCircle2 size={19} aria-hidden /> Se activa solo, apenas terminás el domicilio.</li>
            <li><CheckCircle2 size={19} aria-hidden /> Ves hasta cuándo lo tenés en el inicio de DocYa Pro.</li>
          </ul>
        </section>

        <section className={styles.card} aria-labelledby="preguntas">
          <h2 id="preguntas">Preguntas frecuentes</h2>
          {PREGUNTAS.map(([question, answer]) => (
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          ))}
        </section>

        <p className={styles.footer}>Para médicos y médicas de DocYa Pro. Los honorarios de enfermería no cambian.</p>
      </div>
    </main>
  );
}
