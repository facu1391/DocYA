/** Foto de la cuenta con la que ingresó el paciente. Solo se acepta una dirección https válida. */
export function patientPhotoUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function patientInitial(name: string): string {
  return (Array.from(name.trim())[0] ?? "").toLocaleUpperCase("es");
}
