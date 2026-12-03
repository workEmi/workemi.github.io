# Emiliano — Diseñador web de negocios

Portafolio comercial para Xalapa, Veracruz, en [workemi.github.io](https://workemi.github.io/). HTML, CSS y JavaScript estáticos, sin dependencias en producción ni paso de compilación.

## Desarrollo y publicación

```sh
python3 -m http.server 8000
node --test contact.test.mjs
```

Abre <http://localhost:8000/>. El sitio presupone la raíz del dominio. En el repositorio **workEmi/workemi.github.io**, GitHub Pages debe servir `main` desde la raíz. Las dos demos son sitios de proyectos que se publican por separado. `404.html` lo usa GitHub Pages para rutas desconocidas.

## Actualizar contenido

- Correo, Instagram y TikTok están en `contact.mjs`. Un valor vacío oculta su enlace. Si cambias el correo o Instagram, actualiza también los datos públicos en JSON-LD. Si cambias el número, actualiza igualmente los vínculos directos de WhatsApp en `index.html`, el PDF y los datos estructurados.
- Revisa que los precios de `index.html`, del catálogo JSON-LD y de `assets/paquetes-web-xalapa.pdf` coincidan. Las respuestas del marcado FAQPage deben duplicar fielmente las visibles. No se publican reseñas ni métricas inventadas.
- Si se compra un dominio propio, configurar primero el dominio y HTTPS en Pages; después actualizar canonical, URL e imagen de Open Graph/Twitter, referencias JSON-LD, robots y sitemap. Tras publicar, se puede verificar la propiedad y enviar `sitemap.xml` en Search Console. El marcado no garantiza resultados enriquecidos ni posicionamiento.
- El sitio no envía formularios al servidor. Genera una vista previa en el navegador y abre WhatsApp solo cuando el visitante lo pide. La preferencia de tema se guarda en localStorage.
- `assets/fastfood.webp` y `assets/roldan.webp` son capturas de las demos enlazadas. E&V se muestra como un proyecto sin enlace público. Manrope se distribuye con su [licencia OFL](assets/manrope-OFL.txt).

## Decisiones de diseño

- [NN/g: Homepage Design](https://www.nngroup.com/articles/homepage-design-principles/): explicar de inmediato para quién es el servicio y dar acceso a las tareas principales. Una acción principal para quien ya quiere cotizar, demos visibles para quien todavía está comparando.
- [Google Search Central: Guía de SEO](https://developers.google.com/search/docs/fundamentals/seo-starter-guide): contenido descriptivo en HTML, direcciones canónicas, navegación sencilla y mapa del sitio.
- [web.dev: rendimiento y conversión](https://web.dev/articles/how-can-performance-improve-conversion): sin dependencias externas de ejecución, una tipografía local, capturas WebP y carga diferida. No se asume que las puntuaciones de laboratorio equivalgan a conversiones reales.
