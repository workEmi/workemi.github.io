import { contactLinks, dedupe, demoLink, distance, due, messageFor, score, sectors, states, templates, websiteURL, webStatus, zones } from "./prospect.mjs";
import { searchOSM, searchPlaces } from "./providers.mjs";
import { clean, exportCSV, importCSV, weekly } from "./storage.mjs";

const $ = (s) => document.querySelector(s);
const prefix = "wwow-prospect-";
const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const placesTerms = { comida: "restaurantes, taquerías y cafeterías", estetica: "estéticas, barberías y salones de belleza", ropa: "tiendas de ropa y boutiques", otros: "gimnasios, clínicas o ferreterías" };
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) { localStorage.setItem(prefix + key, JSON.stringify(value)); }
let rows = read("pipeline", []).map(clean).filter(Boolean);
let overrides = read("templates", {});
let osm = [], google = [], next = "", query, busy = false;
let map, routeLayer;
const gate = $("#gate"), workspace = $("#workspace"), search = $("#search"), keyForm = $("#key-form"), edit = $("#templates");

function el(tag, content = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
}
function button(label, action, primary = false) {
  const node = el("button", label, primary ? "button small" : "button secondary small");
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}
function link(label, href) {
  const node = el("a", label);
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}
const option = (label, value) => new Option(label, value);
for (const select of document.querySelectorAll("select[name=sector]")) {
  select.replaceChildren(...Object.entries(sectors).map(([value, [label]]) => option(label, value)));
}
search.elements.zone.replaceChildren(...Object.keys(zones).map((zone) => option(zone, zone)), option("Xalapa y alrededores", "todas"));
search.elements.zone.value = "todas";

async function digest(password, salt) {
  const input = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: Uint8Array.from(salt), iterations: 210000, hash: "SHA-256" }, input, 256);
  return Array.from(new Uint8Array(hash)).join(".");
}
function lock(locked) {
  gate.hidden = !locked;
  workspace.hidden = locked;
  $("#lock").hidden = locked;
  $("#gate-title").textContent = read("gate", null) ? "Acceso local" : "Crea tu contraseña local";
  gate.elements.password.autocomplete = read("gate", null) ? "current-password" : "new-password";
  if (locked) {
    sessionStorage.removeItem(prefix + "open");
    gate.reset();
  } else {
    sessionStorage.setItem(prefix + "open", "yes");
    renderPipeline();
  }
}
gate.addEventListener("submit", async (event) => {
  event.preventDefault();
  const notice = $("#gate-error");
  const submit = gate.querySelector("button");
  submit.disabled = true;
  try {
    const record = read("gate", null);
    const salt = record?.salt || Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await digest(gate.elements.password.value, salt);
    if (record && hash !== record.hash) { notice.textContent = "La contraseña no coincide."; return; }
    if (!record) save("gate", { salt, hash });
    notice.textContent = "";
    gate.reset();
    lock(false);
    search.elements.sector.focus();
  } catch { notice.textContent = "Usa HTTPS y permite el almacenamiento local para abrir el panel."; }
  finally { submit.disabled = false; }
});
$("#lock").addEventListener("click", () => {
  google = []; osm = []; next = ""; query = undefined;
  keyForm.reset(); renderResults(); lock(true);
});

keyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const key = keyForm.elements.key.value.trim();
  if (!key) return;
  save("places", key);
  keyForm.reset();
  $("#result-message").textContent = "Clave guardada en este navegador.";
});
$("#clear-key").addEventListener("click", () => {
  localStorage.removeItem(prefix + "places");
  keyForm.reset();
  $("#result-message").textContent = "Clave eliminada de este navegador.";
});
function updateSearch() {
  $("#term-field").hidden = search.elements.source.value === "osm";
  search.elements.term.placeholder = placesTerms[search.elements.sector.value];
}
search.addEventListener("change", updateSearch);
updateSearch();

async function runSearch(more = false) {
  if (busy || (more && !next)) return;
  if (!more) {
    const values = Object.fromEntries(new FormData(search));
    query = { ...values, term: values.term.trim() || placesTerms[values.sector] };
    osm = []; google = []; next = "";
  }
  const q = query;
  busy = true;
  search.querySelector("button").disabled = true;
  $("#lock").disabled = true;
  $("#result-message").textContent = "Buscando negocios…";
  const requested = [];
  if (!more && q.source !== "google") requested.push(["OpenStreetMap", searchOSM(q.sector, q.zone).then((results) => { osm = results; })]);
  if (q.source !== "osm") {
    const key = read("places", "");
    requested.push(["Google Places", key ? searchPlaces(key, q.sector, q.term, q.zone, more ? next : "").then((result) => {
      google = dedupe([...google, ...result.rows]); next = result.next;
    }) : Promise.reject(new Error("guarda una clave API restringida para habilitar la búsqueda"))]);
  }
  const result = await Promise.allSettled(requested.map(([, request]) => request));
  const failures = result.flatMap((item, i) => item.status === "rejected" ? [`${requested[i][0]}: ${item.reason.message || "no disponible"}.`] : []);
  $("#result-message").textContent = [`${osm.length} de OpenStreetMap y ${google.length} de Google antes de deduplicar. Comprueba cualquier ficha antes de contactar.`, ...failures].join(" ");
  busy = false;
  search.querySelector("button").disabled = false;
  $("#lock").disabled = false;
  renderResults();
  renderPipeline();
}
search.addEventListener("submit", (event) => { event.preventDefault(); runSearch(); });
$("#more").addEventListener("click", () => runSearch(true));
$("#show-web").addEventListener("change", renderResults);

const eligible = (lead) => /^(Sin web|Solo redes)/.test(webStatus(lead.alternateWebsite || lead.website));
const blocked = (lead) => ["No contactar", "No interesado"].includes(lead.status);
const byScore = (a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "es");
function savedMatch(lead) {
  return rows.find((saved) => dedupe([saved, lead]).length === 1);
}
function checkLinks(lead, wrapper) {
  wrapper.append(link("Comprobar nombre en Google", `https://www.google.com/search?q=${encodeURIComponent(lead.name + " " + (lead.address || query?.zone || "Xalapa Veracruz") + " sitio oficial")}`));
  const url = websiteURL(lead.alternateWebsite || lead.website);
  if (url) {
    wrapper.append(link("Abrir enlace registrado", url.href));
    if (webStatus(url.href).startsWith("Tiene web")) {
      const status = el("span", "", "hint");
      wrapper.append(button("Intentar comprobar dominio", async (event) => {
        const control = event.currentTarget;
        control.disabled = true;
        try {
          const response = await fetch(url.href, { mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(4000) });
          status.textContent = response.type === "opaque" ? "Respuesta opaca: el navegador no permite verificar el estado HTTP." :
            (response.ok ? "El sitio respondió." : `HTTP ${response.status}; revisa el enlace manualmente.`);
        } catch { status.textContent = "No se pudo comprobar. Eso no significa que el sitio no exista."; }
        finally { control.disabled = false; }
      }), status);
    }
  }
}
function renderResults() {
  const wrap = $("#results");
  wrap.replaceChildren();
  $("#osm-credit").hidden = !osm.length;
  $("#more").hidden = !next;
  const result = dedupe([...google, ...osm]).filter((lead) => $("#show-web").checked || eligible(lead)).sort(byScore);
  for (const lead of result) {
    const card = el("article", "", "card");
    const isGoogle = lead.source === "google";
    const original = osm.find((entry) => dedupe([entry, lead]).length === 1);
    const saved = savedMatch(lead);
    card.append(el("p", `${webStatus(lead.alternateWebsite || lead.website)} · Prioridad ${score(lead)}`, "badge"),
      el("h3", lead.name), el("p", lead.address || "Dirección no listada", "hint"));
    if (isGoogle) {
      const logo = el("img", "", "google-credit");
      Object.assign(logo, { src: "./vendor/google-maps.svg", alt: "Google Maps", width: 85 });
      card.append(logo);
      if (original) card.append(el("p", "Coincidencia en OpenStreetMap", "hint"));
      if (lead.rating) card.append(el("p", `${lead.rating}/5 · ${lead.reviews || 0} reseñas · ${!lead.hours || !lead.photos ? "Ficha sin horarios o fotos" : "Ficha con horarios y fotos"}`, "hint"));
      for (const credit of lead.attributions) {
        const url = websiteURL(credit.providerUri);
        card.append(url ? link(credit.provider, url.href) : el("p", credit.provider, "hint"));
      }
    }
    const sourceLink = websiteURL(lead.maps);
    if (sourceLink) card.append(link(isGoogle ? "Ver ficha en Google Maps" : "Ver ficha en OpenStreetMap", sourceLink.href));
    checkLinks(lead, card);
    if (saved) card.append(el("p", `En seguimiento: ${saved.status}`, "hint"));
    else if (original) card.append(button("Guardar ficha de OpenStreetMap", () => {
      add(original);
      renderResults();
      renderPipeline();
    }, true));
    if (isGoogle && !saved && eligible(lead)) {
      lead.ref ||= crypto.randomUUID();
      card.append(button("Preparar mensaje temporal", () => compose(lead, 0, true)),
        button("Volante con QR", () => flyer(lead, initialVariant(lead))));
      card.append(el("p", "Resultados de Google no se guardan ni se exportan.", "hint"));
    }
    wrap.append(card);
  }
  if (!result.length && query) wrap.append(el("p", "No se encontraron fichas visibles con este filtro.", "hint"));
}

function persist() { save("pipeline", rows); }
function add(data) {
  const row = clean(data);
  if (!row || savedMatch(row)) return false;
  rows.push(row); persist(); return true;
}
$("#manual").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const added = add({ ...Object.fromEntries(new FormData(form)), source: "manual", verified: true });
  $("#storage-message").textContent = added ? "Prospecto guardado." : "No se guardó: nombre vacío o coincidencia con un prospecto existente.";
  if (added) { form.reset(); renderPipeline(); renderResults(); }
});

function renderPipeline() {
  const pipeline = $("#pipeline");
  pipeline.replaceChildren();
  const week = weekly(rows);
  const stats = [["Contactados esta semana", week.contacted], ["Clientes cerrados esta semana", week.wins], ["Monto cerrado esta semana", money.format(week.amount)],
    ...week.variants.map(({ variant, replies, total }) => [`Respuestas variante ${variant}`, total ? `${Math.round(100 * replies / total)}% (${replies}/${total})` : "Sin muestra"])];
  $("#stats").replaceChildren(...stats.map(([label, val]) => {
    const node = el("div", "", "stat");
    node.append(el("strong", val), el("span", label, "hint"));
    return node;
  }));
  const list = rows.filter((lead) => !$("#due-only").checked || due(lead)).sort(byScore);
  if (!list.length) pipeline.append(el("p", $("#due-only").checked ? "No hay seguimientos pendientes hoy." : "Todavía no hay prospectos guardados.", "hint"));
  for (const lead of list) {
    const card = el("article", "", "card");
    const step = due(lead);
    const externalWeb = google.find((place) => !eligible(place) && dedupe([lead, place]).length === 1);
    const candidate = externalWeb ? { ...lead, alternateWebsite: externalWeb.alternateWebsite || externalWeb.website } : lead;
    card.append(el("p", `${webStatus(candidate.alternateWebsite || candidate.website)} · Prioridad ${score(candidate)}`, "badge"), el("h3", lead.name));
    const status = el("label", "Estado");
    const select = el("select");
    select.replaceChildren(...states.map((state) => option(state, state)));
    select.value = lead.status;
    select.addEventListener("change", () => {
      lead.status = select.value;
      if (["Respondió","Cliente","No interesado"].includes(lead.status)) lead.responded ||= new Date().toISOString();
      if (lead.status === "Cliente") lead.closed ||= new Date().toISOString();
      persist(); renderPipeline(); renderResults();
    });
    status.append(select); card.append(status);
    if (lead.status === "Cliente") {
      const label = el("label", "Monto cerrado (MXN)");
      const amount = el("input");
      Object.assign(amount, { type: "number", min: 0, max: 100000000, step: ".01", value: lead.amount });
      amount.addEventListener("change", () => {
        if (!amount.checkValidity()) { amount.reportValidity(); return; }
        lead.amount = Number(amount.value);
        persist(); renderPipeline();
      });
      label.append(amount); card.append(label);
    }
    if (!blocked(lead)) {
      checkLinks(candidate, card);
      if (eligible(candidate) && lead.status !== "Cliente") {
        const label = el("label", "Verifiqué por mi cuenta que no vi una web propia", "check");
        const confirm = el("input");
        Object.assign(confirm, { type: "checkbox", checked: lead.verified });
        const prepare = button(step ? `Preparar seguimiento de ${step} días` : "Preparar contacto", () => compose(lead, step), true);
        prepare.disabled = !lead.verified || (lead.status === "Contactado" && !step && lead.history.length > 0);
        confirm.addEventListener("change", () => { lead.verified = confirm.checked; persist(); renderPipeline(); });
        label.prepend(confirm);
        card.append(label, prepare, button("Volante con QR", () => flyer(lead)));
      }
    }
    if (lead.history.length) {
      const history = el("details");
      history.append(el("summary", "Registro de contacto"));
      for (const item of lead.history) history.append(el("p", `${new Date(item.date).toLocaleDateString("es-MX")} · Variante ${item.variant} · ${item.step ? `día ${item.step}` : "inicial"}`, "hint"));
      card.append(history);
    }
    if (lead.source === "osm") card.append(el("p", "© colaboradores de OpenStreetMap", "hint"));
    pipeline.append(card);
  }
}
$("#due-only").addEventListener("change", renderPipeline);

function initialVariant(lead) {
  return lead.history?.[0]?.variant || (lead.ref.charCodeAt(0) % 2 ? "A" : "B");
}

function compose(lead, step, temporary = false) {
  const content = $("#compose-content");
  const dlg = $("#compose");
  const variant = el("select");
  variant.replaceChildren(option("A", "A"), option("B", "B"));
  variant.value = initialVariant(lead);
  const variantLabel = el("label", "Variante");
  variantLabel.append(variant);
  const draft = el("textarea");
  draft.rows = 8;
  const draftLabel = el("label", "Mensaje editable");
  draftLabel.append(draft);
  draftLabel.style.width = "100%";
  const actions = el("div", "", "actions");
  const status = el("p", "", "hint");
  status.setAttribute("role", "status");
  const okay = el("input");
  okay.type = "checkbox";
  const verifyLabel = el("label", "Verifiqué que no vi sitio propio y es un contacto comercial público.");
  verifyLabel.prepend(okay);
  function preview() { draft.value = messageFor(lead, variant.value, overrides, step); refresh(); }
  function refresh() {
    actions.replaceChildren();
    if (temporary && !okay.checked) return;
    const fallback = messageFor(lead, variant.value, overrides, step);
    const url = demoLink(lead, variant.value);
    const optout = "Si no te interesa, dime y no te vuelvo a escribir.";
    const final = draft.value.trim() ? [draft.value.trim(), ...(draft.value.includes(url) ? [] : [url]), ...(draft.value.includes(optout) ? [] : [optout])].join("\n\n") : fallback;
    const channels = contactLinks(lead, final);
    for (const [key, label] of Object.entries({ whatsapp: "Abrir WhatsApp", gmail: "Abrir Gmail", mail: "Abrir correo" })) {
      if (channels[key]) actions.append(link(label, channels[key]));
    }
    actions.append(button("Copiar mensaje", () => copy(final, status)));
  }
  variant.addEventListener("change", preview);
  draft.addEventListener("input", refresh);
  okay.addEventListener("change", refresh);
  content.replaceChildren(el("h2", `Mensaje para ${lead.name}`), el("p", "Revisa la vista previa. Abrir WhatsApp o correo no envía ni registra el mensaje.", "hint"), variantLabel, draftLabel);
  if (temporary) content.append(verifyLabel, button("Volante con QR", () => flyer(lead, variant.value)));
  content.append(actions, status);
  if (!temporary) content.append(button("Registrar envío manual", () => {
    if (blocked(lead) || lead.history.some((entry) => entry.step === step)) return;
    lead.history.push({ step, variant: variant.value, date: new Date().toISOString() });
    if (lead.status === "Nuevo") lead.status = "Contactado";
    persist(); dlg.close(); renderPipeline(); renderResults();
  }, true));
  preview();
  dlg.showModal();
}

async function copy(value, status) {
  try { await navigator.clipboard.writeText(value); status.textContent = "Copiado."; }
  catch { status.textContent = "El navegador denegó la copia. Selecciona el texto y cópialo manualmente."; }
}
function flyer(lead, variant = lead.history?.[0]?.variant || "A") {
  const panel = $("#flyer-content");
  const url = demoLink(lead, variant);
  const qr = window.qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const image = el("div");
  image.innerHTML = qr.createSvgTag(4, 16);
  image.setAttribute("aria-hidden","true");
  panel.replaceChildren(el("p", "WWWow · DISEÑO WEB EN XALAPA"), el("h2", `Una idea web para ${lead.name}`),
    el("p", "Escanea el código para ver una demo y conoce el trabajo de Emiliano."), image, link("Ver demo", url),
    el("p", "workemi.github.io · WhatsApp: 228 215 9353"));
  $("#flyer").showModal();
}
$("#flyer").addEventListener("close", () => $("#flyer-content").replaceChildren());
$("#print").addEventListener("click", () => window.print());

$("#map-button").addEventListener("click", () => {
  const pool = rows.filter((lead) => lead.source === "osm" && Number.isFinite(lead.lat) && Number.isFinite(lead.lon) &&
    eligible(lead) && !blocked(lead) && lead.status !== "Cliente").sort(byScore).slice(0,10);
  const path = [];
  while (pool.length) {
    if (path.length) pool.sort((a,b) => distance(path.at(-1),a) - distance(path.at(-1),b));
    path.push(pool.shift());
  }
  const stops = $("#stops");
  stops.replaceChildren();
  if (!path.length) { stops.append(el("li", "Guarda un prospecto de OpenStreetMap con ubicación para preparar la ruta.")); $("#map").hidden = true; return; }
  $("#map").hidden = false;
  const L = window.L;
  if (!map) {
    map = L.map("map").setView(zones.Xalapa.slice(0,2), 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    routeLayer = L.layerGroup().addTo(map);
  }
  routeLayer.clearLayers();
  path.forEach((lead, i) => {
    const point = [lead.lat, lead.lon];
    const icon = L.divIcon({ className: "pin", html: String(i+1) });
    L.marker(point, { icon, title: lead.name }).bindPopup(el("strong", lead.name)).addTo(routeLayer);
    const stop = el("li");
    stop.append(link(lead.name, `https://www.openstreetmap.org/?mlat=${lead.lat}&mlon=${lead.lon}#map=17/${lead.lat}/${lead.lon}`));
    stops.append(stop);
  });
  const points = path.map((p) => [p.lat,p.lon]);
  if (points.length > 1) L.polyline(points, { dashArray: "7 8" }).addTo(routeLayer);
  map.invalidateSize();
  map.fitBounds(points, { maxZoom: 16, padding: [24,24] });
});

const objections = {
  "Está caro": "Podemos empezar solo con lo que te ayude a recibir consultas. Te desgloso qué incluye y qué podríamos dejar para después.",
  "Ya tengo Facebook": "Tu Facebook sigue siendo útil. La web reúne la información que más te piden y desde ahí los puedes llevar a tu red o a WhatsApp.",
  "Lo voy a pensar": "Claro. Si te ayuda, te mando por escrito la propuesta, el costo y el tiempo, sin compromiso.",
  "No tengo tiempo": "Podemos resolverlo en 10 minutos: me cuentas lo básico y yo preparo un primer vistazo con lo que ya tienes.",
};
for (const [title, reply] of Object.entries(objections)) {
  const row = el("div", "", "card");
  const status = el("p", "", "hint");
  status.setAttribute("role", "status");
  row.append(el("strong", title), el("p", reply), button("Copiar respuesta", () => copy(reply, status)), status);
  $("#objections").append(row);
}
function loadTemplate() {
  const { sector, variant, body } = edit.elements;
  body.value = overrides[sector.value]?.[variant.value] || templates[sector.value][variant.value];
}
for (const node of [edit.elements.sector, edit.elements.variant]) node.addEventListener("change", loadTemplate);
loadTemplate();
edit.addEventListener("submit", (event) => {
  event.preventDefault();
  const { sector, variant, body } = Object.fromEntries(new FormData(edit));
  (overrides[sector] ||= {})[variant] = body;
  save("templates", overrides);
  $("#storage-message").textContent = "Plantilla actualizada en este navegador.";
});

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = el("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("#json").addEventListener("click", () => download("wwow-prospectos.json", JSON.stringify({
  version: 1, attribution: "© OpenStreetMap contributors | https://www.openstreetmap.org/copyright", rows, templates: overrides,
}, null, 2), "application/json"));
$("#csv").addEventListener("click", () => download("wwow-prospectos.csv", exportCSV(rows), "text/csv;charset=utf-8"));
$("#import").addEventListener("change", async (event) => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  const notice = $("#storage-message");
  try {
    if (file.size > 2_000_000) throw new Error("El respaldo supera 2 MB.");
    const text = (await file.text()).replace(/^\uFEFF/, "");
    const data = file.name.toLowerCase().endsWith(".csv") ? { rows: importCSV(text) } : JSON.parse(text);
    if (!Array.isArray(data.rows)) throw new Error("Formato de respaldo inválido.");
    const previous = rows.length;
    for (const entry of data.rows) {
      const row = clean(entry);
      if (!row) continue;
      const existing = savedMatch(row);
      if (!existing) rows.push(row);
      else if (blocked(row) && !blocked(existing)) existing.status = row.status;
    }
    for (const sector of Object.keys(sectors)) for (const variant of ["A","B"]) {
      const value = data.templates?.[sector]?.[variant];
      if (typeof value === "string" && value.trim()) (overrides[sector] ||= {})[variant] = value.slice(0,1500);
    }
    persist(); save("templates", overrides);
    loadTemplate(); renderPipeline(); renderResults();
    notice.textContent = `${rows.length - previous} prospectos importados. Se conservaron los registros existentes y las exclusiones.`;
  } catch (err) { notice.textContent = err.message; }
  finally { input.value = ""; }
});

lock(!read("gate", null) || sessionStorage.getItem(prefix + "open") !== "yes");
