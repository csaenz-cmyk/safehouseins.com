# Auditoría de las páginas de ciudad — diciembre de 2026

Rama `staging/el-paso-seo`. **Nada se eliminó, redirigió ni desindexó.** Cada
acción de la sección 4 necesita aprobación por separado.

## 1. Cómo se midió

- **Páginas:** 129 en inglés (`/car-insurance/texas/*`, `/car-insurance/new-mexico/*`)
  y sus 129 gemelas en español, construidas por `tools/gencities.py`.
- **Texto propio:** frases de más de seis palabras, con el nombre de la ciudad
  reemplazado, que no aparecen en más de otra página. Mide lo que la página dice
  que ninguna otra dice; no el parecido de redacción, que el generador varía a
  propósito.
- **Datos locales:** si la ciudad tiene una entrada escrita a mano en
  `tools/places.py` (13 de 129). Las demás se derivan de una plantilla.
- **Enlaces internos recibidos:** cuántos enlaces de otras páginas del sitio
  (sin contar la propia ni el español) llegan a la página. Mediana: 5.
- **Rendimiento:** **sin datos por página.** Las cifras de Search Console que
  tenemos (4–28 de noviembre) son por consulta, no por URL. Para completar esta
  columna hace falta exportar en Search Console *Rendimiento → Páginas* (clics,
  impresiones y posición por URL) de los últimos 3 meses. Ninguna clasificación
  de abajo depende de suponer ese dato.

## 2. Resultado

| Grupo | Páginas | Qué son |
|---|---|---|
| **A** | 1 | El Paso: oficina, reseñas reales, 34% de texto propio |
| **B** | 8 | Área de El Paso (condado de El Paso y Nuevo México fronterizo): compiten con El Paso por las mismas personas |
| **B2** | 1 | Hatch: más cerca de Las Cruces |
| **C** | 14 | Mercados con datos locales escritos o estratégicos (Las Cruces, Midland, Odessa, áreas metropolitanas) |
| **D** | 105 | Plantilla sin datos propios; casi todas por debajo de 6% de texto propio |

109 de 129 páginas tienen menos de 6% de texto propio. Midland 3%, Odessa 5%.

## 3. Riesgo

Google llama *doorway pages* a muchas páginas casi iguales hechas para captar
búsquedas por ciudad, y *scaled content abuse* al contenido generado en serie
con poco valor. La consecuencia, cuando se aplica, puede alcanzar al sitio
entero, incluida la página de El Paso. Variar la redacción entre páginas no
cambia esa evaluación. Además, para quien llega desde Garland o Fabens la
página no dice nada que no diga la de Texas.

## 4. Propuesta priorizada (cada punto se aprueba por separado)

1. **El Paso (A): fortalecer.** Integrar `staging/sin-licencia`; foto real de El
   Paso; una sección "Área de El Paso" con lo que es distinto en Socorro, Horizon
   City, San Elizario, Fabens, Anthony (TX y NM), Sunland Park y Chaparral,
   escrita por el equipo editorial.
   *Indexación:* concentra en una URL las señales que hoy se reparten entre 9.
2. **Área de El Paso (B): consolidar en El Paso** cuando exista esa sección.
   Redirección 301 de cada página (EN y ES) a su ancla en la página de El Paso.
   *Indexación:* las 9 URL salen del índice y su autoridad pasa a El Paso.
   *Enlaces:* quien tenga un enlace viejo llega a El Paso, no a un 404.
   *Usuario:* encuentra su localidad dentro de una página más completa.
   *Riesgo:* perder las impresiones que tengan hoy esas URL; por eso, primero la
   exportación de Search Console.
3. **Hatch (B2): consolidar con Las Cruces**, mismo mecanismo.
4. **Mercados (C): conservar e indexar; mejorar solo al abrir cada mercado.**
   Midland y Odessa primero cuando empiece la expansión: contenido local real
   (sector petrolero, camionetas de trabajo y flotillas, Formulario E, quienes
   llegan por trabajo y rentan) y la aclaración visible de que se atiende desde El
   Paso, por teléfono y en línea.
5. **Plantilla (D, 105): decidir entre dos caminos.**
   - *Consolidar:* redirigir cada una a su página metropolitana (Garland, Irving,
     Plano → Dallas; Pasadena, Baytown, Sugar Land → Houston; Round Rock, Cedar
     Park → Austin; etc.) o a la página del estado. Menos URL, cada una con más
     valor.
   - *Retirar del índice sin quitarla:* `noindex, follow` y fuera del sitemap. La
     página sigue sirviendo a quien llega desde un enlace, pero deja de presentarse
     a Google como contenido propio. Menos invasivo y reversible.

   **Recomendación:** empezar por `noindex` en el grupo D (reversible), medir 8–12
   semanas, y consolidar con 301 solo las que no reciban tráfico.
6. **El generador:** dejar de depender de variar la redacción para quedar bajo un
   umbral de similitud; que una ciudad sin datos locales no genere página propia.

## 5. Tabla por página

Grupo · ciudad · estado · condado · palabras · texto propio · enlaces internos
recibidos · datos locales escritos · importancia comercial · riesgo de
repetición · recomendación. Rendimiento: pendiente de la exportación de Search
Console (sección 1).

| Grupo | Ciudad | Est. | Condado | Palabras | Propio | Enlaces | Datos locales | Importancia | Riesgo | Recomendación |
|---|---|---|---|---|---|---|---|---|---|---|
| A | El Paso | TX | El Paso | 3163 | 34% | 343 | sí | Muy alta | Bajo | Fortalecer ya (prioridad) |
| B | Chaparral | NM | Doña Ana | 2195 | 3% | 3 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Anthony | NM | Doña Ana | 2170 | 3% | 5 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Sunland Park | NM | Doña Ana | 2176 | 3% | 8 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Anthony | TX | El Paso | 2198 | 3% | 2 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Socorro | TX | El Paso | 2226 | 3% | 7 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Horizon City | TX | El Paso | 2208 | 2% | 6 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | San Elizario | TX | El Paso | 2159 | 2% | 6 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B | Fabens | TX | El Paso | 2224 | 2% | 5 | no | Alta (área de El Paso) | Alto | Consolidar en una sección del área de El Paso |
| B2 | Hatch | NM | Doña Ana | 1861 | 3% | 2 | no | Media (área de Las Cruces) | Alto | Consolidar con Las Cruces |
| C | Rio Rancho | NM | Sandoval | 2215 | 21% | 286 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Albuquerque | NM | Bernalillo | 2421 | 18% | 290 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Las Cruces | NM | Doña Ana | 2489 | 14% | 283 | sí | Alta | Medio | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Santa Fe | NM | Santa Fe | 2148 | 12% | 286 | sí | Media | Medio | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Houston | TX | Harris | 2891 | 32% | 287 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Lubbock | TX | Lubbock | 2416 | 24% | 277 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Laredo | TX | Webb | 2730 | 22% | 279 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Austin | TX | Travis | 2355 | 22% | 284 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | McAllen | TX | Hidalgo | 2602 | 21% | 281 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Dallas | TX | Dallas | 2449 | 19% | 288 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Fort Worth | TX | Tarrant | 2208 | 17% | 285 | sí | Media | Bajo | Conservar y dar contenido local real cuando empiece ese mercado |
| C | San Antonio | TX | Bexar | 2327 | 13% | 283 | sí | Media | Medio | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Odessa | TX | Ector | 2089 | 4% | 8 | no | Media-alta (expansión) | Alto | Conservar y dar contenido local real cuando empiece ese mercado |
| C | Midland | TX | Midland | 1942 | 3% | 7 | no | Media-alta (expansión) | Alto | Conservar y dar contenido local real cuando empiece ese mercado |
| D | Eunice | NM | Lea | 1935 | 9% | 3 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Aztec | NM | San Juan | 2012 | 8% | 4 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Truth or Consequences | NM | Sierra | 1834 | 7% | 6 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Artesia | NM | Eddy | 1923 | 6% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Raton | NM | Colfax | 1811 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Roswell | NM | Chaves | 1828 | 5% | 279 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Portales | NM | Roosevelt | 1812 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Corrales | NM | Sandoval | 1831 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Ruidoso | NM | Lincoln | 1826 | 5% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Belen | NM | Valencia | 1860 | 5% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Edgewood | NM | Santa Fe | 1809 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Moriarty | NM | Torrance | 1816 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Gallup | NM | McKinley | 1809 | 5% | 8 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Tucumcari | NM | Quay | 1814 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Clovis | NM | Curry | 1921 | 5% | 9 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Alamogordo | NM | Otero | 1895 | 5% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Carlsbad | NM | Eddy | 1909 | 5% | 281 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Los Alamos | NM | Los Alamos | 1964 | 5% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Los Lunas | NM | Valencia | 1950 | 5% | 8 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Silver City | NM | Grant | 1984 | 5% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Santa Rosa | NM | Guadalupe | 1971 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Española | NM | Rio Arriba | 1958 | 5% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Las Vegas | NM | San Miguel | 1933 | 5% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Bernalillo | NM | Sandoval | 1952 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Grants | NM | Cibola | 1930 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Milan | NM | Cibola | 1949 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Bayard | NM | Grant | 1959 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Deming | NM | Luna | 2190 | 4% | 8 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Bloomfield | NM | San Juan | 1874 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Kirtland | NM | San Juan | 1881 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Farmington | NM | San Juan | 1976 | 4% | 276 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Hobbs | NM | Lea | 1889 | 3% | 280 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Lovington | NM | Lea | 1991 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Taos | NM | Taos | 1955 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Jal | NM | Lea | 1912 | 3% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Socorro | NM | Socorro | 2013 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Abilene | TX | Taylor | 1931 | 7% | 5 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | San Angelo | TX | Tom Green | 1945 | 7% | 6 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Rio Grande City | TX | Starr | 2247 | 7% | 4 | no | Baja | Medio | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Brownsville | TX | Cameron | 2301 | 5% | 277 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Sugar Land | TX | Fort Bend | 1794 | 5% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Conroe | TX | Montgomery | 1779 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Edinburg | TX | Hidalgo | 2165 | 5% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Killeen | TX | Bell | 1833 | 5% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Tyler | TX | Smith | 1817 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Pearland | TX | Brazoria | 1810 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Missouri City | TX | Fort Bend | 1788 | 5% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Sherman | TX | Grayson | 1837 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Waco | TX | McLennan | 1892 | 5% | 9 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Baytown | TX | Harris | 1880 | 5% | 10 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Huntsville | TX | Walker | 1882 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Amarillo | TX | Potter | 1863 | 5% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Mission | TX | Hidalgo | 2302 | 5% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | New Braunfels | TX | Comal | 1923 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | League City | TX | Galveston | 1916 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Longview | TX | Gregg | 1843 | 5% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Temple | TX | Bell | 1839 | 5% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Pasadena | TX | Harris | 1942 | 5% | 10 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Beaumont | TX | Jefferson | 1850 | 5% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | College Station | TX | Brazos | 1899 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Wichita Falls | TX | Wichita | 1926 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Port Arthur | TX | Jefferson | 2014 | 5% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Bryan | TX | Brazos | 2016 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | San Marcos | TX | Hays | 2044 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Texas City | TX | Galveston | 1998 | 5% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Harlingen | TX | Cameron | 2028 | 5% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Corpus Christi | TX | Nueces | 2081 | 4% | 274 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Bedford | TX | Tarrant | 1772 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Eagle Pass | TX | Maverick | 2215 | 4% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | McKinney | TX | Collin | 1763 | 4% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | The Colony | TX | Denton | 1793 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Del Rio | TX | Val Verde | 2250 | 4% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Round Rock | TX | Williamson | 1850 | 4% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Cedar Park | TX | Williamson | 1863 | 4% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Flower Mound | TX | Denton | 1793 | 4% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Rockwall | TX | Rockwall | 1807 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Plano | TX | Collin | 1859 | 4% | 13 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Georgetown | TX | Williamson | 1889 | 4% | 8 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Lewisville | TX | Denton | 1904 | 4% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Grapevine | TX | Tarrant | 1817 | 4% | 8 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Coppell | TX | Dallas | 1812 | 4% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Arlington | TX | Tarrant | 2038 | 4% | 277 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Duncanville | TX | Dallas | 1901 | 4% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Allen | TX | Collin | 1773 | 3% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | North Richland Hills | TX | Tarrant | 1763 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Victoria | TX | Victoria | 1826 | 3% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Rowlett | TX | Dallas | 1808 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Cedar Hill | TX | Dallas | 1800 | 3% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Wylie | TX | Collin | 1798 | 3% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Keller | TX | Tarrant | 1754 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Frisco | TX | Collin | 1898 | 3% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Mansfield | TX | Tarrant | 1793 | 3% | 3 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | DeSoto | TX | Dallas | 1796 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Uvalde | TX | Uvalde | 1887 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Galveston | TX | Galveston | 1880 | 3% | 10 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Denton | TX | Denton | 1906 | 3% | 10 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Mesquite | TX | Dallas | 1913 | 3% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Euless | TX | Tarrant | 1910 | 3% | 4 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Garland | TX | Dallas | 2033 | 3% | 10 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Irving | TX | Dallas | 2056 | 3% | 12 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Grand Prairie | TX | Dallas | 2015 | 3% | 9 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Carrollton | TX | Dallas | 2013 | 3% | 5 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Weslaco | TX | Hidalgo | 2045 | 3% | 6 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Richardson | TX | Dallas | 2057 | 3% | 2 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
| D | Pharr | TX | Hidalgo | 2269 | 2% | 7 | no | Baja | Alto | Consolidar (área metropolitana / estado) o retirar del índice — decisión aparte |
