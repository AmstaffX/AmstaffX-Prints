# AmstaffX

Static website for AmstaffX, Doug Thurmon's umbrella company. The tagline is Innovation Without Fences.

3D printing is one business under AmstaffX. This site presents that business: printers, filament, and maker gear, in general terms, plus a quote calculator. Other businesses are not named here. The home page leaves an empty section for them.

The repository name is AmstaffX-Prints. That name is the GitHub project. It is not a claim that AmstaffX itself is a 3D printing company.

## Pages

- `index.html` — AmstaffX home page, with the 3D printing section, a reserved space for other businesses, and contact placeholders.
- `calculator.html` — 3D print quote calculator for that 3D printing business.

The official logo is `assets/amstaffx-logo.png`. It is the file supplied for the site and is used unchanged in the header and as the favicon. It has a black background, so the header is black.

There is no backend, no account system, no paid service, and no tracking. The calculator runs in the browser.

## Run locally

Module scripts on the calculator do not run reliably from a `file://` URL. Serve the folder over HTTP:

```bash
python3 -m http.server 8080
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080).

No install step is required to view the site. Tests use Node.js and also need no install:

```bash
node --test
```

`npm test` runs the same command.

## GitHub Pages

The site is plain HTML, CSS, and JavaScript. To publish it, enable GitHub Pages for this repository and serve the branch root, the folder that contains `index.html`. There is no build step. `.nojekyll` is present so Pages will not run the files through Jekyll.

## Quote calculator

The calculator is a planning estimate from the numbers you enter. It does not list product prices.

Enter:

- Filament used, in grams
- Filament cost per kilogram
- Print time, in hours (decimals allowed)
- Printer power, in watts
- Electricity price per kWh
- Labor or machine time per hour (optional)
- Markup, in percent

Outputs:

- Material cost
- Electricity cost
- Time cost
- Total cost
- Suggested selling price

Amounts use the same currency as the prices you type. The page does not pick a currency.

### Starting values

Printer power starts at **120 watts**. Electricity price starts at **0.16 per kWh**. Both are editable starting values so those fields are not empty. They are not a measurement of a printer and not a utility rate. Replace them.

Reset to starting values clears the other fields and writes these two defaults again.

### Formulas

Each money amount is rounded to the nearest hundredth. A remainder of exactly half a cent rounds away from zero. Line costs are rounded first, then added, so the total matches the rounded lines.

- Material cost = (grams ÷ 1,000) × cost per kg
- Electricity, in kWh = watts × hours ÷ 1,000
- Electricity cost = kWh × price per kWh
- Time cost = hours × hourly rate, or 0 when the hourly rate is left blank
- Total cost = rounded material + rounded electricity + rounded time
- Suggested selling price = total × (1 + markup ÷ 100)

An hourly rate of `0` is a rate of zero. A blank hourly rate is left out, which is also a time cost of zero. The page says when the rate was left blank.

Invalid input does not produce a price. Empty required fields, negative numbers, and values that are not plain decimals are rejected. Scientific notation is rejected. Each number must be from 0 through 10,000,000.

The last entries are stored in this browser under the localStorage key `amstaffx.quote.v1`. Nothing is uploaded.

### Worked example

| Input | Value |
| --- | --- |
| Filament | 500 g |
| Filament cost | 20 per kg |
| Print time | 4 hours |
| Printer power | 250 W |
| Electricity | 0.40 per kWh |
| Hourly rate | 15 |
| Markup | 25% |

- Material = (500 / 1,000) × 20 = 10.00
- Electricity = (250 × 4 / 1,000) × 0.40 = 0.40
- Time = 4 × 15 = 60.00
- Total = 70.40
- Suggested selling price = 70.40 × 1.25 = 88.00

With the hourly rate left blank, time is 0, the total is 10.40, and the suggested price at 25% markup is 13.00.

`tests/quote.test.js` checks this example, the blank hourly rate, rounding, and validation.

## Placeholders

Email, phone, and address on the home page are placeholders. They are marked `[placeholder — add …]`. They are not real contact details. Do not replace them with invented ones.

Products, prices, reviews, and other businesses are omitted on purpose.

## Built with Grok

These pages and the quote calculator were written with Grok.
