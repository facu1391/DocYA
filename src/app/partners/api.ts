export type CareService = "medico_domicilio" | "teleconsulta";
export type Patient = { id: string; name: string; document_suffix?: string | null };

export type Consultation = {
  id: string;
  estado: string;
  creado_en: string;
  fin_atencion: string | null;
  service: CareService;
  patient_name: string;
  patient_id: string;
  motivo: string;
  direccion: string | null;
  lat: number | null;
  lng: number | null;
  clinician_name: string | null;
  referencia_externa: string | null;
  credit_state: "reserved" | "used" | "released";
  documents_available: boolean;
};

export type Portal = {
  name: string;
  prepaid: boolean;
  medico_domicilio: number;
  teleconsulta: number;
  active_searches: Consultation[];
  consultations: Consultation[];
};

export type History = { name: string; consultations: Consultation[]; next_offset: number | null };
export type PatientDirectory = { patients: Patient[]; next_offset: number | null };

export const services = { medico_domicilio: "Médico a domicilio", teleconsulta: "Teleconsulta" };

export class PortalError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function partnerApi<T = void>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api/partners/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new PortalError(data?.detail || "No pudimos completar la operación. Volvé a intentar.", response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
