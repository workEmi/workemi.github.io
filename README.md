# WWWow — Diseño web para negocios, por Emiliano

Portafolio comercial para Xalapa, Veracruz, en [workemi.github.io](https://workemi.github.io/). HTML, CSS y JavaScript estáticos, sin dependencias en producción ni paso de compilación.

## Desarrollo y publicación

```sh
python3 -m http.server 8000
node --test
```

Abre <http://localhost:8000/>. El sitio presupone la raíz del dominio. En el repositorio **workEmi/workemi.github.io**, GitHub Pages debe servir `main` desde la raíz. Plan Bocado y Roldán se publican por separado; la demo de ropa vive en `/demos/ev/` y no registra compras, pagos ni pujas reales. `404.html` lo usa GitHub Pages para rutas desconocidas.

## Actualizar contenido

- La marca visible en la navegación está en `brand.js` (prefijo enfatizado, sufijo y monograma). Si cambia, sincroniza los textos HTML de respaldo, el manifest, los metadatos, los iconos y la ficha de paquetes. Mantén el nombre personal en la biografía, el contacto y las firmas de los artículos.
- El escaparate usa CSS Scroll-driven Animations y View Transitions para las páginas compatibles. Sin esas API se conserva el diseño estático; con «Reducir movimiento» tampoco se fija ni anima el escaparate.

- Correo, Instagram y TikTok están en `contact.mjs`. Un valor vacío oculta su enlace. Si cambias el correo o Instagram, actualiza también los datos públicos en JSON-LD. Si cambias el número, actualiza igualmente los vínculos directos de WhatsApp en `index.html`, el PDF y los datos estructurados.
- Revisa que los precios de `index.html`, del catálogo JSON-LD y de `assets/paquetes-web-xalapa.pdf` coincidan. Las respuestas del marcado FAQPage deben duplicar fielmente las visibles. No se publican reseñas ni métricas inventadas.
- Si se compra un dominio propio, configurar primero el dominio y HTTPS en Pages; después actualizar canonical, URL e imagen de Open Graph/Twitter, referencias JSON-LD, robots y sitemap. Tras publicar, se puede verificar la propiedad y enviar `sitemap.xml` en Search Console. El marcado no garantiza resultados enriquecidos ni posicionamiento.
- El sitio no envía formularios al servidor. Genera una vista previa en el navegador y abre WhatsApp solo cuando el visitante lo pide. La preferencia de tema se guarda en localStorage.
- Las capturas enlazadas de las demos están en `assets/fastfood.webp`, `assets/roldan.webp` y `assets/ev.webp`. Manrope se distribuye con su [licencia OFL](assets/manrope-OFL.txt).
- Para mostrar tu foto, reemplaza el marcador `assets/emiliano.webp` por un retrato cuadrado en WebP (480 × 480 px recomendado). No necesitas cambiar la ruta.
- Edita o retira la oferta en el bloque de `index.html` que contiene `id="launch-title"`. Cuando se ocupen los cinco lugares, retira el bloque; el sitio no lleva un contador.
- Las guías usan HTML estático en `blog/`. Al agregar una guía, pon su URL en `blog/index.html` y en `sitemap.xml`, con su canonical y datos estructurados en su propio HTML.

## Verificación y medición

- **Search Console:** la etiqueta de verificación de la propiedad de prefijo de URL está en el `<head>` de `index.html`. En Search Console, pulsa **Verificar** con la cuenta propietaria y luego envía `sitemap.xml`. Conserva la etiqueta para mantener la verificación.
- **Microsoft Clarity:** `clarityProjectId` en `analytics.mjs` identifica el proyecto activo; déjalo vacío para desactivar la medición. Solo carga en la portada y las demos personalizadas con referencia válida, después de aceptar la medición. Los formularios se marcan para enmascaramiento. La referencia aleatoria se incluye como etiqueta `prospect_ref`; el visitante puede retirar el permiso en el pie de página.

## Panel de prospección

1. Abre [`/admin/`](https://workemi.github.io/admin/) en HTTPS (o localhost). Crea una contraseña local de 12 caracteres o más. Solo se guarda un verificador PBKDF2 con sal: **no es autenticación** ni cifra los prospectos ni la clave API. Cada navegador tiene su propio panel y no hay sincronización. No uses un dispositivo compartido; exporta un respaldo antes de borrar datos.
2. Busca por giro y zona con **OpenStreetMap/Overpass**, sin clave. La fuente comunitaria no garantiza cobertura ni tiempos de respuesta. Las búsquedas cubren radios orientativos alrededor de Xalapa, Coatepec, Banderilla, Emiliano Zapata y Xico, con hasta 240 fichas por consulta. El mapa muestra hasta 10 paradas de OSM guardadas y una ruta orientativa en línea recta, no indicaciones viales.
3. Para **Google Places API (New)**, habilita facturación y Places API (New), crea una clave exclusiva y restringida a la API y al origen de tu sitio con el tipo de restricción que tu configuración permita. No uses desde el navegador una clave de servidor o sin restricciones. Si Google rechaza la solicitud desde el navegador, sigue usando OSM; no levantes la restricción para hacerlo funcionar. Limita las cuotas y pon alertas de presupuesto (las alertas no cortan el consumo). La clave queda solo en el almacenamiento local del navegador y se manda a Google en el encabezado de las consultas.
4. Los campos `websiteUri`, `nationalPhoneNumber`, `rating`, `userRatingCount` y `regularOpeningHours` activan [Text Search Enterprise](https://developers.google.com/maps/documentation/places/web-service/text-search#fieldmask), el nivel mínimo que incluye esos datos; fotos y coordenadas no lo elevan más. Según la [tarifa global](https://developers.google.com/maps/billing-and-pricing/pricing), Enterprise tiene hasta 1,000 solicitudes mensuales sin cargo y el primer tramo pagado es USD 35 por 1,000 solicitudes. Verifica el precio de tu cuenta; cada página cuenta como otra solicitud. Google solo se consulta al elegirlo.
5. **Sin web registrada** significa que las fuentes consultadas no listan un sitio, no que se probó que no existe. Comprueba el nombre, la zona y los enlaces manualmente; una respuesta opaca de navegador no verifica un dominio. No se contacta ni se envía automáticamente. Un teléfono mexicano de 10 dígitos solo es candidato a WhatsApp, no indica que esté registrado.
6. Guarda datos de OpenStreetMap o añade un prospecto confirmado por otra fuente independiente. Según las [políticas de Places](https://developers.google.com/maps/documentation/places/web-service/policies), los resultados de Google se muestran temporalmente, separados del mapa OSM, sin guardarlos ni exportarlos. Con ambas fuentes se deduplican por teléfono o nombre y cercanía. La ficha de Google puede preparar un borrador temporal tras revisar que el contacto sea comercial. El historial, exclusión y exportaciones se aplican a los prospectos guardados.
7. Prepara el mensaje, revísalo, abre correo o WhatsApp y registra el envío si efectivamente lo hiciste. Marca **No contactar** o **No interesado** cuando corresponda. Los seguimientos a 3 y 7 días solo se ofrecen para **Contactado** y no se envían solos. Las tasas A/B cuentan primeras conversaciones y respuestas de la semana en curso. El CSV intercambia solo prospectos; el JSON incluye plantillas.

Los enlaces a demos incluyen nombre comercial en la URL, UTM y una referencia aleatoria. Comparte el enlace solo con su destinatario; no pongas datos personales en el nombre ni uses la demo como si fuera el sitio oficial. Ni la meta `noindex` ni robots.txt son barreras de seguridad; un buscador al que se impide rastrear no puede leer la meta.

## Decisiones de diseño

- [NN/g: Homepage Design](https://www.nngroup.com/articles/homepage-design-principles/): explicar de inmediato para quién es el servicio y dar acceso a las tareas principales. Una acción principal para quien ya quiere cotizar, demos visibles para quien todavía está comparando.
- [Google Search Central: Guía de SEO](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): contenido descriptivo en HTML, direcciones canónicas, navegación sencilla y mapa del sitio.
- [web.dev: rendimiento y conversión](https://web.dev/articles/how-can-performance-improve-conversion): sin dependencias externas de ejecución, una tipografía local, capturas WebP y carga diferida. No se asume que las puntuaciones de laboratorio equivalgan a conversiones reales.
