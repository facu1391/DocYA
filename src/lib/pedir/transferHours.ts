import { useEffect, useState } from "react";
import { patientFetch } from "@/lib/pedir/session";

const API = process.env.NEXT_PUBLIC_API_BASE!;

export const TRANSFER_HOURS_ES = "lunes a viernes de 8 a 24 h y fines de semana de 10 a 24 h";
export const TRANSFER_HOURS_EN = "Monday to Friday 8 am to midnight, weekends 10 am to midnight (Argentina)";

/** Una persona verifica cada transferencia. Hora de Argentina (UTC-3 todo el año), sin importar la del dispositivo. */
export function transfersOpen(now: number = Date.now()): boolean {
  const argentina = new Date(now - 3 * 60 * 60 * 1000);
  const weekend = argentina.getUTCDay() === 0 || argentina.getUTCDay() === 6;
  return argentina.getUTCHours() >= (weekend ? 10 : 8);
}

export function useTransfersOpen(): boolean {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const update = () => setOpen(transfersOpen());
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, []);
  return open;
}

/** true si el sistema reconoce sola cada transferencia: ahí no hay horario. null mientras se averigua. */
export function useTransfersAutomatic(): boolean | null {
  const [automatic, setAutomatic] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    patientFetch(`${API}/pagos/transferencia/datos`, { cache: "no-store" })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (alive) setAutomatic(data?.automatica === true); })
      .catch(() => { if (alive) setAutomatic(false); });
    return () => { alive = false; };
  }, []);
  return automatic;
}

/** Con saldo de una transferencia ya aprobada no hay nada que verificar: sirve a cualquier hora. */
export function useTransferAvailable(patientId?: string, token?: string, amount?: number): { available: boolean; checking: boolean; automatic: boolean } {
  const automatic = useTransfersAutomatic();
  const open = useTransfersOpen() || automatic === true;
  const [credit, setCredit] = useState<boolean | null>(null);
  useEffect(() => {
    if (open || !patientId || !token || !amount) return;
    let alive = true;
    setCredit(null);
    patientFetch(`${API}/pagos/transferencia/credito-disponible?paciente_uuid=${encodeURIComponent(patientId)}&monto=${amount}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (alive) setCredit(data?.suficiente === true); })
      .catch(() => { if (alive) setCredit(false); });
    return () => { alive = false; };
  }, [open, patientId, token, amount]);
  return { available: open || credit === true, checking: !open && (credit === null || automatic === null), automatic: automatic === true };
}
