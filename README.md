# Savings rate calculator

[Use the calculator on iPulse AI](https://ipulseai.com/tools/savings-rate-calculator)

Compare the cash left after spending with total personal savings and a separate employer-inclusive rate. Convert a target percentage into a monthly spending limit.

[Download the offline calculator](https://github.com/TheFutureEdge/savings-rate-calculator/releases/download/v1.1.0/demo.html) or open `demo.html` locally. The examples work without a server, an account or a network connection. The CSV includes your inputs and results. Treat it as private.

## Compare two scenarios

Select **Pin these results** and edit your assumptions. Change spending or payroll savings to compare what you keep each month and each year.
The comparison stays in memory until you clear it or leave the calculator.
The download still describes the current plan. The module also exports
`scenarioChanges(current, pinned)` for comparing two calculation results.
It returns the value, the previous figure and the signed change. A missing
checkpoint has no numeric change. Dollar amounts use dollars even when
the underlying model represents a value in cents.

## Install and use

```sh
npm install https://github.com/TheFutureEdge/savings-rate-calculator/releases/download/v1.1.0/thefutureedge-savings-rate-calculator-1.1.0.tgz
```

```js
import { calculate, toCsv } from '@thefutureedge/savings-rate-calculator'

const plan = calculate({
  gross: 6000, takeHome: 4000, spending: 3300,
  payroll: 300, employer: 200, target: 20
})
console.log(plan.personalCents, plan.gapCents) // 100000, 20000
const csv = toCsv(plan)
```

## How the numbers work

Use monthly amounts in USD. Take-home pay is after tax and payroll deductions. Spending is paid from that take-home amount. Exclude transfers into savings and do not count payroll deposits twice. Enter employee savings withheld from pay as payroll, and employer contributions separately. Use zero for an absent contribution.

| Measure | Calculation | Example |
|---|---|---|
| Cash | Take-home less spending, divided by take-home | $700 / $4,000 = 17.50% |
| Personal | Cash savings plus payroll savings, divided by gross pay | $1,000 / $6,000 = 16.67% |
| With employer | Add the employer contribution to both personal savings and gross pay | $1,200 / $6,200 = 19.35% |

These are household planning definitions. The [BEA national saving rate](https://bea.gov/data/income-saving/personal-saving-rate) uses aggregate disposable income. Capital gains, assumed matching rules, tax calculations and compounding are outside this model.

Input amounts range from zero through $10 million with up to two decimals. Gross pay must be positive and cover take-home pay plus employee deposits. Rates are in percentage points. A zero take-home amount gives a null cash rate. Negative savings remain visible. Invalid inputs raise RangeError. Returned money uses integer cents. Round the target up to the first cent that meets it. A negative spending limit is the amount still missing at zero spending. A 20% target here requires $1,200 per month, $200 more than the example. Annual savings assume twelve identical months.

## Embed the widget

Import `renderCalculator` and `mountCalculator` from `@thefutureedge/savings-rate-calculator/widget` and load `@thefutureedge/savings-rate-calculator/widget.css`. Put the fixed HTML returned by `renderCalculator()` in a dedicated element. Call `const dispose = mountCalculator(element)` once and call `dispose()` on removal. Avoid analytics, replay scripts and logging on pages handling personal values.

## Development

Use Node.js 24 and npm. No dependencies. Run `npm run build` to regenerate the self-contained demo, `npm test` to check the model and demo consistency, and `npm pack` to create the archive. TypeScript declarations are included. The engine and UI are separate. These examples are educational and use fictional numbers.

MIT. See [security and maintenance](SECURITY.md). Contributions should include a reproducible example, a regression test and any changes to assumptions or rounding.
