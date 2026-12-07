"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Clock3, RotateCcw, UserRound } from "lucide-react";
import { createVisionTranslator } from "./copy";
import type { Locale } from "@/lib/i18n/context";
import styles from "./vision.module.css";

const patients = {
  throat: { symptom: "Dolor de garganta leve", arrival: "Primera llegada", priority: "Menor urgencia", tone: styles.green },
  chest: { symptom: "Dolor torácico intenso", arrival: "Segunda llegada", priority: "Alta prioridad", tone: styles.red },
  breathing: { symptom: "Dificultad respiratoria importante", arrival: "Tercera llegada", priority: "Alta prioridad", tone: styles.orange },
} as const;

const steps = [
  { label: "Llega la primera persona", detail: "Una persona consulta por dolor de garganta leve.", order: ["throat"] },
  { label: "Llega otro paciente", detail: "La segunda persona refiere dolor torácico intenso.", order: ["throat", "chest"] },
  { label: "Ingresa una tercera persona", detail: "Presenta dificultad respiratoria importante.", order: ["throat", "chest", "breathing"] },
  { label: "El equipo asigna prioridades", detail: "Tras la evaluación, los cuadros más graves pasan primero.", order: ["chest", "breathing", "throat"] },
  { label: "La primera persona sigue esperando", detail: "Los casos de mayor gravedad ya reciben atención. La persona con dolor de garganta aún espera.", order: ["throat"] },
] as const;

export default function TriageSimulation({ locale }: { locale: Locale }) {
  const t = createVisionTranslator(locale);
  const [stepIndex, setStepIndex] = useState(0);
  const reducedMotion = useReducedMotion();
  const step = steps[stepIndex];
  const isPrioritized = stepIndex >= 3;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div className={styles.simulation}>
      <div className={styles.simHeader}>
        <h3><Clock3 size={20} aria-hidden="true" />{" "}{t("Simulación de triaje")}</h3>
        <span>{locale === "en" ? "Step" : "Paso"} {stepIndex + 1} {locale === "en" ? "of" : "de"} {steps.length}</span>
      </div>
      <div className={styles.progress} aria-hidden="true">
        {steps.map(({label}, index) => <span key={label} data-reached={index <= stepIndex} />)}
      </div>

      <div aria-live="polite" aria-atomic="true">
        <div className={styles.currentStep}>
          <p><strong>{t(step.label)}</strong></p>
          <p>{t(step.detail)}</p>
        </div>
        <p className={styles.queueLabel}>{t(isPrioritized ? "Prioridad de atención" : "Orden de llegada en este ejemplo")}</p>
        <ol className={styles.queue}>
          {step.order.map((id) => {
            const patient = patients[id];
            return (
              <motion.li key={id} layout={reducedMotion ? false : "position"} transition={{ duration: 0.36 }} className={`${styles.patient} ${patient.tone}`}>
                <span className={styles.iconBox}><UserRound size={19} aria-hidden="true" /></span>
                <span><strong>{t(patient.symptom)}</strong><small>{t(patient.arrival)}</small></span>
                <span className={styles.patientStatus}>{t(isLast ? "En espera" : isPrioritized ? patient.priority : "En la fila")}</span>
              </motion.li>
            );
          })}
        </ol>
      </div>

      <div className={styles.simActions}>
        <button type="button" className={styles.secondaryButton} aria-disabled={stepIndex === 0} onClick={() => setStepIndex((index) => Math.max(index - 1, 0))}>{t("Anterior")}</button>
        <button type="button" className={styles.primaryButton} onClick={() => setStepIndex((index) => (index + 1) % steps.length)}>
          {isLast ? <><RotateCcw size={16} aria-hidden="true" />{" "}{t("Reiniciar")}</> : t("Siguiente")}
        </button>
      </div>
      <p className={styles.note}>{t("Escenario ilustrativo. El orden entre los casos graves depende de la evaluación clínica.")}</p>
    </div>
  );
}
