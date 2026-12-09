import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DEFAULT_FORM,
  STARTING_ELECTRICITY_PRICE,
  STARTING_PRINTER_WATTS,
  calculateQuote,
  formatAmount,
  roundMoney,
  validateQuoteInput,
} from "../js/quote.js";

const page = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("worked example: material, power, time, and markup", () => {
  const result = validateQuoteInput({
    filamentGrams: "500",
    filamentCostPerKg: "20",
    printHours: "4",
    printerWatts: "250",
    electricityPricePerKwh: "0.40",
    hourlyRate: "15",
    markupPercent: "25",
  });
  assert.equal(result.ok, true);
  assert.equal(result.values.timeRateProvided, true);

  const quote = calculateQuote(result.values);
  // 500 g at 20 per kg = 10
  assert.equal(quote.materialCost, 10);
  // 250 W * 4 h = 1 kWh * 0.40 = 0.40
  assert.equal(quote.electricityKwh, 1);
  assert.equal(quote.electricityCost, 0.4);
  // 4 h * 15 = 60
  assert.equal(quote.timeCost, 60);
  assert.equal(quote.totalCost, 70.4);
  // 70.40 * 1.25 = 88
  assert.equal(quote.sellingPrice, 88);
  assert.equal(formatAmount(quote.materialCost), "10.00");
  assert.equal(formatAmount(quote.electricityCost), "0.40");
  assert.equal(formatAmount(quote.timeCost), "60.00");
  assert.equal(formatAmount(quote.totalCost), "70.40");
  assert.equal(formatAmount(quote.sellingPrice), "88.00");
});

test("a blank hourly rate leaves time cost at zero", () => {
  const result = validateQuoteInput({
    filamentGrams: "500",
    filamentCostPerKg: "20",
    printHours: "4",
    printerWatts: "250",
    electricityPricePerKwh: "0.40",
    hourlyRate: "   ",
    markupPercent: "25",
  });
  assert.equal(result.ok, true);
  assert.equal(result.values.hourlyRate, 0);
  assert.equal(result.values.timeRateProvided, false);

  const quote = calculateQuote(result.values);
  assert.equal(quote.timeCost, 0);
  assert.equal(quote.totalCost, 10.4);
  assert.equal(quote.sellingPrice, 13);
});

test("zero markup keeps the suggested price equal to total cost", () => {
  const quote = calculateQuote({
    filamentGrams: 1000,
    filamentCostPerKg: 10,
    printHours: 0,
    printerWatts: 120,
    electricityPricePerKwh: 0.16,
    hourlyRate: 0,
    markupPercent: 0,
  });
  assert.equal(quote.materialCost, 10);
  assert.equal(quote.electricityCost, 0);
  assert.equal(quote.timeCost, 0);
  assert.equal(quote.totalCost, 10);
  assert.equal(quote.sellingPrice, 10);
});

test("markup is applied after the rounded line costs are added", () => {
  const quote = calculateQuote({
    filamentGrams: 1000,
    filamentCostPerKg: 10,
    printHours: 2,
    printerWatts: 100,
    electricityPricePerKwh: 0.5,
    hourlyRate: 0,
    markupPercent: 100,
  });
  // 100 W * 2 h = 0.2 kWh * 0.50 = 0.10
  assert.equal(quote.electricityCost, 0.1);
  assert.equal(quote.totalCost, 10.1);
  assert.equal(quote.sellingPrice, 20.2);
});

test("line costs round to the nearest hundredth before they are summed", () => {
  const quote = calculateQuote({
    filamentGrams: 1,
    filamentCostPerKg: 1,
    printHours: 1,
    printerWatts: 1,
    electricityPricePerKwh: 1,
    hourlyRate: 0.001,
    markupPercent: 0,
  });
  // 0.001 material, 0.001 electricity, 0.001 time → each displays as 0.00
  assert.equal(quote.materialCost, 0);
  assert.equal(quote.electricityCost, 0);
  assert.equal(quote.timeCost, 0);
  assert.equal(quote.totalCost, 0);
  assert.equal(formatAmount(quote.sellingPrice), "0.00");
});

test("half a cent rounds away from zero", () => {
  assert.equal(roundMoney(1.005), 1.01);
  assert.equal(roundMoney(1.004), 1);
  assert.equal(roundMoney(-1.005), -1.01);
  assert.equal(formatAmount(1234.5), "1,234.50");
  assert.equal(formatAmount(0), "0.00");
});

test("validation accepts a trailing dot while typing and rejects junk", () => {
  assert.equal(validateQuoteInput({ ...DEFAULT_FORM, filamentGrams: "12." }).errors.filamentGrams, undefined);
  const bad = validateQuoteInput({
    filamentGrams: "-5",
    filamentCostPerKg: "abc",
    printHours: "1e2",
    printerWatts: "",
    electricityPricePerKwh: "0.16",
    hourlyRate: "nope",
    markupPercent: "100000000000",
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.errors.filamentGrams, "Use a number that is zero or greater, such as 12 or 12.5.");
  assert.equal(bad.errors.filamentCostPerKg, "Use a number that is zero or greater, such as 12 or 12.5.");
  assert.equal(bad.errors.printHours, "Use a number that is zero or greater, such as 12 or 12.5.");
  assert.equal(bad.errors.printerWatts, "Enter a number.");
  assert.equal(bad.errors.hourlyRate, "Use a number that is zero or greater, such as 12 or 12.5.");
  assert.equal(bad.errors.markupPercent, "Enter a number up to 10,000,000.");
  assert.equal(bad.errors.electricityPricePerKwh, undefined);
});

test("starting values are editable defaults, not a price list", () => {
  assert.equal(DEFAULT_FORM.printerWatts, "120");
  assert.equal(DEFAULT_FORM.electricityPricePerKwh, "0.16");
  assert.equal(STARTING_PRINTER_WATTS, "120");
  assert.equal(STARTING_ELECTRICITY_PRICE, "0.16");
  const html = page("calculator.html");
  assert.match(html, /id="printerWatts"[^>]*value="120"/);
  assert.match(html, /id="electricityPricePerKwh"[^>]*value="0.16"/);
});

test("pages keep AmstaffX as the parent and 3D printing as one section", () => {
  const home = page("index.html");
  const calculator = page("calculator.html");
  assert.match(home, /Innovation Without Fences/);
  assert.match(home, /umbrella company/);
  assert.match(home, /3D printing is one of its businesses/);
  assert.match(home, /id="printing"/);
  assert.match(home, /href="mailto:info@amstaffx.com"/);
  assert.match(home, />info@amstaffx.com</);
  assert.doesNotMatch(home, /placeholder/i);
  assert.doesNotMatch(home, /not published yet/i);
  assert.doesNotMatch(home, /<dt>Phone<\/dt>/);
  assert.doesNotMatch(home, /<dt>Address<\/dt>/);
  assert.doesNotMatch(home, /not listed/i);
  assert.doesNotMatch(home, /AmstaffX is a 3D printing/i);
  assert.match(calculator, /3D print quote calculator/);
  assert.match(calculator, /3D printing business under AmstaffX/);
  assert.doesNotMatch(calculator, /not listed/i);
  assert.match(home, /assets\/amstaffx-logo\.png/);
  assert.match(calculator, /assets\/amstaffx-logo\.png/);
  assert.match(home, /rel="icon"/);
  assert.match(calculator, /rel="icon"/);
});
