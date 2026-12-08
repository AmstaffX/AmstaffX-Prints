/**
 * Quote math for the AmstaffX 3D printing calculator.
 *
 * material     = round( (grams / 1000) * costPerKg )
 * kWh          = (watts * hours) / 1000
 * electricity  = round( kWh * pricePerKwh )
 * time         = round( hours * hourlyRate )     // hourlyRate is 0 when left blank
 * total        = round( material + electricity + time )
 * sellingPrice = round( total * (1 + markupPercent / 100) )
 *
 * round() is to the nearest hundredth. A remainder of exactly half a cent
 * rounds away from zero. Totals use the rounded line costs so the lines add up.
 */

export const FIELD_KEYS = [
  "filamentGrams",
  "filamentCostPerKg",
  "printHours",
  "printerWatts",
  "electricityPricePerKwh",
  "hourlyRate",
  "markupPercent",
];

export const STARTING_PRINTER_WATTS = "120";
export const STARTING_ELECTRICITY_PRICE = "0.16";

export const DEFAULT_FORM = {
  filamentGrams: "",
  filamentCostPerKg: "",
  printHours: "",
  printerWatts: STARTING_PRINTER_WATTS,
  electricityPricePerKwh: STARTING_ELECTRICITY_PRICE,
  hourlyRate: "",
  markupPercent: "",
};

const MAX_VALUE = 10_000_000;
const DECIMAL = /^(?:\d+\.?\d*|\.\d+)$/;

const MESSAGES = {
  empty: "Enter a number.",
  invalid: "Use a number that is zero or greater, such as 12 or 12.5.",
  large: "Enter a number up to 10,000,000.",
};

export function roundMoney(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) {
    throw new TypeError("Expected a finite number");
  }
  const sign = n < 0 ? -1 : 1;
  const cents = Math.round(Math.abs(n) * 100 + 1e-8);
  return (sign * cents) / 100;
}

export function formatAmount(n) {
  const rounded = roundMoney(n);
  const negative = rounded < 0;
  const [whole, frac] = Math.abs(rounded).toFixed(2).split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${withCommas}.${frac}`;
}

export function parseDecimal(raw) {
  if (typeof raw !== "string") {
    return { ok: false, reason: "invalid" };
  }
  const text = raw.trim();
  if (text === "") {
    return { ok: false, reason: "empty" };
  }
  if (!DECIMAL.test(text)) {
    return { ok: false, reason: "invalid" };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { ok: false, reason: "invalid" };
  }
  if (value > MAX_VALUE) {
    return { ok: false, reason: "large" };
  }
  return { ok: true, value };
}

const REQUIRED = new Set([
  "filamentGrams",
  "filamentCostPerKg",
  "printHours",
  "printerWatts",
  "electricityPricePerKwh",
  "markupPercent",
]);

export function validateQuoteInput(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const errors = {};
  const values = {};

  for (const key of FIELD_KEYS) {
    const original = source[key];
    const parsed = parseDecimal(typeof original === "string" ? original : "");
    if (parsed.ok) {
      values[key] = parsed.value;
      continue;
    }
    if (!REQUIRED.has(key) && parsed.reason === "empty") {
      values[key] = 0;
      continue;
    }
    errors[key] = MESSAGES[parsed.reason] || MESSAGES.invalid;
  }

  const rateText = typeof source.hourlyRate === "string" ? source.hourlyRate.trim() : "";
  values.timeRateProvided = rateText !== "" && !errors.hourlyRate;

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values,
  };
}

export function calculateQuote(input) {
  const filamentGrams = finite(input.filamentGrams);
  const filamentCostPerKg = finite(input.filamentCostPerKg);
  const printHours = finite(input.printHours);
  const printerWatts = finite(input.printerWatts);
  const electricityPricePerKwh = finite(input.electricityPricePerKwh);
  const hourlyRate = finite(input.hourlyRate);
  const markupPercent = finite(input.markupPercent);

  const materialCost = roundMoney((filamentGrams / 1000) * filamentCostPerKg);
  const electricityKwh = (printerWatts * printHours) / 1000;
  const electricityCost = roundMoney(electricityKwh * electricityPricePerKwh);
  const timeCost = roundMoney(printHours * hourlyRate);
  const totalCost = roundMoney(materialCost + electricityCost + timeCost);
  const sellingPrice = roundMoney(totalCost * (1 + markupPercent / 100));

  return {
    materialCost,
    electricityKwh,
    electricityCost,
    timeCost,
    totalCost,
    sellingPrice,
  };
}

function finite(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) {
    throw new TypeError("calculateQuote expected finite numbers");
  }
  return n;
}
