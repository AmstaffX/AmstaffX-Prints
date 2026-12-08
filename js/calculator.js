import {
  DEFAULT_FORM,
  FIELD_KEYS,
  calculateQuote,
  formatAmount,
  validateQuoteInput,
} from "./quote.js";

const STORAGE_KEY = "amstaffx.quote.v1";

const form = document.querySelector("#quote-form");
const statusEl = document.querySelector("#quote-status");

const touched = new Set();
let submitted = false;

function readForm() {
  const data = {};
  for (const key of FIELD_KEYS) {
    data[key] = form.elements[key].value;
  }
  return data;
}

function writeForm(data) {
  for (const key of FIELD_KEYS) {
    form.elements[key].value = data[key] ?? "";
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const data = { ...DEFAULT_FORM };
    for (const key of FIELD_KEYS) {
      if (typeof parsed[key] === "string") data[key] = parsed[key];
    }
    return data;
  } catch {
    return null;
  }
}

function saveState(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be blocked. The estimate still updates for this visit.
  }
}

function isPristine(data) {
  return FIELD_KEYS.every((key) => data[key] === DEFAULT_FORM[key]);
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function setNote(id, value) {
  const el = document.getElementById(id);
  el.textContent = value;
  el.hidden = value === "";
}

function setPrice(value) {
  const el = document.getElementById("out-price");
  el.textContent = value;
  el.classList.toggle("is-pending", value === "—");
}

function setStatus(message) {
  if (statusEl.textContent !== message) statusEl.textContent = message;
}

function render() {
  const data = readForm();
  const result = validateQuoteInput(data);
  const visible = {};
  for (const [key, message] of Object.entries(result.errors)) {
    if (submitted || touched.has(key)) visible[key] = message;
  }

  for (const key of FIELD_KEYS) {
    const input = form.elements[key];
    const errorEl = document.getElementById(`${key}-error`);
    const message = visible[key] || "";
    errorEl.textContent = message;
    errorEl.hidden = message === "";
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  if (!result.ok) {
    setText("out-material", "—");
    setText("out-electricity", "—");
    setNote("out-kwh", "");
    setText("out-time", "—");
    setNote("out-time-note", "");
    setText("out-total", "—");
    setPrice("—");
    setStatus(
      Object.keys(visible).length
        ? "Suggested selling price is waiting on the highlighted fields."
        : "Enter filament, print time, and markup to see an estimate.",
    );
    return;
  }

  const quote = calculateQuote(result.values);
  setText("out-material", formatAmount(quote.materialCost));
  setText("out-electricity", formatAmount(quote.electricityCost));
  setNote("out-kwh", `${quote.electricityKwh.toFixed(3)} kWh`);
  setText("out-time", formatAmount(quote.timeCost));
  setNote(
    "out-time-note",
    result.values.timeRateProvided
      ? ""
      : "Hourly rate left blank, so time cost is zero.",
  );
  setText("out-total", formatAmount(quote.totalCost));
  setPrice(formatAmount(quote.sellingPrice));
  setStatus(`Suggested selling price ${formatAmount(quote.sellingPrice)}.`);
}

function persistAndRender() {
  saveState(readForm());
  render();
}

const stored = loadState();
if (stored) {
  writeForm(stored);
  if (!isPristine(stored)) {
    for (const key of FIELD_KEYS) touched.add(key);
  }
}

form.addEventListener("focusin", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  input.select();
});

form.addEventListener("mouseup", (event) => {
  const input = event.target;
  if (input instanceof HTMLInputElement) event.preventDefault();
});

form.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.name) {
    touched.add(event.target.name);
  }
  persistAndRender();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitted = true;
  persistAndRender();
  const invalid = form.querySelector("[aria-invalid='true']");
  if (invalid instanceof HTMLElement) invalid.focus();
});

document.querySelector("#reset-quote").addEventListener("click", () => {
  submitted = false;
  touched.clear();
  writeForm(DEFAULT_FORM);
  persistAndRender();
});

render();
