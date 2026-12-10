# Datos estructurados de las páginas de ciudad — validación (10 de diciembre de 2026)

Rama `staging/seo-texas`. Este cambio **no se ha revertido ni publicado**. Se
presenta aquí para que Alex y Christian lo aprueben.

## Qué cambia

**En Live**, cada una de las 258 páginas de ciudad (129 en inglés y 129 en
español) declara un `InsuranceAgency` propio:
- sin `@id`;
- con `url` igual a la página de esa ciudad;
- con la dirección de El Paso escrita a mano.

Para un buscador son 258 "agencias" con el mismo nombre, cada una con un sitio
web distinto.

**En Staging**, cada página lleva un `@graph` con dos nodos:
1. **La agencia**: el mismo `InsuranceAgency`, con `@id`
   `https://www.safehouseins.com/#agency`, que ya publican el homepage, About y
   Contact. Se genera desde una sola fuente, `tools/nap.py → agency_schema()`.
2. **Un `Service`** por ciudad ("Car insurance — {ciudad}" / "Seguro de auto —
   {ciudad}"):
   - `provider` apunta al `@id` de la agencia;
   - `areaServed` es la ciudad (`City`), dentro de su condado
     (`AdministrativeArea`).

La ciudad deja de estar en la agencia y pasa al servicio: **se atiende** esa
ciudad, **no hay una oficina** en ella.

## Comprobaciones (las 258 páginas, script automático)

| Comprobación | Resultado |
|---|---|
| El JSON-LD se lee como JSON válido en todos los bloques | 258/258 |
| Exactamente una agencia por página, idéntica byte a byte a `nap.agency_schema()` (la del homepage) | 258/258 |
| `@id` de la agencia = `https://www.safehouseins.com/#agency` | 258/258 |
| Exactamente un `Service` por página, con `provider` = ese `@id` | 258/258 |
| `areaServed` del servicio = `City` con el nombre que muestra el H1 de la página, dentro de un `AdministrativeArea` | 258/258 |
| `url` y `@id` del servicio = la URL canónica de la propia página (inglés o español) | 258/258 |
| Ningún nodo, salvo la agencia, tiene `address`; ninguna ciudad declara oficina, `location` ni sucursal | 258/258 |
| En español: `name` y `serviceType` del servicio en español ("Seguro de auto") y condado en español ("Condado de El Paso, Texas") | 129/129 |
| Tipos presentes en páginas de ciudad | `InsuranceAgency`, `Service`, `BreadcrumbList`, `FAQPage` (los dos últimos sin cambios) |

**Datos de la agencia (la oficina real)** en todas las páginas:
- dirección: 6065 Montana Ave Ste C8, El Paso, TX 79925;
- teléfono: +1 915-503-1207;
- correo: contact@safehouseins.com;
- horario: lunes a viernes de 11:00 a 17:00;
- `sameAs`: la ficha de Google Maps.

`openingHoursSpecification.dayOfWeek` (y `hoursAvailable.dayOfWeek` en Contact)
lleva los nombres completos que piden Schema.org y Google — `Monday`,
`Tuesday`, `Wednesday`, `Thursday`, `Friday` — y no las abreviaturas `Mo`…`Fr`
que tenía (esas solo valen en la propiedad de texto `openingHours`). Corregido
el 10 de diciembre en `tools/nap.py → days_of_week()` y en el bloque de datos
del homepage; son 264 páginas, sin ningún cambio en lo que el visitante ve.
`tools/seocheck.py` ahora rechaza cualquier valor que no sea un día de
Schema.org.

Son los mismos que el homepage (comprobado: el nodo es idéntico en `/`, `/es/`,
`/about`, `/contact` y `/es/contact`). `areaServed` de la agencia es Texas y
Nuevo México, igual que hoy en el homepage; no se retiró Nuevo México.

**Qué no hace este cambio:**
- no añade calificaciones (`aggregateRating`), reseñas, coordenadas,
  licencias, ni oficinas o direcciones nuevas;
- no cambia el texto visible de ninguna página.

## Ejemplos (Live → Staging)

### El Paso (ciudad con oficina) — `/car-insurance/texas/el-paso/`

Live:
```json
{"@context":"https://schema.org","@type":"InsuranceAgency","name":"Safe House Insurance",
 "url":"https://www.safehouseins.com/car-insurance/texas/el-paso/",
 "telephone":"+1-915-503-1207","email":"contact@safehouseins.com",
 "address":{"@type":"PostalAddress","streetAddress":"6065 Montana Ave Ste C8","addressLocality":"El Paso","addressRegion":"TX","postalCode":"79925","addressCountry":"US"},
 "areaServed":{"@type":"City","name":"El Paso","containedInPlace":{"@type":"AdministrativeArea","name":"El Paso County, Texas"}},
 "knowsLanguage":["en","es"]}
```
Staging:
```json
{"@context":"https://schema.org","@graph":[
 {"@type":"InsuranceAgency","@id":"https://www.safehouseins.com/#agency","name":"Safe House Insurance",
  "legalName":"Safe House Insurance LLC","url":"https://www.safehouseins.com/",
  "logo":"https://www.safehouseins.com/assets/safehouse-logo.png","image":"https://www.safehouseins.com/assets/safehouse-logo.png",
  "telephone":"+19155031207","email":"contact@safehouseins.com",
  "address":{"@type":"PostalAddress","streetAddress":"6065 Montana Ave Ste C8","addressLocality":"El Paso","addressRegion":"TX","postalCode":"79925","addressCountry":"US"},
  "areaServed":[{"@type":"State","name":"Texas"},{"@type":"State","name":"New Mexico"}],
  "knowsLanguage":["en","es"],
  "openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Mo","Tu","We","Th","Fr"],"opens":"11:00","closes":"17:00"}],
  "sameAs":["https://maps.google.com/?cid=9791616154088810738"]},
 {"@type":"Service","@id":"https://www.safehouseins.com/car-insurance/texas/el-paso/#service",
  "name":"Car insurance — El Paso","serviceType":"Car insurance",
  "url":"https://www.safehouseins.com/car-insurance/texas/el-paso/",
  "provider":{"@id":"https://www.safehouseins.com/#agency"},
  "areaServed":{"@type":"City","name":"El Paso","containedInPlace":{"@type":"AdministrativeArea","name":"El Paso County, Texas"}}}]}
```

### Horizon City (sin oficina, mismo condado) — `/car-insurance/texas/horizon-city/`

**Live** declara una agencia cuya web es la página de Horizon City y cuya
dirección es la de El Paso.

**Staging** tiene la misma agencia que arriba, idéntica, más este servicio:
```json
{"@type":"Service","@id":"https://www.safehouseins.com/car-insurance/texas/horizon-city/#service",
 "name":"Car insurance — Horizon City","serviceType":"Car insurance",
 "url":"https://www.safehouseins.com/car-insurance/texas/horizon-city/",
 "provider":{"@id":"https://www.safehouseins.com/#agency"},
 "areaServed":{"@type":"City","name":"Horizon City","containedInPlace":{"@type":"AdministrativeArea","name":"El Paso County, Texas"}}}
```
En español (`/es/car-insurance/texas/horizon-city/`):
```json
{"@type":"Service","@id":"https://www.safehouseins.com/es/car-insurance/texas/horizon-city/#service",
 "name":"Seguro de auto — Horizon City","serviceType":"Seguro de auto",
 "url":"https://www.safehouseins.com/es/car-insurance/texas/horizon-city/",
 "provider":{"@id":"https://www.safehouseins.com/#agency"},
 "areaServed":{"@type":"City","name":"Horizon City","containedInPlace":{"@type":"AdministrativeArea","name":"Condado de El Paso, Texas"}}}
```

### Houston (sin oficina, otro condado) — `/car-insurance/texas/houston/`

**Live** declara una agencia con web en la página de Houston y dirección en
El Paso.

**Staging** tiene la misma agencia, más:
```json
{"@type":"Service","@id":"https://www.safehouseins.com/car-insurance/texas/houston/#service",
 "name":"Car insurance — Houston","serviceType":"Car insurance",
 "url":"https://www.safehouseins.com/car-insurance/texas/houston/",
 "provider":{"@id":"https://www.safehouseins.com/#agency"},
 "areaServed":{"@type":"City","name":"Houston","containedInPlace":{"@type":"AdministrativeArea","name":"Harris County, Texas"}}}
```
Ningún nodo dice que haya una oficina en Houston.

## Para la revisión de Alex

- **Herramientas:** pegar la URL de la vista previa en la Prueba de resultados
  enriquecidos de Google y en validator.schema.org confirma lo mismo desde
  fuera. Desde esta sesión no hay acceso a esas herramientas.
- **Resultados enriquecidos:** `Service` no genera un resultado enriquecido
  propio. El beneficio es la coherencia de la entidad (una agencia, muchas
  ciudades atendidas), no un fragmento nuevo en los resultados.
- **Para revertir** sin tocar lo demás: basta con restaurar la función
  `schema()` de `tools/gencities.py` a la versión de Live y regenerar.
