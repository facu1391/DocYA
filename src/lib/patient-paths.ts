import { CUD_PATHS } from "@/lib/pedir/cudRequest";

// Páginas para pacientes: menú y pie de DocYa, no de DocYa Pro.
// Al crear una página de pacientes con otro comienzo, agregarla acá.
const PREFIXES = [
  "/medico-a-domicilio", "/medico-clinico-a-domicilio", "/medico-online", "/medico-por-whatsapp", "/pediatra-a-domicilio",
  "/teleconsulta", "/telemedicina", "/guardia-medica-online",
  "/receta-medica-online", "/orden-medica-online", "/certificado-medico", "/certificados", "/certificado-de-salud", "/faqs", "/constancia-de-atencion-medica",
  "/doctor-at-hotel-buenos-aires", "/doctor-in-buenos-aires", "/english-speaking-doctor-buenos-aires",
  "/medical-care-tourists-argentina", "/online-doctor-argentina", "/urgent-care-buenos-aires", "/pt-br/",
  "/precios", "/cobertura", "/como-funciona", "/centro-de-ayuda", "/vision",
  "/registro/paciente", "/legal/pacientes",
  ...CUD_PATHS,
];

export function isPatientPath(pathname: string) {
  return pathname === "/" || PREFIXES.some(prefix => pathname.startsWith(prefix));
}
