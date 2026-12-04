(() => {
  const root = document.documentElement;
  const key = "emiliano-theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  } catch {}

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === "dark" : system.matches;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const buttons = document.querySelectorAll("[data-theme-toggle]");
    const themeColors = document.querySelectorAll('meta[name="theme-color"]');
    function sync() {
      const dark = isDark();
      const label = dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
      if (themeColors.length) {
        const color = getComputedStyle(root).getPropertyValue("--bg").trim();
        if (color) for (const meta of themeColors) meta.content = color;
      }
      for (const button of buttons) {
        button.setAttribute("aria-label", label);
        button.title = label;
        const use = button.querySelector("use");
        if (use) use.setAttribute("href", dark ? "#sun" : "#moon");
        const icon = button.querySelector("[data-theme-icon]");
        if (icon) icon.textContent = dark ? "☀" : "☾";
      }
    }
    for (const button of buttons) {
      button.hidden = false;
      button.addEventListener("click", () => {
        root.dataset.theme = isDark() ? "light" : "dark";
        try { localStorage.setItem(key, root.dataset.theme); } catch {}
        sync();
      });
    }
    system.addEventListener("change", sync);
    sync();
  });
})();
