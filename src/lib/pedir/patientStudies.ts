import { patientFetch } from "./session";

const API = process.env.NEXT_PUBLIC_API_BASE!;

export type PatientStudy = { id: string; titulo: string; tipo: "pdf" | "foto"; paginas: number; visto: boolean };
export type PatientStudies = {
  puede_subir: boolean; paciente: string; max_archivos: number; max_bytes: number;
  dias_medico: number; consentimiento: string; items: PatientStudy[];
};

/** "Análisis.pdf" → "Análisis". Las fotos del teléfono traen nombres que no dicen nada. */
export function studyTitle(name: string, type: string, position: number, photoLabel: string) {
  if (type !== "application/pdf") return `${photoLabel} ${position}`;
  return name.replace(/\.pdf$/i, "").trim() || "PDF";
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function failure(response: Response, fallback: string) {
  const data = await response.json().catch(() => null);
  return new Error(typeof data?.detail === "string" ? data.detail : fallback);
}

/** null si la función está apagada: en ese caso no se ofrece. */
export async function getPatientStudies(consultaId: string, token: string): Promise<PatientStudies | null> {
  const response = await patientFetch(`${API}/paciente/consultas/${encodeURIComponent(consultaId)}/estudios`, { headers: auth(token), cache: "no-store" });
  return response.ok ? response.json() : null;
}

/** Repetir el mismo id al reintentar evita que el estudio quede duplicado. */
export async function uploadPatientStudy(consultaId: string, token: string, study: { id: string; title: string; file: Blob; consent: string }, fallback: string) {
  const response = await patientFetch(`${API}/paciente/consultas/${encodeURIComponent(consultaId)}/estudios/${study.id}`, {
    method: "PUT",
    headers: { ...auth(token), "Content-Type": "application/octet-stream", "X-Consentimiento": study.consent, "X-Titulo": encodeURIComponent(study.title) },
    body: study.file,
  });
  if (!response.ok) throw await failure(response, fallback);
}

export async function deletePatientStudy(id: string, token: string, fallback: string) {
  const response = await patientFetch(`${API}/paciente/estudios/${id}`, { method: "DELETE", headers: auth(token) });
  if (!response.ok && response.status !== 404) throw await failure(response, fallback);
}

export async function patientStudyPage(id: string, page: number, token: string): Promise<Blob> {
  const response = await patientFetch(`${API}/paciente/estudios/${id}/paginas/${page}`, { headers: auth(token), cache: "no-store" });
  if (!response.ok) throw new Error("page");
  return response.blob();
}

/** Achica las fotos muy pesadas y pasa a JPG los formatos que el navegador sepa leer, como HEIC en iPhone. */
export async function prepareStudyFile(file: File, maxBytes: number): Promise<Blob> {
  if (file.type === "application/pdf" || (["image/jpeg", "image/png"].includes(file.type) && file.size <= maxBytes)) return file;
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 3000 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("image")), "image/jpeg", 0.88));
}
