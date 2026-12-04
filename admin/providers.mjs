import { overpassQuery, parseOSM, parsePlaces, placeFields } from "./prospect.mjs";

async function json(url, options = {}, timeout = 30000) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error(detail?.error?.message || `HTTP ${response.status}`);
  }
  try { return await response.json(); }
  catch { throw new Error("El proveedor no devolvió JSON; vuelve a intentar más tarde."); }
}

export async function searchOSM(sector, area) {
  const url = new URL("https://maps.mail.ru/osm/tools/overpass/api/interpreter");
  url.searchParams.set("data", overpassQuery(sector, area));
  const result = await json(url);
  if (result.remark) throw new Error(result.remark);
  return parseOSM(result, sector);
}

export async function searchPlaces(key, sector, text, area, pageToken) {
  const result = await json("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": placeFields },
    body: JSON.stringify({ textQuery: `${text} en ${area === "todas" ? "Xalapa y alrededores" : area}, Veracruz, México`,
      languageCode: "es-MX", regionCode: "MX", pageSize: 20, ...(pageToken ? { pageToken } : {}) }),
  }, 15000);
  return { rows: parsePlaces(result, sector), next: result.nextPageToken || "" };
}
