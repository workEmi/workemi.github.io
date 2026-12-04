const params = new URLSearchParams(location.search);
const name = (params.get("negocio") || "").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim();
const brand = document.querySelectorAll("[data-demo-business]");

if (name && brand.length) {
  const label = Array.from(name).slice(0, 65).join("");
  for (const element of brand) {
    element.textContent = label;
    if (element.hasAttribute("aria-label")) element.setAttribute("aria-label", label + ", inicio");
  }
  document.title = label + " — Demo de muestra por WWWow";
  document.documentElement.dataset.personalized = "";
  const notice = document.createElement("p");
  notice.className = "wwow-demo-notice";
  notice.textContent = "Demo de muestra por WWWow · No es el sitio oficial del negocio.";
  document.querySelector("main")?.before(notice);
  const robots = document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex,follow";
  document.head.append(robots);
  for (const input of document.querySelectorAll("input,textarea,select,form")) input.dataset.clarityMask = "true";
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/demo-personalized.css";
  document.head.append(css);
  if (/^[a-f\d-]{36}$/i.test(params.get("ref") || "")) import("./analytics.js");
}
