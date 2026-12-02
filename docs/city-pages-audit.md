# Auditoría de las páginas de ciudad — diciembre de 2026 (revisión 2)

Rama `staging/el-paso-seo`. **Nada se eliminó, redirigió ni desindexó**, y no se
propone `noindex` automático para ningún grupo (decisión del propietario, 2 de
diciembre). Cada propuesta se aprueba por separado.

## 1. Datos y límites

- **Páginas:** 129 en inglés (85 de Texas, 44 de Nuevo México) y sus 129 gemelas
  en español.
- **Search Console (4–28 de noviembre de 2026, vía Windsor.ai, Alex):** 77
  variantes de URL de ciudad con datos, 2,932 impresiones, 0 clics. Por URL
  conocemos solo los ejemplos que nos dio: San Antonio ES 697, Houston ES 330,
  El Paso EN 131, El Paso ES 68, Midland ES 1, Odessa EN 1. Las demás aparecen
  como "pendiente".
  **Falta:** la lista completa de las 77 URL (y, cuando se pueda, tres meses de
  datos). Con ella se completa la columna sin cambiar el método.
- **Indexación:** todas las páginas son indexables hoy (sin `noindex`, en el
  sitemap, canonical propio). Si Google las tiene indexadas o no se ve en Search
  Console → Páginas o con la inspección de URL; no se puede comprobar desde aquí.
- **Enlaces externos:** sin datos (haría falta Search Console → Enlaces o una
  herramienta de backlinks). Los internos sí están medidos.
- **Texto propio:** frases de más de seis palabras, con el nombre de la ciudad
  reemplazado, que no aparecen en más de otra página. Mediana: 5%.
- **Datos locales:** si la ciudad tiene entrada escrita a mano en
  `tools/places.py` (13 de 129).

## 2. Grupos

| Grupo | Páginas | Qué se propone |
|---|---|---|
| **1** | 1 | El Paso: fortalecer ahora (prioridad) |
| **2** | 5 | Texas, condado de El Paso: consolidación en El Paso propuesta, por página |
| **3** | 4 | Nuevo México junto a El Paso: en espera de la verificación de Nuevo México; nunca dentro de una página de Texas |
| **4** | 14 | Mercados con datos locales o estratégicos: conservar y mejorar al abrir cada mercado |
| **5** | 105 | Plantilla: evaluación más profunda con datos por URL; sin cambios de indexación |

## 3. Reglas de las propuestas

1. **Un estado, una decisión.** Ninguna localidad de Nuevo México se consolida en
   una página de Texas ni al revés: requisitos, autorización y textos son
   distintos. Sunland Park, Anthony (NM), Chaparral y Hatch quedan fuera de la
   página de El Paso.
2. **Consolidar solo hacia una página verdaderamente más relevante** para la
   misma persona y el mismo estado, y con la página destino ampliada antes de
   redirigir. Redirigir a una página que no habla de la localidad empeora la
   experiencia.
3. **Ninguna consolidación sin los datos por URL.** Una página con impresiones
   propias se conserva y se mejora, aunque hoy tenga poco texto propio.
4. **Mejorar antes que retirar.** El riesgo de las páginas repetitivas se reduce
   añadiendo contenido real donde hay demanda y no generando páginas nuevas sin
   datos locales.

## 4. Consecuencias de cada acción (para decidir)

| Acción | Indexación | Enlaces | Experiencia |
|---|---|---|---|
| Fortalecer | La página sigue indexada y gana relevancia | Sin cambio | Mejor respuesta para quien llega |
| Consolidar (301 a una sección de otra página del mismo estado) | La URL sale del índice; su autoridad pasa a la página destino | Los enlaces viejos siguen funcionando | Llega a una página más completa, si el destino habla de su localidad |
| Mantener sin cambios | Igual que hoy | Igual | Igual; el riesgo de contenido repetitivo sigue |
| `noindex, follow` | Sale del índice, la página sigue visible | Los enlaces siguen funcionando | Igual para quien llega por enlace |

No se propone `noindex` para ningún grupo en esta revisión.

## 5. El Paso: qué falta (grupo 1)

Ver el informe; resumen: integrar `staging/sin-licencia` (título, descripción,
preguntas sin licencia y "aseguranza"), foto auténtica de El Paso, sección "Área
de El Paso" (Texas) con contenido real de Socorro, Horizon City, San Elizario,
Fabens y Anthony, y que la página responda primero lo que busca quien llega
(precio, requisitos de Texas, sin licencia, México) antes de los bloques largos.

## 6. Tabla por página

Grupo · ciudad · estado · condado · texto propio · enlaces internos recibidos ·
datos locales escritos · impresiones Search Console 4–28 nov (solo las conocidas)
· propuesta · justificación.

| Grupo | Ciudad | Est. | Condado | Propio | Enlaces | Datos locales | GSC | Propuesta | Justificación |
|---|---|---|---|---|---|---|---|---|---|
| 1 | El Paso | TX | El Paso | 34% | 343 | sí | EN 131, ES 68 | Fortalecer ahora | Oficina real, reseñas reales, 34% de texto propio, 343 enlaces internos; ya recibe impresiones (EN 131, ES 68). |
| 2 | Anthony | TX | El Paso | 3% | 2 | no | pendiente | Propuesta: consolidar en una sección "Área de El Paso" de la página de El Paso (Texas) | Mismo condado y mismas reglas de Texas que El Paso; 3% de texto propio y 2 enlaces internos. Confirmar antes con los datos por URL que no recibe impresiones propias. |
| 2 | Socorro | TX | El Paso | 3% | 7 | no | pendiente | Propuesta: consolidar en una sección "Área de El Paso" de la página de El Paso (Texas) | Mismo condado y mismas reglas de Texas que El Paso; 3% de texto propio y 7 enlaces internos. Confirmar antes con los datos por URL que no recibe impresiones propias. |
| 2 | Horizon City | TX | El Paso | 2% | 6 | no | pendiente | Propuesta: consolidar en una sección "Área de El Paso" de la página de El Paso (Texas) | Mismo condado y mismas reglas de Texas que El Paso; 2% de texto propio y 6 enlaces internos. Confirmar antes con los datos por URL que no recibe impresiones propias. |
| 2 | San Elizario | TX | El Paso | 2% | 6 | no | pendiente | Propuesta: consolidar en una sección "Área de El Paso" de la página de El Paso (Texas) | Mismo condado y mismas reglas de Texas que El Paso; 2% de texto propio y 6 enlaces internos. Confirmar antes con los datos por URL que no recibe impresiones propias. |
| 2 | Fabens | TX | El Paso | 2% | 5 | no | pendiente | Propuesta: consolidar en una sección "Área de El Paso" de la página de El Paso (Texas) | Mismo condado y mismas reglas de Texas que El Paso; 2% de texto propio y 5 enlaces internos. Confirmar antes con los datos por URL que no recibe impresiones propias. |
| 3 | Chaparral | NM | Doña Ana | 3% | 3 | no | pendiente | En espera: decisión de Nuevo México | Nuevo México: reglas y autorización distintas; no se agrupa con El Paso. 3% de texto propio. Opción a evaluar tras verificar la autorización: una sección dentro de Las Cruces (Nuevo México). |
| 3 | Anthony | NM | Doña Ana | 3% | 5 | no | pendiente | En espera: decisión de Nuevo México | Nuevo México: reglas y autorización distintas; no se agrupa con El Paso. 3% de texto propio. Opción a evaluar tras verificar la autorización: una sección dentro de Las Cruces (Nuevo México). |
| 3 | Hatch | NM | Doña Ana | 3% | 2 | no | pendiente | En espera: decisión de Nuevo México | Nuevo México: reglas y autorización distintas; no se agrupa con El Paso. 3% de texto propio. Opción a evaluar tras verificar la autorización: una sección dentro de Las Cruces (Nuevo México). |
| 3 | Sunland Park | NM | Doña Ana | 3% | 8 | no | pendiente | En espera: decisión de Nuevo México | Nuevo México: reglas y autorización distintas; no se agrupa con El Paso. 3% de texto propio. Opción a evaluar tras verificar la autorización: una sección dentro de Las Cruces (Nuevo México). |
| 4 | Rio Rancho | NM | Sandoval | 21% | 286 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado (depende de la verificación de Nuevo México) | Mercado con datos locales escritos o estratégico; 21% de texto propio. |
| 4 | Albuquerque | NM | Bernalillo | 18% | 290 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado (depende de la verificación de Nuevo México) | Mercado con datos locales escritos o estratégico; 18% de texto propio. |
| 4 | Las Cruces | NM | Doña Ana | 14% | 283 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado (depende de la verificación de Nuevo México) | Mercado con datos locales escritos o estratégico; 14% de texto propio. |
| 4 | Santa Fe | NM | Santa Fe | 12% | 286 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado (depende de la verificación de Nuevo México) | Mercado con datos locales escritos o estratégico; 12% de texto propio. |
| 4 | Houston | TX | Harris | 32% | 287 | sí | ES 330 | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 32% de texto propio. La versión en español ya recibe impresiones: posible demanda en español a estudiar. |
| 4 | Lubbock | TX | Lubbock | 24% | 277 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 24% de texto propio. |
| 4 | Laredo | TX | Webb | 22% | 279 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 22% de texto propio. |
| 4 | Austin | TX | Travis | 22% | 284 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 22% de texto propio. |
| 4 | McAllen | TX | Hidalgo | 21% | 281 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 21% de texto propio. |
| 4 | Dallas | TX | Dallas | 19% | 288 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 19% de texto propio. |
| 4 | Fort Worth | TX | Tarrant | 17% | 285 | sí | pendiente | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 17% de texto propio. |
| 4 | San Antonio | TX | Bexar | 13% | 283 | sí | ES 697 | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 13% de texto propio. La versión en español ya recibe impresiones: posible demanda en español a estudiar. |
| 4 | Odessa | TX | Ector | 4% | 8 | no | EN 1 | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 4% de texto propio. |
| 4 | Midland | TX | Midland | 3% | 7 | no | ES 1 | Conservar; dar contenido local real al abrir el mercado | Mercado con datos locales escritos o estratégico; 3% de texto propio. |
| 5 | Eunice | NM | Lea | 9% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (9% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Aztec | NM | San Juan | 8% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (8% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Truth or Consequences | NM | Sierra | 7% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (7% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Artesia | NM | Eddy | 6% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (6% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Raton | NM | Colfax | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Roswell | NM | Chaves | 5% | 279 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 279 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Portales | NM | Roosevelt | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Corrales | NM | Sandoval | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Ruidoso | NM | Lincoln | 5% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Belen | NM | Valencia | 5% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Edgewood | NM | Santa Fe | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Moriarty | NM | Torrance | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Gallup | NM | McKinley | 5% | 8 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 8 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Tucumcari | NM | Quay | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Clovis | NM | Curry | 5% | 9 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 9 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Alamogordo | NM | Otero | 5% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Carlsbad | NM | Eddy | 5% | 281 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 281 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Los Alamos | NM | Los Alamos | 5% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Los Lunas | NM | Valencia | 5% | 8 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 8 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Silver City | NM | Grant | 5% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Santa Rosa | NM | Guadalupe | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Española | NM | Rio Arriba | 5% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Las Vegas | NM | San Miguel | 5% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Bernalillo | NM | Sandoval | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Grants | NM | Cibola | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Milan | NM | Cibola | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Bayard | NM | Grant | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Deming | NM | Luna | 4% | 8 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (4% de texto propio, 8 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Bloomfield | NM | San Juan | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Kirtland | NM | San Juan | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Farmington | NM | San Juan | 4% | 276 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (4% de texto propio, 276 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Hobbs | NM | Lea | 3% | 280 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (3% de texto propio, 280 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Lovington | NM | Lea | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Taos | NM | Taos | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Jal | NM | Lea | 3% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (3% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Socorro | NM | Socorro | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) — Nuevo México: depende de la verificación | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Abilene | TX | Taylor | 7% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (7% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | San Angelo | TX | Tom Green | 7% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (7% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Rio Grande City | TX | Starr | 7% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (7% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Brownsville | TX | Cameron | 5% | 277 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 277 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Sugar Land | TX | Fort Bend | 5% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Conroe | TX | Montgomery | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Edinburg | TX | Hidalgo | 5% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Killeen | TX | Bell | 5% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Tyler | TX | Smith | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Pearland | TX | Brazoria | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Missouri City | TX | Fort Bend | 5% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Sherman | TX | Grayson | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Waco | TX | McLennan | 5% | 9 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 9 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Baytown | TX | Harris | 5% | 10 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 10 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Huntsville | TX | Walker | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Amarillo | TX | Potter | 5% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Mission | TX | Hidalgo | 5% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | New Braunfels | TX | Comal | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | League City | TX | Galveston | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Longview | TX | Gregg | 5% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Temple | TX | Bell | 5% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Pasadena | TX | Harris | 5% | 10 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 10 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Beaumont | TX | Jefferson | 5% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | College Station | TX | Brazos | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Wichita Falls | TX | Wichita | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Port Arthur | TX | Jefferson | 5% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Bryan | TX | Brazos | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | San Marcos | TX | Hays | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Texas City | TX | Galveston | 5% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Harlingen | TX | Cameron | 5% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (5% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Corpus Christi | TX | Nueces | 4% | 274 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 274 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Bedford | TX | Tarrant | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Eagle Pass | TX | Maverick | 4% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | McKinney | TX | Collin | 4% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | The Colony | TX | Denton | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Del Rio | TX | Val Verde | 4% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Round Rock | TX | Williamson | 4% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Cedar Park | TX | Williamson | 4% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Flower Mound | TX | Denton | 4% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Rockwall | TX | Rockwall | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Plano | TX | Collin | 4% | 13 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 13 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Georgetown | TX | Williamson | 4% | 8 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 8 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Lewisville | TX | Denton | 4% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Grapevine | TX | Tarrant | 4% | 8 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 8 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Coppell | TX | Dallas | 4% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Arlington | TX | Tarrant | 4% | 277 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 277 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Duncanville | TX | Dallas | 4% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (4% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Allen | TX | Collin | 3% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | North Richland Hills | TX | Tarrant | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Victoria | TX | Victoria | 3% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Rowlett | TX | Dallas | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Cedar Hill | TX | Dallas | 3% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Wylie | TX | Collin | 3% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Keller | TX | Tarrant | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Frisco | TX | Collin | 3% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Mansfield | TX | Tarrant | 3% | 3 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 3 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | DeSoto | TX | Dallas | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Uvalde | TX | Uvalde | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Galveston | TX | Galveston | 3% | 10 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 10 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Denton | TX | Denton | 3% | 10 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 10 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Mesquite | TX | Dallas | 3% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Euless | TX | Tarrant | 3% | 4 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 4 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Garland | TX | Dallas | 3% | 10 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 10 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Irving | TX | Dallas | 3% | 12 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 12 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Grand Prairie | TX | Dallas | 3% | 9 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 9 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Carrollton | TX | Dallas | 3% | 5 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 5 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Weslaco | TX | Hidalgo | 3% | 6 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 6 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Richardson | TX | Dallas | 3% | 2 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (3% de texto propio, 2 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
| 5 | Pharr | TX | Hidalgo | 2% | 7 | no | pendiente | Evaluación más profunda (sin cambios de indexación) | Plantilla sin datos propios (2% de texto propio, 7 enlaces internos). Decidir con impresiones por URL, intención y si existe una página más relevante. |
