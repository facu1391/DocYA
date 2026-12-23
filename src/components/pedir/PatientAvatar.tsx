"use client";

import { useState } from "react";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { patientInitial, patientPhotoUrl } from "@/lib/pedir/patientPhoto";
import styles from "./PatientAvatar.module.css";

/** La inicial queda siempre de fondo: la foto se muestra encima recién cuando cargó bien. */
export default function PatientAvatar({ name, photo, label }: { name: string; photo?: string; label: string }) {
  const src = patientPhotoUrl(photo);
  const [loaded, setLoaded] = useState<string>();
  return <Link href="/pedir/perfil" className={styles.avatar} aria-label={label}>
    <span aria-hidden="true">{patientInitial(name) || <UserRound size={24} />}</span>
    {src && (
      // La foto viene de otro sitio (Google): sin optimizador ni datos de procedencia.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={src} src={src} alt="" referrerPolicy="no-referrer" data-loaded={loaded === src || undefined}
        onLoad={() => setLoaded(src)} onError={() => setLoaded(undefined)} />
    )}
  </Link>;
}
