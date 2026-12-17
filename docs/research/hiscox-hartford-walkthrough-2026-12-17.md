<!-- Record of the owner's browser walkthrough, 2026-12-17, kept as written.
It was produced with Claude in Chrome on the owner's computer, using made-up
data and stopping before any submission. Its 'Instrucciones para Claude Code'
section was written for that run; how it was used is in
docs/business-quote-research.md, section 0c. -->

# Mapa de cotización: Hiscox y The Hartford

Referencia para Claude Code. Observado el 17 de diciembre de 2026, navegando los cotizadores públicos con datos ficticios.

## Instrucciones para Claude Code

Usa este archivo como referencia para diseñar un cotizador propio de seguros para pequeños negocios con preguntas condicionales.

1. **Antes de programar**, revisa el repositorio y propone un plan corto: dónde va el cotizador, qué stack existente usa y qué giros entran primero. Espera aprobación.
2. **Modela las preguntas como datos, no como código.** Cada pregunta debe tener id, texto, tipo, opciones, si es obligatoria y una condición `showIf`. Así se agregan giros sin tocar la interfaz.
3. **La profesión es la primera bifurcación.** Define qué coberturas se ofrecen y qué preguntas salen.
4. **Al cambiar una respuesta**, oculta las preguntas que dependían de ella y no envíes sus valores.
5. **"Nada" en las tablas** significa que esa respuesta no abre otra pregunta en esa pantalla.
6. **No inventes ramas.** Lo que esté en "Lo que falta probar", o diga que no se probó, va como `TODO` visible. No lo completes por suposición.
7. **Separa las aseguradoras.** Las reglas de Hiscox no aplican a The Hartford ni al revés.
8. **No copies textos, logos ni diseño** de las aseguradoras. Redacta las preguntas con palabras propias.
9. **No automatices sus sitios ni calcules precios a partir de este archivo.** No contiene tarifas.
10. **Los casos de "cuándo ya no cotiza en línea"** deben terminar en una salida clara hacia un agente, no en un error.
11. **Escribe pruebas** para cada cadena condicional que implementes.

### Forma sugerida de una pregunta

```json
{
  "id": "building_wood_joists",
  "carrier": "hartford",
  "step": "details_building",
  "label": "¿El techo tiene vigas de madera?",
  "type": "yes_no",
  "required": true,
  "showIf": { "building_wood_walls": "no" },
  "status": "observed"
}
```

Usa `"status": "todo"` para las ramas sin confirmar.

## Lo esencial

La profesión es la primera bifurcación en las dos aseguradoras: cambia las preguntas y también las coberturas que se ofrecen en línea.

- **Hiscox:** recorrido con consultor (Sole Proprietor), agente de seguros (LLC) y arquitecto (Corporation), todo en Texas.
- **The Hartford:** recorrido completo con consultor y agencia de seguros. Con otros giros solo se vio la pregunta extra que abre cada uno.
- **Lectura de las tablas:** “Nada” significa que se hizo clic y no apareció otra pregunta en esa pantalla.
- **Obligatoria:** en Hiscox, todo lo que no dice “optional”. En The Hartford, lo que marcó error al dejarlo vacío o la página señala como requerido.
- **Este mapa no cubre todas las profesiones ni todos los estados.** La última sección lista lo que falta.

## Hiscox: si haces clic aquí, sale esto

El orden es ZIP → negocio → coberturas → datos básicos → ubicación → preguntas de cada cobertura → precio. Con varias coberturas, cada una agrega su propio bloque de pantallas.

### Pasos 1 a 3: negocio y coberturas

| Pregunta | Obligatoria | Si eliges… | Sale… |
| --- | --- | --- | --- |
| ZIP del negocio | Sí | Cualquiera | Define el estado |
| Profesión (buscador) | Sí | Cualquiera | Define coberturas y preguntas; ver la sección por profesión |
| Estructura: Corporation, Estate, Joint Venture, LLC, Not for profit Corp, Partnership, Sole Proprietor, Professional Association, Trust, Other | Sí | LLC o Corporation | En datos básicos: Business name y casilla para usar tu nombre |
| Estructura | Sí | Sole Proprietor | Sin Business name |
| Fecha de inicio, hasta 60 días | Sí | Del calendario | Nada |
| Coberturas | Al menos una | General Liability | Desmarca BOP |
| Coberturas | Al menos una | BOP | Desmarca General Liability |
| Coberturas | Al menos una | Sin marcar Cyber | Ventana que ofrece Cyber: Add o No Thanks |
| “Not sure what you need?” | No | Abrirlo | Quiz: servicios o asesoría, equipo, datos sensibles, edificio propio, casa u otro local, empleados, ninguno |

### Pasos 4 y 5: datos básicos y ubicación

| Pregunta | Obligatoria | Si eliges… | Sale… |
| --- | --- | --- | --- |
| Nombre, apellido, teléfono, correo | Sí | — | Se crea la cotización y se manda correo |
| Mes y año de inicio | Sí | — | Nada |
| ¿Tienes DBA o FKA? | No | Yes | Nombre DBA/FKA |
| ¿Tienes póliza vigente? (no sale si solo pides BOP) | Sí | Yes | Nada aquí; más adelante preguntan por la póliza de Cyber y, al agente y al arquitecto, por la de Professional |
| ¿Tienes póliza vigente? | Sí | No o Prefer not to answer | Nada |
| Pérdidas en 3 años (solo con WC) | Sí | 2 | Nada |
| FEIN (solo con WC) | No | — | Nada |
| Calle, ZIP, ciudad, estado, condado | Sí | Dirección no reconocida | Ventana para usarla como la escribiste o editarla |
| Suite | No | — | Nada |
| Add another location | No | Clic | Otro juego de dirección; WC solo cubre la primera |

### General Liability

Base del consultor; el agente y el arquitecto ven otra versión.

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Vendes, fabricas o distribuyes productos? | No | Nada |
| ¿Vendes, fabricas o distribuyes productos? | Yes | ¿Son solo de otros fabricantes y menos del 25% de ventas? |
| ¿Menos del 25%? | Yes | Nada |
| ¿Menos del 25%? | No | Producto, % de ingresos, uso, dónde se fabrica, quién lo fabrica, sitio web, procedimientos de recall, recalls previos |
| ¿Procedimientos de recall? | Yes | Describir |
| ¿Recalls previos? | Yes | Describir |
| ¿Diseñas, construyes, instalas, retiras o reparas? | No | Nada |
| ¿Diseñas, construyes, instalas, retiras o reparas? | Yes | Describir servicios, ¿contratista general o tradesman?, % de los servicios, sitio web si aplica |
| ¿Contratista general? | Yes o No | Nada |
| ¿Operas desde casa? | Yes o No | Nada |
| Número de dueños, nómina, empleados | Cualquier número | Nada |
| Lista de 12 servicios | Cualquiera | Nada |
| Ingresos por ubicación | Cualquier número | Siguiente bloque |

### Cyber

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| Fecha de inicio, empleados contándote, ingresos | Cualquier valor probado | Nada |
| ¿Capacitación anual de privacidad? | Yes o No | Nada |
| ¿Ya tienes póliza de Cyber? (solo si dijiste que hay póliza vigente) | Yes | ¿Fecha retroactiva de Cyber? y ¿de Media Liability? |
| ¿Fecha retroactiva de Cyber o de Media Liability? | Yes | Campo de fecha |
| ¿Fecha retroactiva de Cyber o de Media Liability? | No o no sé | Nada |

### Workers Compensation

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| Nombre del dueño, rol y nómina | Management Consultant, o Outside Salespersons and Drivers | Nada |
| ¿Usas proveedor de nómina? | Yes | Lista larga de proveedores, incluye SELF REPORTED PAYROLL |
| ¿Usas proveedor de nómina? | No | Nada |
| Al terminar | — | No da precio: pide llamar |

### Business Owners Policy

Incluye la lista de 12 servicios y las mismas preguntas de productos y construcción de General Liability.

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| 12 servicios: aeroespacial, arquitectura o ingeniería, manejo de construcción, ambiental, contratista general, adquisición de terrenos, entrenamiento policial, médico, minería, petróleo y gas, seguridad, representante de ventas | Cualquiera | Nada |
| Nómina, ingresos, empleados, pies cuadrados | — | Nada |
| ¿Operas desde casa en esta ubicación? | Yes | Esconde la pregunta del edificio |
| ¿Operas desde casa en esta ubicación? | No | ¿Eres dueño y necesitas cubrir el edificio? |
| ¿Cubrir el edificio? | Do not include | Nada |
| ¿Cubrir el edificio? | Include | ¿Varios ocupantes?, ¿administración profesional?, ¿inspección en 5 años?, año, construcción, sótano, pisos, techo, ¿alteraciones estructurales?, costo de reemplazo, intereses adicionales |
| Construcción | 6 opciones: Fire Resistive, Frame, Joisted Masonry, Masonry Non-Combustible, Modified Fire-Resistive, Non-Combustible | Nada |
| Sótano | Unfinished, Finished, None | Nada |
| Pisos | 1, 2, 3, 4 o más | Nada |
| Tipo de techo | Unas 30 opciones | Nada |
| ¿Alteraciones estructurales? | Yes | Explicar |
| Interés adicional | Agregar | Tipo (Loss Payee, Mortgage holder, Other) y dirección |
| Segundo edificio | — | En línea solo se cubre un edificio por ubicación |

### Pantalla de precio

Aquí se cambian límites y deducible, y se agregan opciones.

| Cobertura | Opciones extra |
| --- | --- |
| Professional | Contingent BI/PD, Blanket Additional Insured, Waiver of Subrogation |
| General Liability | Primary & Non-Contributory, Business Property & Equipment, Terrorism, Waiver of Subrogation, Hired/Non-Owned Auto, Blanket Additional Insured |
| Cyber | Terrorism, Media Liability |
| BOP | Crime, Terrorism, Hired/Non-Owned Auto, Blanket Additional Insured |

## Hiscox: qué cambia según la profesión

Professional Liability es casi otro cuestionario para cada profesión, y al arquitecto no le ofrecen BOP.

| Tema | Consultor | Agente de seguros | Arquitecto |
| --- | --- | --- | --- |
| Coberturas ofrecidas | GL, BOP, Professional, Cyber, WC | Se eligió GL y Professional; lista completa sin anotar | GL, Professional, Cyber, WC |
| Medidas de riesgo | Sí | No | Sí |
| Licencias al día | No | Sí | Sí |
| % más grande | Cliente | No | Proyecto |
| Póliza de Professional y fecha retroactiva | No la piden, aunque haya póliza vigente | Sí | Sí |
| Subcontratistas | No | No | Sí |
| GL: dueños, nómina, empleados | Sí | No | Sí |
| GL: pies cuadrados | No | Sí | No visto |
| GL: construcción o reparación | Sí | Sí | No |

### Professional: consultor

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Medidas de riesgo, como contratos con indemnización? | Yes o No | Nada |
| % del cliente más grande | 25% u 80% | Nada |
| 20 servicios o ninguno | Cualquiera | Nada |
| Ingresos por ubicación | Cualquier número | Siguiente bloque |

Los 20 servicios: actuarial, aeroespacial, arquitectura o ingeniería, manejo de construcción, consejería de crédito, ambiental, financiamiento o auditoría, contratista general, colocación de seguros, inversión o impuestos, adquisición de terrenos, entrenamiento policial, legal, lobby o política, médico, fusiones o valuaciones, minería, petróleo y gas, seguridad, representante de ventas.

### Professional: agente de seguros

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Licencias y certificaciones al día? | Yes, No o Not Required | Nada |
| 10 tipos de seguro: aviación, agrícola, planes HMO, liability de abogados, trucking de larga distancia, minería, MEWA, marítimo, anualidades variables o fondos, vida variable | Los marcados uno por uno\* | Nada |
| 7 servicios: actuarial, financiamiento o auditoría, inversión o impuestos, legal, lobby, médico, fusiones o valuaciones | Inversión o impuestos\* | Nada |
| 8 funciones: plan HMO, MGA, MGU, PEO, administrador de programas o TPA, intermediario de reaseguro, RRG, wholesale broker | MGA, TPA y wholesale\* | Nada |
| ¿Tienes póliza de Professional? | Yes | ¿Tienes la fecha retroactiva? |
| ¿Tienes póliza de Professional? | No | Nada |
| ¿Fecha retroactiva? | Yes | Campo de fecha |
| ¿Fecha retroactiva? | No o no sé | Nada; usan la fecha de inicio de la póliza |
| Líneas: Personal, Commercial, Life/Accident/Health, Other | Marcar una | Su campo de porcentaje |

\*De las 25 casillas se probaron 10: aviación, agrícola, planes HMO, abogados, larga distancia, anualidades variables, inversión o impuestos, MGA, TPA y wholesale.

### Professional: arquitecto

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Medidas de riesgo? | Yes o No | Nada |
| ¿Licencias y certificaciones al día? | Yes o No | Nada |
| % del proyecto más grande | 30% | Nada |
| 23 tipos de proyecto | Cualquiera | Nada |
| 15 trabajos físicos | Cualquiera | Nada |
| ¿Tienes póliza de Professional? | Yes | ¿Tienes la fecha retroactiva? |
| ¿Subcontratas servicios profesionales? | No | Nada |
| ¿Subcontratas servicios profesionales? | Yes | ¿Diseño?, ¿construcción física?, ¿otros servicios?, ¿les exiges su propio seguro? |
| ¿Subcontratas diseño?, ¿construcción?, ¿les exiges seguro? | Yes o No | Nada |
| ¿Subcontratas otros servicios? | Yes | Describir |

- **23 tipos de proyecto:** aeroespacial; juegos, albercas o parques; asbesto, plomo o moho; puentes, presas, puertos, minas, muelles o túneles; inspección de envolvente; condominios; design/build; limpieza de residuos peligrosos; cimentación o muros de contención; geotécnica; inspección de casas para compraventa; fracking; laboratorio; adquisición de terrenos; topografía; marina; mecánica; minera; nuclear; petróleo, gas o pozos; petroquímica; estructural; tanques o servicios subterráneos.
- **15 trabajos físicos:** carpintería; construcción, demolición o remodelación; entrega; electricidad; instalación o reparación de equipo; pisos; contratista general; construcción de casas; jardinería; pintura; plomería; techos; azulejo; transporte; otro mantenimiento o reparación.

### General Liability del arquitecto

Repite las dos listas y las preguntas de subcontratistas de Professional.

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Operas desde casa? | Yes o No | Nada |
| Dueños, nómina, empleados | — | No se cambió ningún valor |
| 38 casillas de las dos listas | 12 probadas | Nada |
| ¿Productos, sin contar proyectos de construcción? | Yes | Uso, qué producto es, quién lo fabrica (tú o un tercero), % de ingresos |
| ¿Subcontratas otros servicios? | Yes | Describir |

## The Hartford: si haces clic aquí, sale esto

El orden es Basics → Coverages → Details → Price. Todas las coberturas se pueden combinar y comparten una sola serie de pantallas.

### Basics: negocio y ubicación

| Pregunta | Obligatoria | Si eliges… | Sale… |
| --- | --- | --- | --- |
| Situación | Sí | Con seguro, o sin seguro | Más adelante pide año de inicio |
| Situación | Sí | Empezando el negocio | No pide año de inicio |
| Estructura: Association, Corporation, Professional Corporation, S-Corporation, Individual, Joint Venture, LLC, LLP, Partnership | Sí | Individual | DBA opcional |
| Estructura | Sí | Corporation, LLC o Partnership | Nombre registrado (obligatorio) y casilla de DBA |
| Estructura | Sí | Joint Venture | Nombre registrado, sin casilla de DBA |
| Casilla de DBA | No | Marcarla | Nombre DBA |
| Tipo de local | Sí | Condominio comercial o edificio comercial | Dirección del negocio y ¿propio o rentado? |
| Tipo de local | Sí | Residencia | Dirección de casa, sin propio o rentado |
| Calle y ZIP | Sí | — | El ZIP llena ciudad y estado |
| Suite | No | — | Nada |
| ¿Otras ubicaciones? | Sí | Yes o No | Nada en esa pantalla |

### Basics: giro y contacto

| Pregunta | Obligatoria | Si eliges… | Sale… |
| --- | --- | --- | --- |
| ¿Sin fines de lucro? | Sí | Yes o No | Nada |
| ¿Qué hace el negocio? | Sí | Un giro | Pregunta extra según el giro; ver la siguiente sección |
| ¿Servicios adicionales? | Sí | Yes o No | Nada en esa pantalla |
| Número de oficiales | Sí | Solo salió con LLC | Datos de cada miembro en WC |
| Empleados | Sí | — | Nada |
| Nombre del dueño | Sí | — | Nada |
| ¿Eres el dueño? (visto con LLC) | Sí | No | Tu nombre y apellido |
| ¿Eres el dueño? | Sí | Yes | Nada |
| Correo y teléfono | Sí | Next | Acepta llamadas y textos de marketing de The Hartford y Tivly |

### Coverages

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| Property | Activar, en edificio | Límites y datos del edificio |
| Property | Activar, en casa | Cambia a Home Based Business Property y datos de la casa |
| General Liability | Activar | Límite: 500,000, 1,000,000 o 2,000,000 |
| Professional | Activar, si el giro califica | Años de experiencia y cuestionario de Professional |
| Workers’ Compensation | Activar | Pantalla de nómina |
| Commercial Auto | Activar | Sin preguntas; el precio dice que llames |
| Fecha de inicio | — | Nada |

### Coverages: operaciones

Esta pantalla le salió al consultor con Professional activo. A la agencia de seguros no.

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Contratista general o supervisor de obra? | Yes o No | Nada en esa pantalla |
| 18 actividades de riesgo | Cualquiera | Nada en esa pantalla |
| 18 actividades de riesgo | Health care services y Next | Se quita Property & Liability; solo cotiza WC |
| None of the above | Junto con otra | Error: no se pueden combinar |
| ¿Diseñas, vendes o fabricas productos? | Yes o No | Nada en esa pantalla |
| ¿Ingenieros con licencia? | Yes o No | Nada en esa pantalla |

Las 18 actividades: salud; planeación o entrenamiento de emergencias; defensa personal; personal temporal o voluntario; apps de transporte o entrega; transporte de personas; transporte de bienes ajenos; logística; seguridad; investigador privado; control de plagas; remediación ambiental; rehabilitación de adicciones; violencia o abuso; sindicatos; lobby; fraternidades o clubes sociales; eventos de servicio social.

### Details: negocio

| Pregunta | Obligatoria | Si eliges… | Sale… |
| --- | --- | --- | --- |
| Sitio web | No | — | Nada |
| Describe tu negocio | Sí | — | Nada |
| ¿Pérdidas en 3 años? | Sí | Yes | Número de pérdidas de WC, y de propiedad y liability |
| ¿Pérdidas en 3 años? | Sí | No | Nada |
| Ingresos anuales (no sale si solo queda WC) | Sí | — | Nada |
| ¿Dueños u oficiales sin sueldo? | Sí | Yes o No | Nada |

### Details: edificio o casa

| Pregunta | Rentado | Propio | Casa |
| --- | --- | --- | --- |
| Límite del edificio | No | Sí | No |
| Límite de bienes del negocio | Sí | Sí | Sí |
| Año, pisos, construcción | Sí | Sí | Sí |
| Tipo de techo | No | Sí | No |
| ¿Techo reemplazado? | No | Sí | No |
| Pies cuadrados que ocupas | Sí | Sí | Sí |
| Área total del edificio | No | Sí | No |

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Paredes exteriores de madera? | Yes | Nada; termina la cadena |
| ¿Paredes exteriores de madera? | No | ¿Vigas de madera en el techo? |
| ¿Vigas de madera? | Yes | Nada; termina la cadena |
| ¿Vigas de madera? | No | ¿Mampostería sólida? |
| ¿Mampostería sólida? | Yes | ¿Resistente al fuego? |
| ¿Mampostería sólida? | No | Nada; termina la cadena |
| Año del edificio | 1980 | ¿Techo, electricidad, HVAC y plomería actualizados? |
| Año del edificio | 2022 | No pregunta por actualizaciones |
| ¿Sistemas actualizados? | Yes | Año |
| Tipo de techo | Metal, Composition/Asphalt Shingle, Single Ply Membrane, Slate/Tile, Built Up, Wood Shingle, Others | No se cambió de opción |
| ¿Techo reemplazado? | Yes | Año más reciente |
| Pisos | 5 | Nada |

### Details: Professional

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| Años promedio de experiencia | Número | Nada en esa pantalla |
| ¿Más de 1% en fusiones, reestructuras, financiamiento o valuaciones? | No | Nada |
| Área principal de consultoría | 8 opciones: Business Development, General Business Operations, Human Resources, Management Practices, Marketing Processes, Operational Processes, Organizational Structure, Strategic Planning | Nada |
| Segunda área | Opcional | Nada |
| Límite y deducible | — | Nada |
| ¿Tienes Professional actualmente? | Yes | Tipo de fecha retroactiva |
| ¿Usas contratos? | Never, Sometimes, Most o All | No se probó cada opción |
| ¿El contrato describe los servicios?, ¿subcontratas?, ¿sabes de reclamos? | — | No se probó cada opción |
| Certificación de agente, más nombre, correo y teléfono del productor | — | Obligatoria; aquí se detuvo el recorrido |

### Details: Workers’ Compensation

| Pregunta | Si eliges… | Sale… |
| --- | --- | --- |
| ¿Cuánto tiempo has tenido WC? | Sin seguro previo o 3+ años | Nada |
| Límites de Employer’s Liability | — | Nada |
| ¿Cubrir al dueño o miembro de la LLC? | Yes o No | Nada |
| FEIN | Número, o “I don’t have a FEIN” | Se puede ver precio sin él; piden uno para emitir en línea |
| Rol y nómina del dueño o miembro | Opciones según el giro | Nada |
| Nómina de empleados | Un campo por tipo de puesto | Nada |

### Price

Muestra el precio por póliza y, en los casos probados, pidió llamar para comprar. Los complementos solo suman al precio y no preguntan nada: Employee Benefits Liability, Waiver of Subrogation, Data Breach, Employment Practices Liability y Water Damage Legal Liability.

## The Hartford: qué cambia según el giro

Algunos giros abren una pregunta extra justo debajo del buscador; otros no abren ninguna.

| Si eliges este giro | Sale… |
| --- | --- |
| Business & Management Consultant | ¿Consultoría de computación o programación? |
| → Yes en computación | Nada más |
| → No en computación | Tipo de consultoría: Career Coach, Corporate Trainer, Energy Use, Media, Marketing, Public Relations, Safety and Loss Control, None |
| Computer Consultant | Tipo de servicio: investigación y desarrollo de software, software a la medida, integración de software y hardware, diseño web y e-commerce, asesoría de TI, otros |
| General Contractor | Una de 10: más de 50% subcontratado, remodelación decorativa, trabajo exterior, techos/canaletas/ventanas/siding, más de 3 pisos, ampliaciones estructurales, casas nuevas, terrazas/porches/garajes, handyperson, ninguna |
| Janitorial & Cleaning | Oficinas, residencial o comercial |
| Landscaping | ¿Servicios de árboles o trituración de troncos? |
| Barber, Hair Stylist & Salon | ¿Faciales, masajes, hidroterapia, tratamientos corporales, sauna, depilación o aromaterapia? |
| Clothing Store – Infants & Children | ¿Tu nombre o logo aparece en la ropa? |
| Insurance Agency | Nada |
| Physicians & Surgeons | Nada |
| Electrical Equipment Distributor | Nada |
| Full Service Restaurant y Carpentry – Exterior Only | Nada (vistos solo con negocio nuevo) |

## The Hartford: cuándo ya no cotiza en línea

| Caso probado | Resultado |
| --- | --- |
| Agencia de seguros | Professional aparece como Not Eligible |
| Carpintería exterior | Professional ni siquiera aparece |
| Carpintería, negocio nuevo, LLC, edificio propio, otras ubicaciones y servicios adicionales en Yes | Pantalla “Give us a call”; no se sabe qué respuesta la causó |
| Consultor con Health care services | Property & Liability dice Call for price; WC sí da precio |
| Consultor LLC en casa, 1 año de experiencia | Al final no agrega Professional; no explica por qué |
| Commercial Auto | Siempre pidió llamar |

## Lo que falta probar

Estas ramas no se han visto, así que el cotizador no debe darlas por resueltas.

| Aseguradora | Pendiente |
| --- | --- |
| Hiscox | Todas las profesiones fuera de consultor, agente de seguros y arquitecto |
| Hiscox | Cyber, WC y BOP con agente de seguros; Cyber y WC con arquitecto |
| Hiscox | Estados fuera de Texas |
| Hiscox | Estructuras distintas de Sole Proprietor, LLC y Corporation |
| Hiscox | Ingresos altos y casillas no marcadas del agente y del GL del arquitecto |
| Hiscox | Checkout y pago |
| The Hartford | Los demás giros, y qué abre cada respuesta de sus preguntas extra |
| The Hartford | 17 de las 18 actividades de riesgo con Next |
| The Hartford | Contratista, productos e ingeniería en Yes con Next |
| The Hartford | Más de 1% en fusiones o finanzas en Yes |
| The Hartford | Cada opción de contratos, subcontratación y reclamos en Professional |
| The Hartford | Precio de Professional, porque exige la certificación de agente |
| The Hartford | Association, Professional Corporation, S-Corporation y LLP |

### Preguntas de Hiscox que existen pero no se activaron

Están escondidas en la página. No se sabe qué respuesta, profesión o estado las muestra.

- Protecciones resistentes a huracán, y deducible o cobertura de huracán, viento y granizo
- Mitigación de viento: cubierta del techo, unión techo-pared, resistencia de puertas, barrera secundaria de agua, plataforma y forma del techo, protección de aberturas, comprobante de cumplimiento
- Escaleras eléctricas o elevadores, y cuántos (4 o más pisos no las activó)
- Tipos de proyecto con su porcentaje: civil o infraestructura, comercial, industrial, institucional, energía y servicios públicos, residencial multifamiliar, otro residencial
- ¿Exiges a los subcontratistas su propio seguro de Professional?
- Descripción y porcentaje de los servicios subcontratados
