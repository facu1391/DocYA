import { patientFetch } from "./session";

const API = process.env.NEXT_PUBLIC_API_BASE!;

export type PatientCredentialData = {
  fullName: string;
  /** Solo dígitos, asignados por el servidor. Identifica al paciente, no da acceso. */
  patientNumber: string;
  registeredYear: number | null;
};

export function formatPatientNumber(patientNumber: string) {
  return `DY-${patientNumber}`;
}

export function parsePatientCredential(data: unknown): PatientCredentialData {
  const raw = data as { full_name?: unknown; patient_number?: unknown; registered_year?: unknown } | null;
  const fullName = typeof raw?.full_name === "string" ? raw.full_name.trim() : "";
  const patientNumber = typeof raw?.patient_number === "string" ? raw.patient_number : "";
  // Sin datos reales no hay credencial: nunca se completa con valores inventados.
  if (!fullName || !/^\d{6,}$/.test(patientNumber)) throw new Error("Credencial inválida");
  return { fullName, patientNumber, registeredYear: Number.isInteger(raw?.registered_year) ? raw!.registered_year as number : null };
}

/** Devuelve la credencial del paciente de la sesión, o null si el servidor todavía no la ofrece. */
export async function getPatientCredential(token: string): Promise<PatientCredentialData | null> {
  const res = await patientFetch(`${API}/paciente/credencial`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 404 || res.status === 503) return null;
  if (!res.ok) throw new Error("No pudimos cargar la credencial");
  return parsePatientCredential(await res.json());
}
