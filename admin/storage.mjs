import { phoneMX, sectors, states } from "./prospect.mjs";

const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const number = (value, max) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= max ? value : undefined;
const id = (value) => /^[\w-]{1,100}$/.test(value || "") ? value : crypto.randomUUID();

export function clean(row) {
  if (!row || typeof row !== "object" || row.source === "google") return null;
  const name = text(row.name, 120);
  if (!name) return null;
  const source = row.source === "osm" ? "osm" : "manual";
  return {
    id: id(row.id), ref: id(row.ref), name, source, sector: Object.hasOwn(sectors, row.sector) ? row.sector : "otros",
    phone: phoneMX(row.phone), email: text(row.email, 120), website: text(row.website, 260), address: text(row.address, 180),
    lat: source === "osm" ? number(row.lat, 90) : undefined, lon: source === "osm" ? number(row.lon, 180) : undefined,
    hours: row.hours === true, verified: row.verified === true,
    status: states.includes(row.status) ? row.status : "Nuevo",
    amount: Math.max(0, number(row.amount, 100000000) || 0),
    closed: Number.isFinite(Date.parse(row.closed)) ? row.closed : "",
    responded: Number.isFinite(Date.parse(row.responded)) ? row.responded : "",
    history: Array.isArray(row.history) ? row.history.slice(0, 100).filter((h) => h && ["A","B"].includes(h.variant) &&
      [0,3,7].includes(h.step) && Number.isFinite(Date.parse(h.date))).map(({ variant, step, date }) => ({ variant, step, date })) : [],
  };
}

const cols = ["id","ref","name","source","sector","phone","email","website","address","lat","lon","hours","verified","status","amount","closed","responded","history"];
const dangerous = /^(?:[\t\r\n']|\s*[=+"@-])/;
export function exportCSV(rows) {
  const quote = (value) => {
    const s = Array.isArray(value) ? JSON.stringify(value) : String(value ?? "");
    return '"' + (dangerous.test(s) ? "'" + s : s).replace(/"/g, '""') + '"';
  };
  return [cols.join(","), ...rows.map((row) => cols.map((k) => quote(row[k])).join(","))].join("\r\n");
}

export function importCSV(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && quoted && text[i+1] === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (!quoted && (c === "," || c === "\n" || c === "\r")) {
      row.push(cell); cell = "";
      if (c !== ",") { rows.push(row); row = []; if (c === "\r" && text[i+1] === "\n") i++; }
    } else cell += c;
  }
  if (quoted) throw new Error("CSV con comillas sin cerrar.");
  if (row.length || cell) rows.push([...row,cell]);
  const keys = rows.shift();
  if (!keys || keys.join(",") !== cols.join(",")) throw new Error("Importa un CSV exportado desde WWWow.");
  return rows.filter((values) => values.length === cols.length).map((values) => {
    const entry = Object.fromEntries(keys.map((k, i) => {
      const value = values[i];
      return [k, value.startsWith("'") && dangerous.test(value.slice(1)) ? value.slice(1) : value];
    }));
    for (const k of ["lat","lon","amount"]) entry[k] = entry[k] === "" ? undefined : Number(entry[k]);
    for (const k of ["hours","verified"]) entry[k] = entry[k] === "true";
    entry.history = JSON.parse(entry.history || "[]");
    return entry;
  });
}

export function weekly(rows, now = new Date()) {
  const start = new Date(now);
  start.setHours(0,0,0,0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const current = (value) => Date.parse(value) >= +start && Date.parse(value) <= +now;
  const first = (row) => row.history.find((item) => item.step === 0);
  const contacted = rows.filter((row) => current(first(row)?.date));
  const wins = rows.filter((row) => row.status === "Cliente" && current(row.closed));
  const variants = ["A","B"].map((variant) => {
    const sample = contacted.filter((row) => first(row).variant === variant);
    const replies = sample.filter((row) => current(row.responded)).length;
    return { variant, replies, total: sample.length };
  });
  return { contacted: contacted.length, wins: wins.length, amount: wins.reduce((sum, row) => sum + row.amount, 0), variants };
}
