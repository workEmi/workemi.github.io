const $ = (selector, parent = document) => parent.querySelector(selector);
const filters = $("#filters");
const products = Array.from(document.querySelectorAll("[data-item]"));
const sizeDialog = $("#size-dialog");
const sizeForm = $("#size-form");
const size = sizeForm.elements.namedItem("size");
const bag = $("#bag");
const bagLines = $("#bag-lines");
const bagTrigger = $("#open-bag");
const receipt = $("#receipt");
const cart = new Map();
const currency = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
const money = (value) => `${currency.format(value)} MXN`;
let selected;
let toastTimeout;
let bid = 850;

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  filters.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
  button.setAttribute("aria-pressed", "true");
  const category = button.dataset.category;
  for (const item of products) item.hidden = category !== "todas" && category !== item.dataset.kind;
  const count = products.filter((item) => !item.hidden).length;
  $("#catalog-status").textContent = `${count} prendas visibles.`;
});

function renderBag(index, direction) {
  const lines = [...cart.values()];
  const count = lines.reduce((sum, item) => sum + item.quantity, 0);
  $("#bag-count").textContent = count;
  bagTrigger.setAttribute("aria-label", `Ver bolsa: ${count} ${count === 1 ? "prenda" : "prendas"}`);
  bagLines.innerHTML = lines.length ? lines.map(({ name, size, quantity, price }, i) => `
    <div class="ev-line"><div><strong>${name}</strong><p>Talla ${size} · ${money(price * quantity)}</p></div>
      <div><button class="subtle" type="button" data-index="${i}" data-qty="-1" aria-label="${quantity === 1 ? "Quitar" : "Restar una unidad de"} ${name}, talla ${size}">−</button>
      <span>${quantity}</span><button class="subtle" type="button" data-index="${i}" data-qty="1" aria-label="Sumar una unidad de ${name}, talla ${size}">+</button></div></div>`
  ).join("") : "<p>Tu bolsa está vacía. Elige una prenda del catálogo.</p>";
  $("#checkout").hidden = !lines.length;
  $("#bag-total").textContent = money(lines.reduce((sum, item) => sum + item.quantity * item.price, 0));
  if (index !== undefined) {
    const next = $(`[data-index="${Math.min(index, lines.length - 1)}"][data-qty="${direction}"]`, bagLines);
    (next || $("[data-close]", bag)).focus();
  }
}

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-add]");
  if (trigger) {
    const item = trigger.closest("[data-item]");
    selected = { id: item.dataset.item, name: $("h3", item).textContent, price: Number(item.dataset.price) };
    $("#size-product").textContent = `${selected.name} · ${money(selected.price)}`;
    sizeForm.reset();
    sizeDialog.showModal();
    size.focus();
  }
  const close = event.target.closest("[data-close]");
  if (close) close.closest("dialog").close();
});

sizeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const key = `${selected.id}-${size.value}`;
  const existing = cart.get(key);
  if (existing) existing.quantity += 1;
  else cart.set(key, { ...selected, key, size: size.value, quantity: 1 });
  const toast = $("#ev-toast");
  toast.textContent = `${selected.name}, talla ${size.value}, en tu bolsa.`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.textContent = ""; }, 2800);
  receipt.textContent = "";
  sizeDialog.close();
  renderBag();
});

bagTrigger.addEventListener("click", () => bag.showModal());
bagLines.addEventListener("click", (event) => {
  const button = event.target.closest("[data-qty]");
  if (!button) return;
  const index = Number(button.dataset.index);
  const direction = Number(button.dataset.qty);
  const line = [...cart.values()][index];
  line.quantity += direction;
  if (!line.quantity) cart.delete(line.key);
  renderBag(index, direction);
});
$("#finish").addEventListener("click", () => {
  cart.clear();
  renderBag();
  receipt.textContent = "Compra de muestra completada. No se cobró ni se envió nada.";
  $("[data-close]", bag).focus();
});

$("#bid-button").addEventListener("click", () => {
  bid += 50;
  $("#bid-price").value = money(bid);
});

$("#studio-color").addEventListener("change", (event) => {
  $("#studio-preview").dataset.color = event.target.value;
  $("#studio-img").src = `./img/sudadera-${event.target.value}.svg`;
});
$("#studio-text").addEventListener("input", (event) => {
  $("#studio-print").textContent = event.target.value.trim() || "E&V";
});

renderBag();
for (const el of document.querySelectorAll("[data-add], #filters, #open-bag, #bid-button, #studio-controls")) el.hidden = false;
