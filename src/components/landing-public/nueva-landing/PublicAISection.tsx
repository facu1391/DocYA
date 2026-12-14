"use client";

import Image from "next/image";
import WhatsAppSupport from "./WhatsAppSupport";
import styles from "./home-conversion.module.css";

/** Public FAQ entry, using the same assistant with server-side frequency limits. */
export default function PublicAISection({ onOpen }: { onOpen: () => void }) {
  return (
    <section id="docya-ia" className={`${styles.section} ${styles.aiSection}`} aria-labelledby="public-ai-heading">
      <div className={`${styles.container} ${styles.aiGrid}`}>
        <div>
          <Image src="/docya-ai-icon.png" alt="DocYa IA" width={64} height={64} className={styles.aiLogo} />
          <h2 id="public-ai-heading">¿Te sentís mal y no sabés qué hacer?</h2>
          <p className={styles.aiDescription}>Contale a DocYa IA qué te pasa. Recibí orientación inicial, conocé las opciones de atención y resolvé tus dudas.</p>
        </div>
        <div className={styles.aiAccess}>
          <button type="button" className={styles.homeButton} onClick={onOpen} aria-haspopup="dialog">Orientarme con DocYa IA</button>
          <p className={styles.small}>Gratis · Sin registro · Las 24 horas</p>
          <WhatsAppSupport />
        </div>
      </div>
    </section>
  );
}
