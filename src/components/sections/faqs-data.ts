export type FAQ = { q: string; a: string };

/** Lo que preguntan los pacientes. El precio llega de la tarifa vigente; si no se pudo leer, no se inventa. */
export function patientFaqs(price: string | null): FAQ[] {
  return [
    {
      q: "¿Qué es DocYa?",
      a: "DocYa es una plataforma argentina para pedir atención médica: consultas por videollamada con un médico matriculado en todo el país, y médico o enfermería a domicilio en la Ciudad de Buenos Aires, según zona y disponibilidad. Está inscripta en el ReNaPDiS, el registro de plataformas digitales sanitarias del Ministerio de Salud de la Nación, con el ID 0259.",
    },
    {
      q: "¿Cuánto cuesta una teleconsulta y qué incluye?",
      a: `${price ? `La teleconsulta cuesta ${price}. ` : "El precio vigente está en la página de precios y siempre lo ves antes de confirmar. "}Incluye la consulta y, si el médico los indica, la receta, el certificado y las órdenes para estudios: no se pagan aparte. Los medicamentos y los estudios se pagan en la farmacia o el laboratorio.`,
    },
    {
      q: "¿Cómo pido una consulta?",
      a: "Desde la web, la app DocYa o WhatsApp. Contás el motivo, cargás tus datos, ves el precio y pagás. Cuando un médico acepta, entrás a la videollamada desde el celular o la computadora. No hace falta sacar turno.",
    },
    {
      q: "¿Necesito obra social o prepaga?",
      a: "No. La consulta es particular y se paga por única vez, sin suscripción.",
    },
    {
      q: "¿Qué pasa si ningún médico acepta la consulta?",
      a: "Gestionamos la devolución del pago. No pagás una consulta que nadie aceptó.",
    },
    {
      q: "¿Atienden de noche, fines de semana y feriados?",
      a: "Sí. Podés pedir atención las 24 horas, todos los días. El tiempo de espera depende de los médicos disponibles en ese momento.",
    },
    {
      q: "¿Me pueden dar una receta, un certificado o una orden?",
      a: "Sí, si el médico lo considera necesario después de atenderte. No son automáticos ni están garantizados por pagar la consulta. Los certificados llevan firma digital y un código QR para verificarlos.",
    },
    {
      q: "¿Dónde encuentro mis documentos?",
      a: "En Mi historial de atención, dentro de tu cuenta de DocYa. Desde ahí podés abrirlos y descargarlos.",
    },
    {
      q: "¿Puedo pedir atención para mi hijo o para otra persona?",
      a: "Sí. Para un menor, el adulto responsable tiene que estar con él durante la consulta.",
    },
    {
      q: "¿Sirve para una emergencia?",
      a: "No. Si tenés dolor fuerte en el pecho, dificultad para respirar, pérdida de conocimiento u otro síntoma grave, llamá al 107 o al 911.",
    },
  ];
}

export const professionalFaqs: FAQ[] = [
  { q: "¿Cuándo cobro?", a: "Acreditación semanal directamente en tu cuenta." },
  {
    q: "¿Puedo elegir horarios y zonas?",
    a: "Sí. Activás tu disponibilidad por franjas y por zona, y podés pausar cuando quieras.",
  },
  {
    q: "¿Qué pasa con urgencias?",
    a: "Las consultas con signos de urgencia se descartan y se recomienda comunicarse con el 911.",
  },
  {
    q: "¿Necesito monotributo?",
    a: "Sí, para facturación. Si todavía no lo tenés, podemos orientarte en el alta.",
  },
];
