export const zones = {
  Xalapa: [19.5438, -96.9102, 7000],
  Coatepec: [19.4523, -96.9615, 4800],
  Banderilla: [19.5889, -96.9352, 3500],
  "Emiliano Zapata": [19.4586, -96.8042, 8500],
  Xico: [19.4186, -97.0086, 4500],
};

export const sectors = {
  comida: ["Comida / restaurante", "amenity", "restaurant|fast_food|cafe|food_court", "/fastfood-demo/"],
  estetica: ["Estética / barbería", "shop", "hairdresser|beauty|nail_salon|massage|cosmetics", "/roldan-demo/"],
  ropa: ["Ropa / boutique", "shop", "clothes|boutique|shoes|fashion", "/demos/ev/"],
  otros: ["Otros negocios", "shop", "hardware|doityourself|florist|optician", "/"],
};
export const states = ["Nuevo", "Contactado", "Respondió", "Cliente", "No interesado", "No contactar"];
export const placeFields = "nextPageToken,places.id,places.displayName,places.websiteUri,places.nationalPhoneNumber,places.rating,places.userRatingCount,places.formattedAddress,places.location,places.types,places.regularOpeningHours,places.photos,places.googleMapsUri,places.attributions";
export const network = "https://workemi.github.io";

export function phoneMX(value = "") {
  return String(value).split(/[;,/]/).map((part) =>
    part.replace(/^\s*\(?(?:01|044|045)\)?\s*/, "").replace(/\D/g, "").replace(/^(?:0052|52)1?(?=\d{10}$)/, "")
  ).find((part) => /^\d{10}$/.test(part)) || "";
}

export function websiteURL(value) {
  if (!value) return null;
  try {
    const raw = String(value).trim();
    const url = new URL(/^[\w+.-]+:\/\//.test(raw) ? raw : "https://" + raw);
    return /^https?:$/.test(url.protocol) && !url.username && !url.password && /\.[a-z]{2,}$/i.test(url.hostname) ? url : null;
  } catch { return null; }
}

export function webStatus(value) {
  if (!value) return "Sin web registrada";
  const url = websiteURL(value);
  if (!url) return "Enlace no verificable";
  return /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|linktr\.ee|linktree\.com|wa\.me|whatsapp\.com|tiktok\.com|youtube\.com|x\.com|twitter\.com|beacons\.ai|bio\.link|bit\.ly|goo\.gl|maps\.app\.goo\.gl)$/.test(url.hostname)
    ? "Solo redes o enlace corto" : "Tiene web (no verificada)";
}

export function overpassQuery(sector, area) {
  const [, tag, kinds] = sectors[sector];
  const regions = area === "todas" ? Object.values(zones) : [zones[area]];
  const filters = regions.flatMap(([lat, lon, radius]) => {
    const around = `(around:${radius},${lat},${lon})[name]`;
    const filter = (key, values) => `nwr${around}["${key}"~"^(${values})$"];`;
    return [filter(tag, kinds), ...(sector === "otros" ? [filter("amenity", "clinic|dentist|doctors|veterinary"), filter("leisure", "fitness_centre|sports_centre")] : []), ...(sector === "estetica" ? [filter("leisure", "spa")] : [])];
  });
  return `[out:json][timeout:25];(${filters.join("")});out center 240;`;
}

export function parseOSM(data, sector) {
  return (data.elements || []).filter((entry) => entry.tags?.name).map(({ id, type, tags, lat, lon, center }) => ({
    id: `osm-${type}-${id}`, source: "osm", sector, name: tags.name,
    phone: phoneMX(tags["contact:whatsapp"] || tags["contact:phone"] || tags.phone),
    website: [tags["contact:website"], tags.website, tags.url, tags["contact:facebook"], tags["contact:instagram"], tags.facebook, tags.instagram].filter(Boolean).sort((a, b) => Number(webStatus(b).startsWith("Tiene web")) - Number(webStatus(a).startsWith("Tiene web")))[0] || "",
    email: tags["contact:email"] || tags.email || "", hours: Boolean(tags.opening_hours),
    address: [tags["addr:street"], tags["addr:housenumber"], tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(" "),
    lat: lat ?? center?.lat, lon: lon ?? center?.lon, maps: `https://www.openstreetmap.org/${type}/${id}`,
  }));
}

export function parsePlaces(data, sector) {
  return (data.places || []).filter((entry) => entry.id && entry.displayName?.text).map((p) => ({
    id: `google-${p.id}`, source: "google", sector, name: p.displayName.text,
    phone: phoneMX(p.nationalPhoneNumber), rating: p.rating, reviews: p.userRatingCount, website: p.websiteUri || "",
    address: p.formattedAddress || "", lat: p.location?.latitude, lon: p.location?.longitude,
    hours: Boolean(p.regularOpeningHours), photos: Boolean(p.photos?.length), maps: p.googleMapsUri,
    types: p.types || [], attributions: p.attributions || [],
  }));
}

export function distance(a, b) {
  if (![a.lat, a.lon, b.lat, b.lon].every(Number.isFinite)) return Infinity;
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

const normalizedName = (name) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\d]/gu, "");
export function dedupe(rows) {
  const result = [];
  for (const row of rows) {
    const existing = result.find((other) => other.id === row.id ||
      (row.phone && row.phone === other.phone) ||
      (normalizedName(row.name) === normalizedName(other.name) && distance(row, other) < 180));
    if (!existing) result.push({ ...row });
    else {
      if (existing.source !== row.source) existing.also = row.source;
      if (webStatus(row.website).startsWith("Tiene web")) existing.alternateWebsite = row.website;
    }
  }
  return result;
}

export function score(lead) {
  const state = webStatus(lead.alternateWebsite || lead.website);
  return (state.startsWith("Sin web") ? 42 : state.startsWith("Solo redes") ? 32 : 0) +
    (lead.phone ? 15 : 0) + (lead.email ? 6 : 0) +
    Math.min(18, Math.round(Math.log2(1 + (lead.reviews || 0)) * 3)) +
    ((lead.rating || 0) >= 4 ? 8 : 0) + (!lead.hours ? 5 : 0) +
    (lead.source === "google" && !lead.photos ? 5 : 0);
}

const benefit = {
  comida: "mostrar tu menú y recibir pedidos por WhatsApp",
  estetica: "mostrar servicios y facilitar que te pidan una cita",
  ropa: "mostrar prendas y tallas en un catálogo fácil de compartir",
  otros: "presentar tus servicios y facilitar las cotizaciones",
};
const optOut = "Si no te interesa, dime y no te vuelvo a escribir.";
export const templates = Object.fromEntries(Object.entries(benefit).map(([key, value]) => [key, {
  A: `Hola, equipo de {negocio}. Soy Emiliano de WWWow, en Xalapa. Les comparto una idea para ${value}: {demo}\n\n¿Les interesa que les cuente cómo se adaptaría a su negocio?`,
  B: `Hola, {negocio}. Soy Emiliano de WWWow. ¿Les serviría una página para ${value}? {resenas}Aquí pueden ver un ejemplo: {demo}\n\nSi les sirve, les paso una propuesta breve.`,
}]));
export const followups = {
  3: "Hola, {negocio}. Soy Emiliano de WWWow. Les dejo de nuevo la muestra por si les sirve: {demo}. ¿Quieren que les pase una idea de precio?",
  7: "Hola, {negocio}. Cierro el seguimiento para no quitarles tiempo. Si más adelante quieren una página, aquí está la muestra: {demo}. Gracias.",
};

export function demoLink(lead, variant) {
  const url = new URL(sectors[lead.sector]?.[3] || "/", network);
  if (url.pathname !== "/") url.searchParams.set("negocio", lead.name);
  url.searchParams.set("utm_source", "wwow_prospeccion");
  url.searchParams.set("utm_medium", "contacto_directo");
  url.searchParams.set("utm_campaign", lead.sector);
  url.searchParams.set("utm_content", variant);
  url.searchParams.set("ref", lead.ref || "muestra");
  if (url.pathname === "/") url.hash = "portafolio";
  return url.href;
}

export function messageFor(lead, variant, overrides = {}, followup = 0) {
  const source = followups[followup] || overrides[lead.sector]?.[variant] || templates[lead.sector]?.[variant] || templates.otros.A;
  const url = demoLink(lead, variant);
  const replacements = { negocio: lead.name, demo: url, rating: lead.rating ?? "", opiniones: lead.reviews ?? "",
    resenas: lead.rating > 0 && lead.reviews > 0 ? `Vi su puntuación de ${lead.rating}/5 con ${lead.reviews} reseñas en Google. ` : "" };
  const text = source.replace(/\{(negocio|demo|rating|opiniones|resenas)\}/g, (_, token) => replacements[token]).trim();
  return [text, ...(text.includes(url) ? [] : [url]), ...(text.includes(optOut) ? [] : [optOut])].join("\n\n");
}

export function contactLinks(lead, message) {
  const subject = encodeURIComponent("Una idea web para " + lead.name);
  const body = encodeURIComponent(message);
  const phone = phoneMX(lead.phone);
  const email = /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(lead.email || "") ? encodeURIComponent(lead.email) : "";
  return {
    whatsapp: phone ? `https://wa.me/52${phone}?text=${body}` : "",
    mail: email ? `mailto:${email}?subject=${subject}&body=${body}` : "",
    gmail: email ? `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}&body=${body}` : "",
  };
}

export function due(lead, now = Date.now()) {
  if (lead.status !== "Contactado" || !lead.history?.length) return 0;
  const initial = lead.history.find((item) => !item.step);
  if (!initial) return 0;
  const elapsed = (now - Date.parse(initial.date)) / 86400000;
  if (elapsed >= 3 && !lead.history.some((item) => item.step === 3)) return 3;
  const third = lead.history.find((item) => item.step === 3);
  if (elapsed >= 7 && third && (now - Date.parse(third.date)) / 86400000 >= 2 && !lead.history.some((item) => item.step === 7)) return 7;
  return 0;
}
