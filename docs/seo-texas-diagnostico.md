# Fase SEO Texas — diagnóstico priorizado (9 de diciembre de 2026)

Rama `staging/seo-texas`, creada desde Live (`1932a71`). **Nada del sitio cambió
todavía**: este documento es el diagnóstico y la lista de cambios propuestos,
para aprobar uno por uno. No se cambia ninguna URL.

## Cómo se midió

- **Rastreo de producción** (www.safehouseins.com): las 690 URL del sitemap y
  los 759 destinos de enlaces internos. Se revisaron el código de respuesta,
  el canonical, `robots`, el hreflang, el título, la descripción, el H1, los
  datos estructurados y los enlaces.
- **Redirecciones**: http/https, con y sin www, `.html`, barra final.
- **Core Web Vitals de laboratorio** (Chromium):
  - en teléfono: perfil Moto G4, CPU 4× más lenta y red de 1.6 Mbps con 150 ms
    de latencia;
  - en computadora: 1440 px, sin limitar.

  No hay datos de campo de Chrome (CrUX), porque el tráfico es bajo; los de
  Search Console → Experiencia, si aparecen, mandan sobre estos.
- **Español**: tratamiento tú/usted en los 110 artículos del blog en español.
- **Trabajo anterior sin publicar**: `staging/el-paso-integracion` (2 de
  diciembre), con `docs/el-paso-seo.md` y `docs/city-pages-audit.md`.

**Falta un dato para decidir títulos y textos:** las consultas reales. Para la
prioridad 3 hace falta exportar de Search Console → Rendimiento las pestañas
**Consultas** y **Páginas**, filtradas por página, para las URL de la sección
3, con los últimos 3 meses (o el 10 nov – 6 dic). Sin eso, cualquier cambio de
título sería una suposición, y la instrucción es cambiar solo con
justificación concreta.

## Resumen

| Área | Estado | Prioridad |
|---|---|---|
| Indexabilidad (código de respuesta, noindex, robots.txt) | Correcta: 690/690 responden 200, ninguna noindex en el sitemap | — |
| http→https y sin www→www | Correcta, todo es 301. Desde `http://safehouseins.com` son dos saltos | Baja |
| Canonical | Correcto en 686/690. Las páginas legales con barra final apuntan a la versión sin barra | Baja |
| hreflang | Recíproco y con x-default en 686/690. Fallan las mismas 4 páginas legales | Baja |
| Sitemap | 690 URL, todas 200. Lista 4 URL que no son canónicas (privacidad y SMS) | Baja |
| **Enlaces internos** | **0 rotos, pero el menú y el pie de cada página enlazan 42 URL `.html` que redirigen: unos 12,600 enlaces que pasan por un 301/308** | **Alta (decisión tuya)** |
| Páginas con pocos enlaces entrantes | 124 páginas con 1–2. **Horizon City solo 7; los artículos que ya posicionan, 4–7** | **Alta** |
| H1 de las 258 páginas de ciudad | "Car insurance in`<em>`El Paso": falta el espacio y el texto queda "inEl Paso" | Media |
| Español del blog | 100 de 110 artículos en *usted*. **10 en *tú***, entre ellos varios que ya posicionan | **Alta** |
| Core Web Vitals | LCP < 2.5 s y CLS < 0.1 en las páginas medidas, salvo `/blog/` en teléfono (LCP 3.3 s). Homepage pesada (2.1 MB en teléfono) | Media |
| Datos estructurados | InsuranceAgency en la homepage y en las páginas de ciudad. **Contacto y About no tienen ninguno**; falta `geo` (coordenadas) | Media |
| Trabajo de El Paso del 2 de diciembre | **Sin publicar** | **Alta (decisión tuya)** |

## 1. Técnico

### 1.1 Enlaces internos que pasan por redirección — prioridad alta, decisión tuya

Cada página enlaza en su menú y pie a `about.html`, `auto-insurance.html`,
`quote.html?type=car`, `index.html`, `es/contact.html` y otras. Todas
responden 301 o 308 hacia su forma limpia (`/about`, `/auto-insurance`,
`/quote?type=car`, `/`). Son 42 URL distintas, enlazadas desde unas 345
páginas cada una.

- Google sigue la redirección y consolida la señal, así que no es un error
  grave.
- Pero cada rastreo pasa por un salto extra, y la señal más fuerte del sitio
  (el menú, en todas las páginas) apunta a una URL que el propio sitio dice que
  no es la buena.
- Es la clase de inconsistencia que conviene cerrar cuando el objetivo es subir
  posiciones.

**Antecedente:** el 2 de diciembre decidiste mantener los enlaces `.html`
(puntos 7 y 9; commit `4ec61fc` en `staging/el-paso-seo`).

**Propuesta, solo si quieres revisar esa decisión:** que los generadores
escriban la forma limpia.
- El visitante no ve diferencia: mismas páginas, mismo diseño, mismos botones.
- No cambia ninguna URL ni ninguna redirección; los `.html` siguen
  redirigiendo como hoy.
- Toca el HTML de todas las páginas, incluida la homepage (solo los `href`).

Si prefieres mantenerla, queda documentado y no se toca.

### 1.2 Páginas legales con barra final — prioridad baja

- `/privacy/` y `/sms-terms/`, y sus versiones en español, están en el sitemap,
  pero su canonical apunta a `/privacy` y `/sms-terms`.
- Las dos formas responden 200.
- **Propuesta:** que el sitemap liste la URL canónica (sin barra). No cambia
  ninguna URL ni el texto legal.

### 1.3 Doble salto desde http sin www — prioridad baja, fuera del repositorio

`http://safehouseins.com/` → `https://safehouseins.com/` → `https://www.safehouseins.com/`.

- **Propuesta:** una regla de redirección única en Cloudflare (Reglas →
  Redirect Rules) de `http(s)://safehouseins.com/*` a
  `https://www.safehouseins.com/$1`.
- Se hace en el panel de Cloudflare, no en el código.

### 1.4 Espacio que falta en el H1 de las páginas de ciudad — prioridad media

Las páginas muestran "Car insurance in" y en otra línea "El Paso, TX.", pero en
el HTML no hay espacio entre las dos partes. Los lectores de pantalla y
cualquier herramienta que lea el texto del encabezado obtienen "inEl Paso".

- **Propuesta:** añadir el espacio en el generador. No cambia nada visible,
  porque el `<em>` ya va en su propia línea.
- Este arreglo ya estaba hecho en `staging/el-paso-seo` (sin publicar).

### 1.5 Rendimiento (laboratorio, teléfono limitado)

| Página | LCP | CLS | TBT | Peso |
|---|---|---|---|---|
| `/` | 1.6 s | 0.000 | 408 ms | 2.1 MB |
| `/es/` | 0.9 s | 0.002 | 331 ms | 2.1 MB |
| `/car-insurance/texas/el-paso/` | 0.7 s | 0.000 | 84 ms | 149 KB |
| `/car-insurance/texas/horizon-city/` | 0.7 s | 0.000 | 12 ms | 147 KB |
| artículo (otros conductores) | 1.7 s | 0.000 | 167 ms | 254 KB |
| **`/blog/`** | **3.3 s** | 0.000 | 306 ms | 891 KB |
| `/auto-insurance` | 0.7 s | 0.000 | 155 ms | 971 KB |
| `/quote` | 1.2 s | 0.046 | 249 ms | 2.2 MB, 123 solicitudes |

- **`/blog/`:** la imagen destacada y las tarjetas cargan la versión de
  1600 px también en teléfono, aunque ya existen las versiones de 800 px
  (`-800.webp`).
  - **Propuesta:** `srcset` y `sizes` en la plantilla del blog.
  - Es la misma imagen; solo cambia el archivo que baja el teléfono.
- **Homepage:** pesa 2.1 MB por fotos JPEG de 200 a 400 KB
  (`own-mobile.jpg`, `hero-photo-mobile.jpg`, `cat-*.jpg`). Pasarlas a WebP con
  la misma imagen bajaría el peso a la mitad o menos.
  - **Solo recomendación:** la homepage está fuera de alcance sin tu
    autorización expresa, y son imágenes.
- **`/quote`:** es `noindex` (es la herramienta). Su rendimiento importa para la
  conversión, no para posicionar. Sin propuesta por ahora.

## 2. Contenido en español: *usted*

La guía de estilo del sitio usa *tú* en páginas, menú y formulario
(`locales/README.md`). El blog adoptó *usted* (`register: formal`) desde la
segunda tanda. Quedan **10 artículos en *tú***, los primeros que se publicaron,
y varios son justo los que ya tienen posiciones:

`does-car-insurance-cover-someone-else-driving`, `what-is-sr22-texas`,
`how-much-car-insurance-do-you-need-texas`,
`compare-car-insurance-quotes-el-paso-texas`, `why-did-my-car-insurance-go-up`,
`liability-vs-full-coverage-car-insurance`, `driving-without-car-insurance-texas`,
`factors-affecting-car-insurance-rates-texas`,
`car-insurance-without-drivers-license-texas`, `what-does-car-insurance-cover-texas`.

**Propuesta:** pasar esos 10 a *usted* (título, descripción y cuerpo) con
`register: formal`, sin cambiar el contenido ni los datos.
- Los otros 100 ya están en *usted*. En los que el contador marcaba con más
  coincidencias, revisé el contexto: son sustantivos o tercera persona ("dónde
  se guarda el vehículo", "la pregunta", "el contratista compara"), no tuteo.
- Al cambiar el texto, esas 20 páginas dejan de ser idénticas a su versión
  actual. **Decidido el 10 de diciembre:** conservan su fecha original y no se
  les agrega `updated` por el cambio de trato.
- Las páginas de ciudad y de producto en español siguen en *tú* según la guía
  de estilo. Si quieres *usted* en todo el sitio, es una decisión aparte y
  mucho más amplia.

## 3. Páginas con posición 5–25

Lo que se ve hoy en cada página. Los cambios concretos de título y texto esperan
las consultas de Search Console.

| Página | Título actual | Enlaces entrantes | Observación |
|---|---|---|---|
| `/blog/does-car-insurance-cover-someone-else-driving/` | "Does Car Insurance Cover Someone Else Driving Your Car in Texas?" (64) | 4 | El H1 no dice Texas y el título sí. **Español en *tú***. Solo 4 páginas lo enlazan. |
| `/blog/why-did-my-car-insurance-go-up/` | "Why Did My Car Insurance Go Up in Texas? Common Reasons" (55) | 5 | **Español en *tú***. Tiene artículos hermanos (NM, vivienda) que deberían enlazarse entre sí. |
| `/blog/why-homeowners-insurance-premium-increased-texas/` | "Why Did My Homeowners Insurance Increase in Texas?" (50) | 4 | Pocos enlaces entrantes. |
| `/blog/buying-house-texas-homeowners-insurance/` | "Buying a House in Texas? A Home Insurance Guide" (47) | 4 | El título es corto y genérico frente al H1, que dice más. |
| `/blog/compare-homeowners-insurance-quotes-texas/` | "How to Compare Homeowners Insurance Quotes in Texas" (51) | 7 | Correcto. Le falta un enlace desde `/home-insurance`. |
| `/car-insurance/texas/horizon-city/` | "Car insurance in Horizon City, TX · Safe House" (46) | 7 | Solo 2–3% de texto propio, y El Paso no la enlaza en su contenido. |

**Propuestas, para concretar con los datos de consultas:**

1. **Enlaces contextuales hacia estas páginas**, desde donde el lector ya está
   en esa intención:
   - `/auto-insurance` → otros conductores y aumentos del seguro;
   - `/home-insurance` → comparar cotizaciones, compra de vivienda y aumentos;
   - la guía de SR-22 y el artículo de El Paso → los anteriores, cuando venga
     al caso.

   Son enlaces dentro del texto existente, no secciones nuevas.
2. **Títulos y descripciones**, solo donde la consulta real no coincida con el
   título: por ejemplo, si la consulta es "does my insurance cover other
   drivers" y el título no usa "other drivers". Se decide con la exportación.
3. **Horizon City.** La auditoría del 2 de diciembre proponía consolidarla en
   El Paso porque no tenía impresiones del 4 al 28 de noviembre. **Si ahora
   posiciona entre 5 y 25, esa propuesta queda descartada**, por la regla 3 de
   esa auditoría: una página con impresiones propias se conserva y se mejora.
   - **Propuesta:** contenido local verificable, sin inventar datos: el
     trayecto a El Paso por la I-10 y la Loop 375, la distancia a la oficina de
     Montana Ave, preguntas que de verdad hacen los clientes de allí.
   - Más un enlace desde la página de El Paso a Horizon City y a las demás
     localidades del condado.
   - Los hechos locales los confirma la agencia antes de publicar.
4. **Español:** los dos artículos de la tabla que están en *tú* se pasan a
   *usted* (sección 2).

## 4. SEO local de El Paso — recomendaciones

**En el sitio** (con aprobación):

1. **Publicar lo pendiente de `staging/el-paso-integracion`**, revisado de
   nuevo contra Live:
   - título y descripción de El Paso;
   - "aseguranza" una vez en el texto en español;
   - preguntas sobre manejar sin licencia;
   - espacio del H1.

   Hay que rehacerlo sobre la rama actual, porque esa rama es anterior al blog.
2. **Declaración de licencias.** Live sigue diciendo que la **agencia** está
   "licensed in Texas and New Mexico" (pie de página, homepage, About y
   otros). El 1 de diciembre quedó registrado que la licencia documentada es
   la individual del propietario y que la de la LLC estaba por verificar.
   Después confirmaste que Safe House puede vender en TX y NM.
   - **Necesito saber si eso incluye la licencia de la LLC**, para dejar esa
     frase como está o corregirla.
   - Con el número de licencia, `tools/nap.py` puede mostrarlo (`LICENSE_TX`,
     `LICENSE_NM`), y eso es una señal de confianza fuerte en seguros.
3. **Datos estructurados:**
   - añadir `geo` (latitud y longitud de 6065 Montana Ave) y `hasMap` al
     InsuranceAgency;
   - `ContactPage` y `AboutPage` con la misma agencia (`@id`) en Contacto y
     About;
   - `sameAs` con los perfiles oficiales (Facebook, Instagram, Yelp, BBB) una
     vez confirmados.
4. **Página de El Paso:** que responda primero lo que busca quien llega (precio,
   requisitos de Texas, sin licencia, México), y una sección "Área de El Paso"
   con enlaces a Socorro, Horizon City, San Elizario, Fabens y Anthony (TX).
   Esto ya se recomendó el 2 de diciembre.

**Fuera del sitio** (lo hace la agencia):

5. **Google Business Profile:**
   - categoría principal "Insurance agency";
   - categorías secundarias "Auto insurance agency" y "Home insurance agency"
     si aplican;
   - productos (auto, casa, renters, moto, comercial) con un enlace a la
     página de cada uno;
   - publicaciones mensuales que enlacen a los artículos;
   - pedir reseñas a clientes reales después de cada póliza, y responderlas
     todas.

   No se cambia nada desde aquí.
6. **Consistencia NAP** (nombre, dirección, teléfono):
   - reclamar y corregir 1-800-INSURANCE, que dice que venden seguro de vida
     (ver `docs/el-paso-seo.md` §3);
   - revisar Bing Places, Apple Business Connect, Yelp, BBB y los localizadores
     de agentes de las aseguradoras.
7. **Mercados:** la auditoría de ciudades del 2 de diciembre recomienda
   concentrarse en El Paso, Las Cruces, Midland, Odessa y los mercados con
   demanda en español (San Antonio ES, Houston ES), y no crear páginas de
   ciudad nuevas. Nuevo México sigue condicionado a la verificación del
   punto 2.

## 5. Qué necesito para empezar

1. **Aprobación por puntos:**

   | Punto | Qué es |
   |---|---|
   | 1.1 | Enlaces limpios (revisar tu decisión del 2 de diciembre) |
   | 1.2 | Sitemap de las páginas legales |
   | 1.4 | Espacio del H1 |
   | 1.5 | `srcset` del blog |
   | 2 | Los 10 artículos en *usted* |
   | 3.1 | Enlaces contextuales |
   | 3.3 | Contenido local de Horizon City |
   | 4.1 | Lo pendiente de El Paso |
   | 4.3 | Datos estructurados |

2. **La exportación de Search Console** (consultas y páginas) para concretar los
   títulos y descripciones del punto 3.2.
3. **La respuesta sobre la licencia de la LLC** (punto 4.2).
4. **Los hechos locales de Horizon City** que la agencia pueda confirmar
   (punto 3.3).
