"use client";

import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import styles from "./WhatsappAccountOrder.module.css";

/** Pide por WhatsApp con la cuenta abierta: el asistente ya sabe quién es. */
export default function WhatsappAccountOrder({ api, token, english, canOrder }: {
  api: string;
  token: string;
  english: boolean;
  canOrder: () => boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function open() {
    if (busy || !canOrder()) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(`${api}/whatsapp/pedir/cuenta?idioma=${english ? "en" : "es"}`, {
        method: "POST", headers: { Authorization: "Bearer " + token },
      });
      if (!response.ok) throw new Error("link");
      const target = new URL((await response.json()).url);
      if (target.origin !== "https://wa.me") throw new Error("url");
      window.location.assign(target.href);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.float} disabled={busy} onClick={() => void open()}>
        <FaWhatsapp size={24} aria-hidden="true" />
        <span>
          <strong>{english ? "Request on WhatsApp" : "Pedir por WhatsApp"}</strong>
          <small>{english ? "With DocYa AI, virtual assistant" : "Con DocYa IA, asistente virtual"}</small>
        </span>
      </button>
      {error && <p role="alert" className={styles.error}>{english ? "We couldn't open WhatsApp. Please try again." : "No pudimos abrir WhatsApp. Probá de nuevo."}</p>}
    </>
  );
}
