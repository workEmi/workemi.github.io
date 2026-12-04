import assert from "node:assert/strict";
import test from "node:test";
import { contactLinks, dedupe, demoLink, due, messageFor, overpassQuery, parseOSM, parsePlaces, phoneMX, score, webStatus } from "./prospect.mjs";
import { clean, exportCSV, importCSV, weekly } from "./storage.mjs";

const lead = { name: "Café & Té", sector: "comida", ref: "random-1", phone: "2281234567" };

test("Overpass devuelve contactos de nodos y geometrías; abarca Xalapa y los giros", () => {
  assert.match(overpassQuery("otros", "todas"), /fitness_centre/);
  assert.match(overpassQuery("estetica", "Xalapa"), /19\.5438/);
  const rows = parseOSM({ elements: [
    { id: 1, type: "node", tags: { name: lead.name, phone: "+52 228 123 4567", website: "cafeyte.mx", "contact:website": "facebook.com/cafeyte" }, lat: 19, lon: -96 },
    { id: 2, type: "way", tags: { name: "Ejemplo", "contact:email": "ventas@example.org" }, center: { lat: 20, lon: -97 } },
    { id: 3, type: "node", tags: {} },
  ] }, "comida");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].phone, lead.phone);
  assert.equal(rows[0].website, "cafeyte.mx");
  assert.equal(rows[1].lat, 20);
  assert.equal(rows[1].email, "ventas@example.org");
});

test("Places New interpreta campos con fixture; dedupe usa teléfono, acentos y distancia", () => {
  const [google] = parsePlaces({ places: [{ id: "place", displayName: { text: lead.name }, location: { latitude: 19, longitude: -96 },
    websiteUri: "https://cafeyte.mx", rating: 4.6, userRatingCount: 14, photos: [{ name: "photo" }] }] }, "comida");
  assert.equal(google.rating, 4.6);
  assert.equal(google.photos, true);
  const rows = dedupe([{ ...lead, name: "Cafe y Te", source: "osm", id: "osm-1", lat: 19, lon: -96 },
    { ...google, name: "Café y Té" }, { ...lead, id: "osm-2", name: "Duplicado" }, { ...google, id: "google-far", lon: -97 }]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].alternateWebsite, "https://cafeyte.mx");
});

test("clasificación honesta y prioridad de un prospecto sin web registrada", () => {
  assert.equal(webStatus(""), "Sin web registrada");
  assert.match(webStatus("http://m.facebook.com/demo"), /^Solo redes/);
  assert.match(webStatus("cafeyte.mx"), /^Tiene web/);
  assert.equal(webStatus("javascript:alert(1)"), "Enlace no verificable");
  assert.ok(score({ ...lead, reviews: 150, rating: 4.8 }) > score({ ...lead, website: "cafeyte.mx", hours: true }));
});

test("plantillas A/B, giro, URL codificada y WhatsApp MX con exclusión voluntaria", () => {
  const a = messageFor(lead, "A");
  const b = messageFor({ ...lead, rating: 4.6, reviews: 14 }, "B");
  const url = new URL(demoLink(lead, "A"));
  assert.equal(url.pathname, "/fastfood-demo/");
  assert.equal(url.searchParams.get("negocio"), "Café & Té");
  assert.equal(url.searchParams.get("ref"), lead.ref);
  assert.notEqual(a, b);
  assert.match(b, /4\.6\/5 con 14 reseñas/);
  assert.match(a, /no te vuelvo a escribir/);
  assert.match(messageFor(lead, "A", { comida: { A: "Hola {negocio}" } }), /https:\/\/workemi/);
  const links = contactLinks({ ...lead, phone: "+52 1 228 123 4567", email: "hello+sales@example.org" }, a);
  assert.equal(new URL(links.whatsapp).pathname, "/522281234567");
  assert.equal(new URL(links.whatsapp).searchParams.get("text"), a);
  assert.match(links.mail, /^mailto:hello%2Bsales/);
  assert.equal(phoneMX("not a phone"), "");
});

test("seguimiento no se duplica ni aparece cuando el negocio ya respondió", () => {
  const p = { status: "Contactado", history: [{ date: "2026-01-01T00:00:00Z", step: 0 }] };
  const date = Date.parse("2026-01-08T00:00:00Z");
  assert.equal(due(p, date), 3);
  p.history.push({ date: "2026-01-04T00:00:00Z", step: 3 });
  assert.equal(due(p, date), 7);
  p.status = "Respondió";
  assert.equal(due(p, date), 0);
});

test("CSV protege celdas, conserva estados e historial y no admite fichas de Google guardadas", () => {
  const row = clean({ ...lead, name: '=PASO("uno"), sí', source: "osm", status: "No contactar", lat: 19.5, lon: -96.8,
    history: [{ variant: "A", step: 0, date: "2026-01-01T10:00:00Z" }], alternateWebsite: "google-only.example.org" });
  const csv = exportCSV([row]);
  assert.match(csv, /"'=PASO/);
  assert.doesNotMatch(csv, /google-only/);
  assert.deepEqual(clean(importCSV(csv)[0]), row);
  assert.equal(clean({ ...lead, source: "google" }), null);
});

test("la semana contabiliza el primer contacto y el cierre con monto", () => {
  const now = new Date(2026, 11, 4, 12);
  const yesterday = new Date(2026, 11, 3, 12).toISOString();
  const sample = [{ status: "Cliente", closed: yesterday, responded: yesterday, amount: 2500, history: [{ variant: "B", step: 0, date: yesterday }] }];
  assert.deepEqual(weekly(sample, now), { contacted: 1, wins: 1, amount: 2500, variants: [{ variant: "A", replies: 0, total: 0 }, { variant: "B", replies: 1, total: 1 }] });
});
