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

- **Search Console:** en el `<head>` de `index.html`, reemplaza el comentario de Google Search Console por la etiqueta `<meta name="google-site-verification" content="…">` exacta que te entregue Google para la propiedad de prefijo de URL. No publiques una etiqueta con el valor vacío. Al verificar, envía `sitemap.xml` desde Search Console.
- **Microsoft Clarity:** deja `clarityProjectId` vacío en `analytics.mjs` hasta tener un proyecto y revisar tus obligaciones de privacidad. El script de terceros se carga solo en el portafolio y después de aceptar la medición. No se envían campos del formulario como eventos: se registran solo `whatsapp_click` y `contact_click`. El formulario se marca para enmascaramiento. El visitante puede retirar el permiso en el pie de página.

## Decisiones de diseño

- [NN/g: Homepage Design](https://www.nngroup.com/articles/homepage-design-principles/): explicar de inmediato para quién es el servicio y dar acceso a las tareas principales. Una acción principal para quien ya quiere cotizar, demos visibles para quien todavía está comparando.
- [Google Search Central: Guía de SEO](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): contenido descriptivo en HTML, direcciones canónicas, navegación sencilla y mapa del sitio.
- [web.dev: rendimiento y conversión](https://web.dev/articles/how-can-performance-improve-conversion): sin dependencias externas de ejecución, una tipografía local, capturas WebP y carga diferida. No se asume que las puntuaciones de laboratorio equivalgan a conversiones reales.
