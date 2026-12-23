# Medición de las páginas del CUD

Las cinco páginas del CUD revelan un interés vinculado a la salud. Por eso Google no recibe su dirección, su título ni sus enlaces.

La etiqueta de Google lee la dirección del documento donde corre, aunque se le configure otra. Por eso en estas páginas corre dentro de un marco vacío, `/medicion/servicio.html`, y nunca en la página (`NeutralMeasurement.tsx`). Los enlaces salientes solo informan el dominio como procedencia.

| Página | Ruta que ve GA4 |
|---|---|
| `/medico-a-domicilio-para-cud` | `/servicios/documentacion` |
| `/renovacion-cud` | `/servicios/documentacion/guia-1` |
| `/certificado-medico-para-cud` | `/servicios/documentacion/guia-2` |
| `/resumen-historia-clinica-para-cud` | `/servicios/documentacion/guia-3` |
| `/informe-medico-para-cud` | `/servicios/documentacion/guia-4` |

## Dónde se mide cada paso

| Paso | Dónde | Cómo identificarlo |
|---|---|---|
| Visitas | GA4, con consentimiento analítico | `page_view` con ruta `/servicios/documentacion…` |
| Clic en “Solicitar médico a domicilio” | GA4, con consentimiento analítico | evento `service_request_click` |
| Inicio de solicitud | Medición propia (`/analytics/patient-conversion`) | evento `started`, sin distinguir CUD |
| Solicitadas, pagadas y finalizadas | Base propia, tabla `consultas` | `motivo` empieza con `Documentación médica para CUD` |

Las pantallas de `/pedir` siguen sin cargar Google. La compra sigue la vía existente, sin eventos nuevos ni duplicados.

- **Google Ads no se carga en estas páginas.** El GCLID se guarda, con consentimiento, en la atribución propia ya existente.
- **Campañas:** no usar “cud”, “discapacidad” ni diagnósticos en UTM ni en nombres de campaña. Usar códigos, por ejemplo `dom_doc_01`.
- **Límite:** el paciente puede editar el motivo. Si borra el comienzo, esa consulta no se identifica como CUD.
- **Pendiente de backend:** distinguir el CUD en `started` exige aceptar un campo nuevo, porque el endpoint rechaza campos no previstos.
