import { SITE_URL } from "./schema";

const groups = [
  { "es-AR": "/teleconsulta-argentina", en: "/online-doctor-argentina", "pt-BR": "/pt-br/consulta-medica-online-argentina" },
  { en: "/doctor-in-buenos-aires", "pt-BR": "/pt-br/medico-em-buenos-aires" },
  { en: "/doctor-at-hotel-buenos-aires", "pt-BR": "/pt-br/medico-no-hotel-buenos-aires" },
];

export function careAlternates(path: string) {
  const group = groups.find((entry) => Object.values(entry).includes(path));
  return {
    canonical: `${SITE_URL}${path}`,
    ...(group && { languages: Object.fromEntries(Object.entries(group).map(([locale, href]) => [locale, `${SITE_URL}${href}`])) }),
  };
}
