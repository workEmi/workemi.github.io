const brand = { prefix: "WWW", suffix: "ow", mark: "W" };

for (const [key, selector] of [["prefix", "[data-brand-prefix]"], ["suffix", "[data-brand-suffix]"], ["mark", "[data-brand-mark]"]]) {
  for (const element of document.querySelectorAll(selector)) {
    if (element.textContent !== brand[key]) element.textContent = brand[key];
  }
}
