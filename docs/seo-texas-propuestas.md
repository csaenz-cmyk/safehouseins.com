# Fase SEO Texas — propuestas pendientes de aprobación (10 de diciembre de 2026)

Rama `staging/seo-texas`. Lo que ya está aplicado en la rama se describe en el
informe de la entrega. Este documento reúne lo que **no** se aplicó y queda para
que Christian y Alex lo aprueben, con el texto listo para usar.

## A. Títulos y metadescripciones

Regla aplicada: no se cambió ningún título ni ninguna descripción que ya
funcione sin presentar antes la justificación. Las propuestas usan las
consultas reales que Alex compartió y la intención de búsqueda de cada página.

### A.1 Horizon City — se conserva el título (decisión del 10 de diciembre)

| | Actual | Propuesta |
|---|---|---|
| Título EN | Car insurance in Horizon City, TX · Safe House | **Sin cambio** |
| Descripción EN | Insurance in Horizon City, TX? Safe House shops several companies at once and a licensed agent reviews it before anything is issued. | Car insurance in Horizon City, TX: a Safe House agent compares the companies we represent for you. Free quote, English or Spanish, from our El Paso office. |
| Título ES | Seguro de auto en Horizon City, TX · Safe House | **Sin cambio** |
| Descripción ES | ¿Seguro de auto en Horizon City, TX? Safe House compara varias compañías a la vez y un agente con licencia lo revisa antes de emitir nada. | Seguro de auto en Horizon City, TX: un agente de Safe House compara por usted las compañías que representamos. Cotización gratis, en español o inglés, desde nuestra oficina en El Paso. |

**Por qué conservar el título:** las consultas son "car insurance horizon city"
(posición 16.1) y "car insurance horizon city tx" (posición 17.5). El título ya
coincide palabra por palabra con las dos, así que cambiarlo no aporta
relevancia y arriesga lo ganado.

**Por qué cambiar la descripción:**

- Describe un proceso que ya no existe: "shops several companies at once". Desde
  noviembre el formulario envía una solicitud y un agente compara.
- No menciona que la oficina está en El Paso, que es el dato local verificable
  más útil para alguien de Horizon City.

La descripción no es un factor de posición, pero sí de clics. Se aplica con la
plantilla `cities.meta.desc` solo para Horizon City, mediante el campo `desc` de
la ciudad. Ese campo existía en la rama del 2 de diciembre y habría que traerlo.

### A.2 El Paso

Hoy: "Car insurance in El Paso, TX · Safe House" (41 caracteres) y "Seguro de auto
en El Paso, TX · Safe House".

**Decisión (10 de diciembre): se conservan los títulos actuales de El Paso.**
Search Console muestra que en El Paso tienen más presencia las consultas
generales de "car insurance" que las que incluyen "quotes"; no hay evidencia
suficiente para cambiar el título. La tabla queda como referencia, sin aplicar.
"aseguranza" se mantiene de forma natural en el contenido en español (aplicado
en la tarjeta "En español o en inglés").

| | Propuesta | Justificación |
|---|---|---|
| Título EN | Car Insurance Quotes in El Paso, TX · Safe House | "quotes" es la intención de quien compara precio, que es la acción que la página pide. Sigue en 48 caracteres. |
| Descripción EN | Local El Paso insurance agency on Montana Ave. We compare the companies we represent for you: free quote, licensed agents, English or Spanish. | Dice lo que busca quien escribe "insurance near me" o "agency": que hay oficina local. Quita "in minutes", que ya no describe el proceso. |
| Título ES | Seguro de auto (aseguranza) en El Paso, TX · Safe House | "aseguranza" es como mucha gente de El Paso escribe la búsqueda. Va una sola vez y entre paréntesis para que no parezca relleno. **Opcional**: el texto de la página ya la incluye una vez (aplicado). |
| Descripción ES | Agencia de seguros local en El Paso, en la Montana Ave. Comparamos por usted las compañías que representamos: cotización gratis, en español o inglés. | Misma razón que en inglés. |

**Antes de aprobar:** Alex puede confirmar con Search Console qué consultas
llegan hoy a `/car-insurance/texas/el-paso/` (inglés y español). Si "aseguranza"
no aparece entre ellas, conviene dejar el título en español sin ella y conservar
la palabra solo en el texto.

### A.3 Artículos con posición 5–25

Hace falta la lista de consultas por página para proponer cambios concretos.
Mientras no la tengamos:

- **`does-car-insurance-cover-someone-else-driving`:** el título incluye
  "in Texas" y el H1 no. Si las consultas no traen "texas", el título podría
  quedar como el H1. Se decide con los datos.
- **En español**, los diez artículos pasados a *usted* llevan título y
  descripción en *usted* (aplicado). No es un cambio de intención, solo de trato.

## B. Horizon City — contenido local (propuesta, no aplicado)

Hoy la página usa la plantilla general, con 2–3% de texto propio. Propuesta
para darle sustancia propia **solo con información verificable**: sin
recorridos, rutas, datos de clientes, precios ni características del mercado.
Cada hecho marcado (*) se verifica en la fuente indicada antes de publicar.

1. **"Horizon City y el condado de El Paso"**: Horizon City es una ciudad
   propia (no un barrio de El Paso) dentro del condado de El Paso, Texas (*,
   fuente: ciudad de Horizon City / Censo de EE. UU.). Por eso se le aplican las
   mismas reglas de Texas que a El Paso: mínimo 30/60/25 (ya citado en la
   página, fuente TDI).
2. **"El lugar donde se guarda el vehículo"**:
   - las aseguradoras consideran el lugar donde se guarda el vehículo (fuente:
     TDI, ya citada en los artículos);
   - Horizon City tiene su propio código postal (*, fuente: USPS), así que hay
     que declarar la dirección real de Horizon City y no la de otro lugar;
   - sin dar cifras ni decir que es más caro o más barato.
3. **"¿Hay oficina en Horizon City?"** (pregunta frecuente): "No. Nuestra
   oficina está en 6065 Montana Ave, Suite C8, El Paso. Puede cotizar por
   teléfono, por mensaje o pasar a la oficina."
   - Evita que alguien suponga que hay una sucursal.
4. **Enlaces de salida** a los artículos que aplican a quien vive en el este del
   condado:
   - comparar cotizaciones en El Paso;
   - vivir en El Paso y trabajar en Nuevo México (sin afirmar distancias ni
     tiempos de trayecto);
   - qué pasa si otra persona maneja su carro.
5. **Español:** el mismo contenido. La página en español ya es la que más
   impresiones recibe en varias ciudades pequeñas, según la auditoría del 2 de
   diciembre.

**Qué no se hace:**
- no se cambia la URL;
- no se fusiona con El Paso;
- sin noindex ni redirección;
- sin fotos ni secciones de diseño nuevas;
- sin datos de clientes, tarifas ni testimonios inventados.

Técnicamente se añadiría con una entrada `texas-horizon-city` en
`locales/*/cities.json` → `places`, igual que las 13 ciudades que ya tienen
datos locales. No hace falta tocar plantilla ni diseño.

## C. Contenido de El Paso del 2 de diciembre que NO se aplicó

| Cambio | Por qué no se aplicó | Qué hace falta |
|---|---|---|
| Pregunta frecuente "¿Me pueden asegurar sin licencia de manejo?" (EN/ES, texto listo en `staging/el-paso-integracion`) | Es una afirmación sobre lo que hace la agencia | Aprobación expresa del texto |
| Barra de la oficina bajo el título de El Paso (dirección, horario, teléfonos, otras líneas) | Es una sección nueva de diseño | Aprobación de diseño |
| Botones de las tarjetas "México" (a la guía de México) y "SR-22" (a contacto) | Cambia a dónde lleva un botón | Aprobación |
| Título de El Paso | Se conserva (decisión del 10 de diciembre) | — |
| Descripción de El Paso | Ver A.2 | Aprobación |
| Frases de licencia en páginas de ciudad, hub, estado, Albuquerque, Santa Fe y McAllen | Son afirmaciones regulatorias (punto 9) | Revisión documental, sección E |

## D. Velocidad del índice del blog en teléfono (análisis, no aplicado)

**Decisión (10 de diciembre): no se cambia la resolución de las fotografías.**
Las imágenes actuales se conservan. Más adelante se puede estudiar una versión
intermedia de 1200 px. El análisis queda como referencia.

**Medición:** Chromium con perfil Moto G4, CPU 4× más lenta, red de 1.6 Mbps
con 150 ms de latencia, contra producción. Tres repeticiones de cada variante.

| Variante | LCP | Imagen destacada |
|---|---|---|
| Tal como está | **3.60–3.72 s** | `01-what-homeowners-insurance-covers-texas.webp`, 211 KB |
| Con la versión de 800 px que ya existe | **1.40–1.55 s** | `…-800.webp`, 59 KB |

**Causa.** La plantilla del blog ya tiene `srcset` (800w y 1600w) y `sizes`. El
problema no es que falte: un teléfono con pantalla de densidad 3 calcula
360 px × 3 = 1080 px, que supera los 800w, y elige la de 1600 px. Esa imagen es
la más grande de la pantalla (el LCP), y en una red móvil media tarda unos
3 segundos en llegar.

**Mejora técnica propuesta.** Solo en la imagen destacada del índice del blog
(`/blog/` y `/es/blog/`), en pantallas de hasta 640 px, servir la versión de
800 px con un `<picture>` y `<source media="(max-width:640px)">`.

| | Detalle |
|---|---|
| No cambia | la imagen, el recorte, el diseño, el tamaño en pantalla ni el homepage |
| Efecto visible | en un teléfono de densidad 3 la foto se ve un poco menos nítida (800 px repartidos en 1080 píxeles físicos), a un tamaño en que es difícil notarlo |
| Impacto esperado | LCP de ~3.6 s a ~1.5 s en teléfono; el umbral "bueno" de Google es 2.5 s |
| Archivo | `tools/genblog.py`, la plantilla de la tarjeta destacada |

Las tarjetas que no son la destacada cargan en diferido (`loading="lazy"`) y no
afectan el LCP. Se pueden dejar como están.

**Alternativa a estudiar después:** una versión intermedia de 1200 px, sin
pérdida visible de nitidez en teléfonos de densidad 3 (360 × 3 = 1080 px).
Implica generar archivos de imagen nuevos, así que necesita autorización. Su
efecto se mediría igual que arriba antes de proponerla.

## E. Afirmaciones sobre licencias — para revisión documental (no se cambió nada)

Separadas según **a quién** atribuyen la licencia. No se inventó ningún número
ni se cambió ninguna afirmación. No se retira ni se suspende nada de Nuevo
México.

### E.1 Atribuyen la licencia a la agencia o a la LLC ("we are licensed", "agency licensed")

Requieren el documento de licencia de **Safe House Insurance LLC** en Texas y
en Nuevo México.

| Clave (`locales/en/…`) | Texto actual (inglés; el español dice lo mismo) |
|---|---|
| `common.footer.disclaimer` (todas las páginas) | "Safe House Insurance LLC is an independent insurance agency licensed in Texas and New Mexico." |
| `common.footer.tagline` | "Licensed independent agency in El Paso, Texas" |
| `home.meta.desc`, `home.meta.ogDesc`, `home.faq.a1` | "…agency licensed in Texas and New Mexico" / "A licensed independent agency in El Paso" |
| `about.meta.desc`, `about.where.p1` | "…licensed in Texas and New Mexico. Those two licenses are the honest boundary of what we can sell" |
| `blog.authors.editorial.bio` | "…agency in El Paso, Texas, licensed in Texas and New Mexico" |
| `cities.hub.lede`, `cities.statePage.lede` | "We are licensed in Texas and New Mexico…" / "Safe House Insurance is licensed in {state}" |
| `guides.hub.desc`, `guides.items.new-mexico-car-insurance-requirements` | "a licensed independent agency" / "We are licensed in both states" |
| `kit.trust[3]`, `kit.proof[0]` | "Licensed in both states" / "States licensed" |
| `makes.sec.why.p` | "we are licensed in Texas and New Mexico" |
| `product.items.auto-insurance.faq[5]`, `product.items.commercial-insurance.faq[5]`, `product.ui.pnote` | "Yes — we are licensed in both states" / "Licensed in Texas and New Mexico" |
| `lienholder.facts.agencyNote` | "Independent agency licensed in Texas and New Mexico" |
| `investors.built.states` | "states licensed — Texas and New Mexico" |
| `quote.js.err.state` | "we are licensed in Texas and New Mexico" |
| `cards.licensed`, `cards.licensedShort` (tarjetas de agentes) | "Licensed in Texas and New Mexico" / "Licensed in TX & NM" |
| `tools/nap.py` → `license_line()` | La frase del pie, generada |
| `locales/*/docs/privacy.html` | "…agency licensed in the State of Texas" (texto legal: solo con el abogado) |

### E.2 Atribuyen la licencia a una persona ("licensed agent")

Requieren la licencia **individual** del productor que hace ese trabajo.

- Unas 65 menciones en los catálogos, del tipo "a licensed agent reviews your
  quote" o "agentes con licencia". En plural ("licensed agents") solo son
  exactas si más de una persona con licencia hace ese trabajo.
- `cities.places.new-mexico-albuquerque.blurb` y `…santa-fe.blurb`: "a licensed
  Safe House agent, licensed in/across New Mexico". Es una licencia individual
  de Nuevo México.

**Para cerrarlo:**
1. Con el documento de la LLC: llenar `LICENSE_TX` y `LICENSE_NM` en
   `tools/nap.py`, y el pie mostrará el número.
2. Si la licencia es solo individual: la sección 1 de `docs/el-paso-seo.md`
   (rama `staging/el-paso-integracion`) tiene los textos de reemplazo ya
   preparados, para aplicar únicamente con tu aprobación.

## F. Enlaces `.html` (punto 8)

No se tocaron. No encontré evidencia de un problema material:
- las 42 rutas responden con una sola redirección permanente (301/308) a una
  página 200 con canonical a sí misma;
- no hay cadenas ni bucles;
- el sitemap lista solo la forma limpia.

Queda como está, según lo decidido.

## G. Fechas de los artículos editados

Ningún artículo cambió su fecha de publicación (`published`) ni tiene
`updated` en esta rama: 0 líneas de fecha modificadas frente a Live. Los
artículos conservan sus fechas originales (23 y 25 de noviembre, 9 de
diciembre).

Propuesta para el día en que se publique, con la fecha real de ese día (El Paso):

| Cambio | ¿Lleva `updated`? | Por qué |
|---|---|---|
| Los 10 artículos pasados a *usted* (solo el archivo en español) | **Sí**, en el archivo en español | Todo el texto visible cambió de trato. Es un cambio real para el lector, aunque el contenido sea el mismo. |
| Artículos donde solo se añadió un enlace dentro de una frase existente | **No** | El contenido no cambia; un enlace añadido no es una actualización del artículo. |

`docs/blog.md` explica que `updated` se pone en el archivo del idioma que
cambió. El sitemap toma esa fecha como `lastmod` (`tools/gensitemap.py`). Sin
`updated`, el `lastmod` de esos artículos sigue siendo el de hoy en Live.
