// Fuentes oficiales consultadas. Al revisarlas, actualizar REVIEWED_ON.
export const REVIEWED_ON = "2026-12-23";
export const REVIEWED_ON_LABEL = "23 de diciembre de 2026";

export const SOURCES = {
  caba: {
    label: "Ciudad de Buenos Aires: solicitud del CUD, requisitos y planillas",
    href: "https://buenosaires.gob.ar/tramites/solicitud-del-certificado-unico-de-discapacidad-cud",
  },
  nacion: {
    label: "Argentina.gob.ar: cómo obtener el CUD",
    href: "https://www.argentina.gob.ar/servicio/como-obtener-el-certificado-unico-de-discapacidad-cud",
  },
  consulta: {
    label: "Argentina.gob.ar: consulta personalizada de requisitos",
    href: "https://www.argentina.gob.ar/cud/consulta-requisitos",
  },
  leySimple: {
    label: "Ley simple: Certificado Único de Discapacidad",
    href: "https://www.argentina.gob.ar/justicia/derechofacil/leysimple/certificado-unico-discapacidad",
  },
  sinVencimiento: {
    label: "Resolución 1654/2024: criterios para el CUD sin vencimiento",
    href: "https://www.argentina.gob.ar/normativa/nacional/norma-402764/texto",
  },
  prorroga: {
    label: "Prórroga de los CUD con fecha de actualización en 2025",
    href: "https://www.argentina.gob.ar/noticias/se-prorrogan-los-cud-con-fecha-de-actualizacion-para-el-2025",
  },
} as const;

export type SourceKey = keyof typeof SOURCES;
