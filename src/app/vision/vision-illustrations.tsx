import { Cpu, DoorOpen, Hospital, House, Stethoscope, UserRound } from "lucide-react";
import { createVisionTranslator } from "./copy";
import type { Locale } from "@/lib/i18n/context";
import styles from "./vision.module.css";

const careNodes = [
  { label: "Pacientes", icon: UserRound },
  { label: "Profesionales", icon: Stethoscope },
  { label: "Hogares", icon: House },
  { label: "Hospitales", icon: Hospital },
] as const;

export function CareNetwork({ locale }: { locale: Locale }) {
  const t = createVisionTranslator(locale);
  return (
    <figure className={styles.networkFigure} aria-label={t("DocYa conecta a través de la tecnología a pacientes y profesionales, en sus hogares y con el sistema hospitalario.")}>
      <div className={styles.network} aria-hidden="true">
        <svg viewBox="0 0 500 410" preserveAspectRatio="none" className={styles.networkLines}>
          <ellipse cx="250" cy="205" rx="182" ry="147" />
          <ellipse cx="250" cy="205" rx="138" ry="106" />
          <path d="M117 99H153Q172 99 172 118V151Q172 169 191 169H250 M383 99H347Q328 99 328 118V151Q328 169 309 169H250 M117 311H153Q172 311 172 292V259Q172 241 191 241H250 M383 311H347Q328 311 328 292V259Q328 241 309 241H250" />
          <path d="M250 64v280M60 205h380" className={styles.networkAxis} />
        </svg>
        <div className={styles.networkCenter}>
          <DoorOpen size={48} strokeWidth={1.5} />
          <strong>DocYa</strong>
          <small><Cpu size={13} />{" "}{t("Tecnología")}</small>
        </div>
        {careNodes.map(({ label, icon: Icon }) => (
          <div key={label} className={styles.networkNode}><Icon size={24} /><span>{t(label)}</span></div>
        ))}
      </div>
    </figure>
  );
}

export function WaitingRoom({ locale }: { locale: Locale }) {
  const t = createVisionTranslator(locale);
  return (
    <figure className={styles.waitFigure}>
      <svg viewBox="0 0 520 340" role="img" aria-label={t("Sala de espera de una guardia con tres pacientes sentados y un reloj en la pared.")}>
        <defs>
          <linearGradient id="vision-wait-wall" x2="0" y2="1">
            <stop stopColor="#eaf8f5" />
            <stop offset="1" stopColor="#d3ece8" />
          </linearGradient>
        </defs>
        <rect width="520" height="340" rx="24" fill="url(#vision-wait-wall)" />
        <path d="M0 263H520V316Q520 340 496 340H24Q0 340 0 316Z" fill="#bcded9" />
        <path d="M241 271h105m-186 25h265" stroke="#a6d1ca" strokeWidth="2" strokeLinecap="round" />
        <rect x="381" y="68" width="94" height="195" rx="10" fill="#90c5be" />
        <rect x="390" y="79" width="76" height="184" rx="5" fill="#cee8e4" />
        <rect x="402" y="94" width="51" height="80" rx="5" fill="#edf9f7" />
        <path d="M421 133h14m-7-7v14" stroke="#29695f" strokeWidth="4" strokeLinecap="round" />
        <path d="M441 195h11" stroke="#29695f" strokeWidth="3" strokeLinecap="round" />
        <rect x="37" y="51" width="88" height="64" rx="7" fill="#f6fdfc" stroke="#afd9d3" strokeWidth="2" />
        <path d="M48 94l15-13 10 7 14-15 26 23" fill="none" stroke="#6bbdb1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="226" cy="84" r="36" fill="#f8fffd" stroke="#4e887f" strokeWidth="3" />
        <path d="M226 61v5m0 36v5m-23-23h5m36 0h5M226 71v14l12 8" fill="none" stroke="#35655e" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="226" cy="84" r="3" fill="#35655e" />
        <path d="M65 216h281m-267 3v43m251-43v43" fill="none" stroke="#396a67" strokeWidth="7" strokeLinecap="round" />
        <rect x="66" y="169" width="272" height="39" rx="11" fill="#75afa7" />
        <path d="M154 171v33m89-33v33" stroke="#4d8e86" strokeWidth="3" />
        <g transform="translate(107 141)">
          <path d="M-13 68h37l8 53m-28-51 1 51" fill="none" stroke="#244653" strokeWidth="13" strokeLinecap="round" />
          <path d="M-1 122h12m15 0h13" stroke="#edf8f5" strokeWidth="8" strokeLinecap="round" />
          <path d="M-19 67V39c0-13 8-21 22-21s21 8 21 21v28z" fill="#257f75" />
          <circle cx="3" cy="1" r="15" fill="#bd7e62" />
          <path d="M-12 4c-6-15 9-26 23-18 5 3 8 9 6 16-8-1-15-5-18-9z" fill="#20333f" />
          <path d="M-11 43l10 14h20" fill="none" stroke="#bd7e62" strokeWidth="7" strokeLinecap="round" />
        </g>
        <g transform="translate(196 134)">
          <path d="M-12 75h35l14 52m-32-49 4 49" fill="none" stroke="#375760" strokeWidth="14" strokeLinecap="round" />
          <path d="M6 129h12m14 0h13" stroke="#163d46" strokeWidth="8" strokeLinecap="round" />
          <path d="M-20 75V47c0-15 8-24 24-24s23 10 23 24v28z" fill="#778bc1" />
          <path d="M-12 16v-15c0-12 8-18 17-18 10 0 17 7 17 18v15z" fill="#513e39" />
          <circle cx="6" cy="5" r="14" fill="#e4ab83" />
          <path d="M-7 3c0-9 6-15 12-15 8 0 13 5 15 12-9 1-15-1-18-5z" fill="#513e39" />
          <path d="M-10 57l16 8h15" fill="none" stroke="#e4ab83" strokeWidth="7" strokeLinecap="round" />
          <rect x="8" y="49" width="10" height="17" rx="2" transform="rotate(-15 13 58)" fill="#263c4c" />
        </g>
        <g transform="translate(286 150)">
          <path d="M-16 59h43l8 52m-29-49 1 49" fill="none" stroke="#435b65" strokeWidth="14" strokeLinecap="round" />
          <path d="M4 113h12m14 0h13" stroke="#f5fcfa" strokeWidth="8" strokeLinecap="round" />
          <path d="M-20 59V32c0-15 9-23 24-23s22 8 22 23v27z" fill="#bd7557" />
          <circle cx="4" cy="-8" r="15" fill="#8a594b" />
          <path d="M-11-8c-3-11 4-18 15-18 10 0 16 8 15 17l-6-5-6 2-5-3z" fill="#233945" />
          <path d="M-10 36l12 15h20" fill="none" stroke="#8a594b" strokeWidth="7" strokeLinecap="round" />
        </g>
        <path d="M48 237c-1-13-16-23-20-37 16 6 23 14 25 27-1-19 4-29 13-35 1 17-4 32-8 45" fill="#458f80" />
        <path d="M40 233h23l-4 28H44Z" fill="#f3faf8" />
      </svg>
    </figure>
  );
}
