import { CirclePlay } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import HomeVisitVideo from "@/components/landing-public/nueva-landing/HomeVisitVideo";
import styles from "./PatientHomeDashboard.module.css";

export default function PatientServiceGuide({ service, english, dark, triggerClassName = styles.guideTrigger }: {
  service: "medico" | "teleconsulta";
  english: boolean;
  dark: boolean;
  triggerClassName?: string;
}) {
  const online = service === "teleconsulta";
  const title = online
    ? (english ? "How a video consultation works" : "Cómo funciona una teleconsulta")
    : (english ? "How a doctor home visit works" : "Cómo funciona la visita a domicilio");

  return (
    <Dialog>
      <DialogTrigger className={triggerClassName} aria-label={title}>
        <CirclePlay size={16} aria-hidden="true" />
        {english ? "See how it works" : "Ver cómo funciona"}
      </DialogTrigger>
      <DialogContent className={styles.guideDialog} style={{
        background: dark ? "#0c232b" : "#ffffff",
        color: dark ? "#e9f2f2" : "#142e35",
        borderColor: dark ? "#28414a" : "#d6e2e5",
      }}>
        <DialogTitle className={styles.guideTitle}>{title}</DialogTitle>
        <DialogDescription className="sr-only">
          {english ? "Video guide for requesting care with DocYa." : "Video guía para solicitar atención en DocYa."}
        </DialogDescription>
        {online ? (
          <video
            src="/videos/docya-teleconsulta-guia.mp4"
            poster="/videos/docya-teleconsulta-guia.webp"
            controls
            playsInline
            preload="none"
            aria-label={title}
          />
        ) : <HomeVisitVideo english={english} />}
        {online && <ol className={styles.guideSteps}>
          <li>{english ? "Request a video consultation and review the price before paying." : "Solicitá una teleconsulta y revisá el importe antes de pagar."}</li>
          <li>{english ? "When the doctor is ready, open My consultations and join the video call." : "Cuando el médico esté listo, entrá a Mis consultas y abrí la videollamada."}</li>
          <li>{english ? "Use a stable internet connection and allow camera and microphone access." : "Usá una conexión estable y permití el acceso a la cámara y al micrófono."}</li>
        </ol>}
      </DialogContent>
    </Dialog>
  );
}
