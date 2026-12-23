// Motivo "Documentación médica para CUD" sobre el flujo de médico a domicilio.
// No es una modalidad nueva: el backend recibe el mismo pedido, con el motivo
// ya escrito. La URL lleva un código neutro, nunca el motivo ni datos de salud.
const PARAM = "servicio";
const CODE = "documentacion";

export const CUD_PATHS = [
  "/medico-a-domicilio-para-cud",
  "/renovacion-cud",
  "/certificado-medico-para-cud",
  "/resumen-historia-clinica-para-cud",
  "/informe-medico-para-cud",
];

export const CUD_REQUEST_HREF = `/pedir?intencion=domicilio&${PARAM}=${CODE}`;
export const CUD_REASON = "Documentación médica para CUD";
// El profesional lo ve al inicio del motivo, antes de aceptar.
export const CUD_REASON_PREFILL = `${CUD_REASON}. `;

export function isCudRequest(params: { get(name: string): string | null } | null | undefined) {
  return params?.get(PARAM) === CODE;
}

/** Sufijo para conservar el motivo entre pantallas: ingreso, perfil, registro y filtro. */
export function cudQuery(params: { get(name: string): string | null } | null | undefined) {
  return isCudRequest(params) ? `&${PARAM}=${CODE}` : "";
}
