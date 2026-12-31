import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import GoogleRating from "@/components/google-reviews/GoogleRating";
import LandingDetails from "./LandingDetails";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "Médico a domicilio en CABA sin turno | DocYa",
  description: "Solicitá una consulta médica particular y presencial en CABA con un médico matriculado, según disponibilidad.",
  keywords: [],
  robots: { index: false, follow: true },
};

const steps = [
  ["Indicá tu dirección", "Ingresá a DocYa y elegí Médico a domicilio. Completá la dirección donde querés recibir la visita."],
  ["Confirmá el pedido", "Revisá la tarifa y las opciones de pago. DocYa busca un profesional disponible para tu zona."],
  ["Recibí al médico", "Si un profesional acepta, podés seguir el estado del pedido desde DocYa hasta la visita."],
];

export default function MedicoADomicilioAdsPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="domicilio-titulo">
        <div className={styles.wrap}>
          <div className={styles.heroGrid}>
            <div>
              <p className={styles.location}><MapPin size={18} aria-hidden /> Ciudad de Buenos Aires</p>
              <h1 id="domicilio-titulo">Médico a domicilio <span>sin turno previo</span></h1>
              <p className={styles.lead}>Pedí una consulta presencial en tu casa con un médico matriculado. La atención es particular y está sujeta a disponibilidad de profesionales.</p>
              <a href="/pedir" className={styles.button}>Solicitar un médico <ArrowRight size={19} aria-hidden /></a>
              <a href="#tarifas" className={styles.priceLink}>Ver precios</a>
              <div className={styles.googleRating}><GoogleRating /></div>
            </div>
            <video className={styles.video} controls playsInline preload="none"
              poster="/videos/docya-domicilio-ads.webp" aria-label="Video de atención médica a domicilio con DocYa">
              <source src="/videos/docya-domicilio-ads.mp4" type="video/mp4" />
              <a href="/videos/docya-domicilio-ads.mp4">Abrir el video</a>
            </video>
          </div>
          <p className={styles.emergency}>DocYa no es un servicio de emergencias. En una emergencia en CABA, llamá al SAME (107).</p>
        </div>
      </section>
      <div className={styles.wrap}>
        <div className={styles.details}>
          <LandingDetails />
          <section className={styles.card} aria-labelledby="cobertura">
            <MapPin aria-hidden />
            <h2 id="cobertura">Cobertura en CABA</h2>
            <p>Podés solicitar atención en los barrios de la Ciudad Autónoma de Buenos Aires. La disponibilidad y el tiempo de llegada dependen de tu dirección, el horario y los profesionales disponibles.</p>
            <p>No necesitás obra social ni prepaga. Pagás por consulta.</p>
          </section>
        </div>
        <section className={styles.process} aria-labelledby="como-pedir">
          <h2 id="como-pedir">Cómo pedir atención</h2>
          <ol>{steps.map(([title, description]) => (
            <li key={title}><h3>{title}</h3><p>{description}</p></li>
          ))}</ol>
          <a href="/pedir" className={styles.button}>Solicitar un médico <ArrowRight size={19} aria-hidden /></a>
          <p className={styles.credential}><BadgeCheck size={18} aria-hidden /> Atención presencial por médicos matriculados.</p>
        </section>
      </div>
    </main>
  );
}