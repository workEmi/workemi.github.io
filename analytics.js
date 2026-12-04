import { clarityProjectId } from "./analytics.mjs";

if (/^[a-z0-9]+$/i.test(clarityProjectId)) {
  const key = "emiliano-analytics";
  let consent = "";
  try { consent = localStorage.getItem(key) || ""; } catch {}
  let started = false;
  const signal = (allowed) => ({ ad_Storage: "denied", analytics_Storage: allowed ? "granted" : "denied" });

  function startClarity() {
    if (started) {
      window.clarity("consentv2", signal(true));
      return;
    }
    started = true;
    window.clarity = window.clarity || function (...args) {
      (window.clarity.q ||= []).push(args);
    };
    window.clarity("consentv2", signal(true));
    const ref = new URLSearchParams(location.search).get("ref");
    if (/^[a-f\d-]{36}$/i.test(ref || "")) window.clarity("set", "prospect_ref", ref);
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${clarityProjectId}`;
    document.head.append(script);
  }

  const panel = document.createElement("aside");
  panel.className = "analytics-panel";
  panel.setAttribute("aria-label", "Preferencias de medición");
  panel.innerHTML = '<p><strong>Medición opcional</strong></p><p>Si aceptas, Microsoft Clarity mide cómo se usa el sitio. El formulario está enmascarado. Puedes seguir sin aceptar.</p><div class="actions"><button type="button" class="button" data-decision="accepted">Aceptar medición</button><button type="button" class="button secondary" data-decision="declined">No aceptar</button></div>';
  panel.hidden = consent === "accepted" || consent === "declined";
  document.body.append(panel);

  const preferences = document.createElement("button");
  preferences.type = "button";
  preferences.className = "button secondary small wwow-measurement";
  preferences.textContent = "Preferencias de medición";
  (document.querySelector("footer .wrap, footer .ev-wrap") || document.querySelector("footer"))?.append(preferences);
  preferences.addEventListener("click", () => {
    panel.hidden = false;
    panel.querySelector("button").focus();
  });
  panel.addEventListener("click", (event) => {
    const option = event.target.closest("[data-decision]");
    if (!option) return;
    consent = option.dataset.decision;
    let saved = false;
    try { localStorage.setItem(key, consent); saved = true; } catch {}
    panel.hidden = true;
    preferences.focus({ preventScroll: true });
    if (consent === "accepted") startClarity();
    else if (started) {
      window.clarity("consentv2", signal(false));
      if (saved) location.reload();
    }
  });

  document.addEventListener("click", (event) => {
    if (!started || consent !== "accepted") return;
    const anchor = event.target.closest("a[href]");
    if (!anchor) return;
    if (anchor.hostname === "wa.me") window.clarity("event", "whatsapp_click");
    else if (anchor.origin === location.origin && anchor.pathname === "/" && anchor.hash === "#contacto") {
      window.clarity("event", "contact_click");
    }
  });
  if (consent === "accepted") startClarity();
}
