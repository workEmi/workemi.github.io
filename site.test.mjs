import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { clarityProjectId } from "./analytics.mjs";
import { contact } from "./contact.mjs";

const load = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const structuredData = (html) => Array.from(
  html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ([, source]) => JSON.parse(source),
).flatMap((entry) => entry["@graph"] || [entry]);

test("la portada presenta la demo E&V existente y la verificación de Google en el head", () => {
  const home = load("./index.html");
  assert.match(home, /href="\/demos\/ev\/"/);
  assert.match(home, /src="\/assets\/ev\.webp"/);
  assert.ok(existsSync(new URL("./assets/ev.webp", import.meta.url)));
  assert.match(load("./demos/ev/index.html"), /SIN COMPRAS REALES/);
  const head = home.match(/<head>([\s\S]*?)<\/head>/)[1].replace(/<!--[\s\S]*?-->/g, "");
  assert.match(head, /<meta name="google-site-verification" content="ixcV58gArpQiXXyenNNRSqndMUz1NAaSJN83z26-QKI"\s*\/>/);
  const data = structuredData(home);
  assert.equal(data.find((item) => item["@type"] === "ProfessionalService").name, "WWWow");
  assert.equal(data.find((item) => item["@type"] === "Person").name, "Emiliano");
  assert.equal(JSON.parse(load("./site.webmanifest")).short_name, "WWWow");
});

test("cada guía publicada tiene canonical, ruta estructurada y enlaces de cotización", () => {
  const index = load("./blog/index.html");
  const sitemap = load("./sitemap.xml");
  const links = Array.from(index.matchAll(/href="(\/blog\/[a-z-]+\/)"/g), ([, link]) => link);
  assert.equal(new Set(links).size, 3);
  for (const link of links) {
    const url = "https://workemi.github.io" + link;
    const html = load("." + link + "index.html");
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
    assert.match(html, /href="\/#paquetes"/);
    assert.match(html, /href="\/#contacto"/);
    const data = structuredData(html);
    assert.equal(data.find((item) => item["@type"] === "BlogPosting").mainEntityOfPage, url);
    assert.equal(data.find((item) => item["@type"] === "BreadcrumbList").itemListElement.at(-1).item, url);
  }
});

test("el correo de contacto coincide con los datos estructurados y Clarity está configurado", () => {
  const service = structuredData(load("./index.html")).find((item) => item["@type"] === "ProfessionalService");
  assert.equal(service.email, contact.email);
  assert.equal(contact.email, "egm.work.xy@gmail.com");
  assert.equal(clarityProjectId, "znjq9r6il6");
});

test("el escaparate tiene una captura local de cada demo sin duplicar los nombres accesibles", () => {
  const showcase = load("./index.html").match(/<div class="hero-scene wrap" aria-hidden="true">([\s\S]+?)<div class="value-band">/)[1];
  const captures = [...showcase.matchAll(/<img src="(\/assets\/[\w-]+\.webp)"[^>]+alt=""/g)];
  assert.deepEqual(captures.map((match) => match[1]).sort(), ["/assets/ev.webp", "/assets/fastfood.webp", "/assets/roldan.webp"]);
  for (const [, capture] of captures) assert.ok(existsSync(new URL("." + capture, import.meta.url)));
});

test("el pie de portada y blog enlaza al panel sin incorporarlo al índice", () => {
  for (const path of ["./index.html", "./blog/index.html"]) {
    const footer = load(path).match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)[1];
    assert.match(footer, /<a[^>]*href="\/admin\/" rel="nofollow">Acceso al panel<\/a>/);
  }
  assert.match(load("./admin/index.html"), /<meta name="robots" content="noindex,nofollow">/);
  assert.match(load("./robots.txt"), /^Disallow: \/admin\/$/m);
  assert.doesNotMatch(load("./sitemap.xml"), /<loc>[^<]*\/admin\//);
});
