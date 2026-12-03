import { composeLead, contact, validPhone } from "./contact.mjs";

const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const themeButton = $("#theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const themeKey = "emiliano-theme";
const nav = $("#navigation");
const menuButton = $("#menu-toggle");
const form = $("#lead-form");
const result = $("#lead-result");
const link = $("#lead-whatsapp");
const preview = $("#lead-preview");
const person = form.elements.namedItem("name");
const phone = form.elements.namedItem("phone");
const packageInput = form.elements.namedItem("package");

function updateTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : systemTheme.matches;
  const label = dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  themeButton.setAttribute("aria-label", label);
  themeButton.title = label;
  themeButton.querySelector("use").setAttribute("href", dark ? "#sun" : "#moon");
  $('meta[name="theme-color"]').content = dark ? "#101020" : "#f7f6ff";
}

themeButton.addEventListener("click", () => {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : systemTheme.matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem(themeKey, root.dataset.theme); } catch {}
  updateTheme();
});
systemTheme.addEventListener("change", updateTheme);
updateTheme();
themeButton.hidden = false;

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", open);
  menuButton.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  menuButton.querySelector("use").setAttribute("href", open ? "#close" : "#menu-icon");
}

menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
document.addEventListener("click", (event) => {
  if (nav.classList.contains("is-open") && (
    event.target.closest("#navigation a") || (!nav.contains(event.target) && !menuButton.contains(event.target))
  )) setMenu(false);
  const choice = event.target.closest("[data-package]");
  if (choice) {
    packageInput.value = choice.dataset.package;
    invalidatePreview();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});
matchMedia("(max-width: 720px)").addEventListener("change", () => setMenu(false));
root.classList.add("enhanced");
menuButton.hidden = false;

for (const [key, label] of Object.entries({ email: contact.email, instagram: "Instagram ↗", tiktok: "TikTok ↗" })) {
  if (!contact[key]) continue;
  const placeholder = $(`[data-contact="${key}"]`);
  const contactLink = document.createElement("a");
  contactLink.className = "text-link";
  contactLink.textContent = label;
  if (key === "email") {
    contactLink.href = `mailto:${contact.email}`;
  } else {
    contactLink.href = contact[key];
    contactLink.target = "_blank";
    contactLink.rel = "noopener noreferrer";
  }
  placeholder.replaceWith(contactLink);
}

if ("IntersectionObserver" in window) {
  const floating = $(".floating");
  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= .9) visible.add(target);
      else visible.delete(target);
    }
    floating.classList.toggle("is-redundant", visible.size > 0);
  }, { threshold: .9 });
  document.querySelectorAll("[data-direct-contact]").forEach((anchor) => observer.observe(anchor));
}

function invalidatePreview() {
  result.hidden = true;
  link.removeAttribute("href");
  preview.value = "";
}

form.addEventListener("input", () => {
  person.setCustomValidity("");
  phone.setCustomValidity("");
  invalidatePreview();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  person.setCustomValidity(person.value.trim() ? "" : "Escribe tu nombre.");
  phone.setCustomValidity(validPhone(phone.value) ? "" : "Escribe un número de WhatsApp con entre 10 y 15 dígitos.");
  if (!form.reportValidity()) return;
  const { text, url } = composeLead(Object.fromEntries(new FormData(form)));
  preview.value = text;
  link.href = url;
  result.hidden = false;
  link.focus();
});
form.hidden = false;
