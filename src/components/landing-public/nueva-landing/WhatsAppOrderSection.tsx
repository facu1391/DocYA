"use client";

import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import WhatsAppSupportButton from "@/components/fab/WhatsAppSupportButton";
import { useWhatsappAssistant, whatsappOrderLink } from "@/lib/whatsapp-assistant";
import WhatsAppSupport from "./WhatsAppSupport";
import styles from "./home-conversion.module.css";

/** Pedido por WhatsApp con el asistente. Las dudas van aparte, al equipo. */
export default function WhatsAppOrderSection({ en }: { en: boolean }) {
  const url = useWhatsappAssistant();
  const closed = url === null;
  const label = en ? "Request on WhatsApp" : "Pedir por WhatsApp";
  // Hasta conocer el número, el botón lleva a /pedir, donde también se ofrece WhatsApp.
  const link = url
    ? { href: whatsappOrderLink(url, en), target: "_blank", rel: "noopener noreferrer" }
    : { href: "/pedir" };

  return (
    <>
      <section id="pedir-por-whatsapp" className={`${styles.section} ${styles.orderSection}`} aria-labelledby="whatsapp-order-heading">
        <div className={`${styles.container} ${styles.orderGrid}`}>
          <div>
            <h2 id="whatsapp-order-heading">{en ? "Feeling unwell and not sure what to do?" : "¿Te sentís mal y no sabés qué hacer?"}</h2>
            <p className={styles.orderDescription}>{closed
              ? (en ? "Request care and speak with a doctor by video call or at home." : "Pedí atención y hablá con un médico por videollamada o en tu casa.")
              : (en ? "Send us a WhatsApp message and tell us what's wrong. We'll guide you step by step to a video call with a doctor, for you or someone in your family." : "Escribinos por WhatsApp y contanos qué te pasa. Te ayudamos paso a paso a pedir una videollamada con un médico, para vos o para alguien de tu familia.")}</p>
          </div>
          <div>
            {closed
              ? <Link className={styles.homeButton} href="/pedir">{en ? "Request care" : "Solicitar atención"}</Link>
              : <>
                <a className={styles.whatsappOrder} {...link}><FaWhatsapp size={26} aria-hidden="true" />{label}</a>
                <p className={styles.orderNote}>{en ? "DocYa AI, our virtual assistant, will reply. Your visit is with a licensed doctor." : "Te responde DocYa IA, nuestra asistente virtual. La consulta es con un médico matriculado."}</p>
                <p className={styles.small}>{en ? "Text or voice message · No account needed · 24 hours a day" : "Escribí o mandá un audio · Sin crear una cuenta · Las 24 horas"}</p>
                {!en && <p className={styles.orderNote}><Link href="/medico-por-whatsapp">Cómo pedir un médico por WhatsApp</Link></p>}
                <p className={styles.orderNote}>{en ? "Need a doctor at home? " : "¿Necesitás un médico a domicilio? "}<Link href="/pedir">{en ? "Request it on the website" : "Pedilo desde la web"}</Link></p>
              </>}
            <WhatsAppSupport english={en} />
          </div>
        </div>
      </section>
      {url ? <a className={styles.whatsappFloat} {...link}><FaWhatsapp size={26} aria-hidden="true" />{label}</a>
        : closed && <WhatsAppSupportButton english={en} />}
    </>
  );
}
