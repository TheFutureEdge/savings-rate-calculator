import { scenarioChanges, calculate, toCsv } from './index.js'

const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const money = cents => usd.format(cents / 100)
const metric = (name,value) => '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>'
function field(name, label, value, step = '0.01', suffix = '') {
  const kind = step === 'date' ? 'type="date"' : 'type="number" inputmode="decimal" min="0" step="' + step + '"'
  return '<label>' + label + '<input ' + kind + ' name="' + name + '" aria-label="' + label + suffix +
    '" autocomplete="off" required value="' + value + '"></label>'
}

const examples = [
  ['Monthly pay',{gross:6000,takeHome:4000,spending:3300,payroll:300,employer:200,target:20}],
  ['No payroll plan',{gross:4200,takeHome:3400,spending:2400,payroll:0,employer:0,target:20}],
  ['Tight month',{gross:5000,takeHome:3800,spending:4100,payroll:100,employer:100,target:10}],
]
function controls(data) {
  return field('gross','Gross pay ($)',data.gross) + field('takeHome','Take-home pay ($)',data.takeHome) +
    field('spending','Spending from take-home pay ($)',data.spending) +
    field('payroll','Your savings withheld from pay ($)',data.payroll) +
    field('employer','Employer contribution ($)',data.employer) +
    field('target','Personal target (% of gross pay)',data.target)
}
const percent = x => x === null ? 'N/A' : x.toFixed(2) + '%'
const summary = p => percent(p.personalRate) + ' personal savings rate'
function schedule(p) {
  const bar = (title, value, base, rate) => '<li><div><span>' + title + '</span><b>' + percent(rate) + '</b></div>' +
    '<div class="rate-track" aria-hidden="true"><i style="width:' + Math.min(100,Math.abs(rate || 0)).toFixed(4) + '%" class="' +
    (value < 0 ? 'deficit' : '') + '"></i></div><small>' + money(value) + ' / ' + money(base) + '</small></li>'
  const gap = p.gapCents === 0 ? 'You meet your ' + p.target + '% goal. You are saving ' +
    money(p.personalCents - p.requiredCents) + ' above the monthly minimum.' :
    p.spendingLimitCents < 0 ? 'Even with no spending you would be ' + money(-p.spendingLimitCents) +
      ' short of this target. Revisit your income or target.' :
      'To meet your ' + p.target + '% target, save another ' + money(p.gapCents) +
      ' a month. That puts spending at ' + money(p.spendingLimitCents) + ' or less with the same pay.'
  return '<div class="wealth-lead"><h3>Personal savings rate</h3><strong>' + percent(p.personalRate) +
    '</strong><p>' + gap + '</p><dl>' + metric('Cash left',money(p.cashCents)) +
    metric('You save',money(p.personalCents)) + metric('With employer',money(p.totalCents)) + '</dl></div>' +
    '<div class="wealth-chart"><h3>Three ways to measure saving</h3><ol>' +
    bar('Cash / take-home pay',p.cashCents,p.takeHomeCents,p.cashRate) +
    bar('Your savings / gross pay',p.personalCents,p.grossCents,p.personalRate) +
    bar('With employer / total pay',p.totalCents,p.compensationCents,p.combinedRate) +
    '</ol><p>Payroll savings count once. Employer contributions enter both sides of the last calculation.</p>' +
    (!p.takeHomeCents ? '<p>A cash rate needs positive take-home pay.</p>' : '') +
    (p.cashCents < 0 ? '<p>Spending exceeds take-home pay by ' + money(-p.cashCents) + '. Orange bars show deficits. Bars stop at 100%.</p>' : '') +
    '</div><div class="wealth-chart"><h3>At this pace</h3><p>Over 12 identical months your personal ' +
    (p.annualCents < 0 ? 'shortfall would be ' : 'savings would be ') + '<b>' + money(Math.abs(p.annualCents)) +
    '</b> before any investment growth. Your target requires ' + money(p.requiredCents) + ' per month.</p></div>'
}

export function renderCalculator() {
  const plan = calculate(examples[0][1])
  return '<div class="savings-tool"><div class="wealth-controls"><h3>One month of income</h3>' +
    '<p>Use US dollars. Enter take-home pay after taxes and payroll deductions. Examples replace your inputs.</p>' +
    '<div class="wealth-scenarios">' + examples.map(([title],i) => '<button type="button" data-scenario="' + i + '">' + title + '</button>').join('') +
    '</div><button class="quick" type="button" data-jump>' + summary(plan) + ' ↓</button>' +
    '<div class="wealth-fields">' + controls(examples[0][1]) + '</div>' +
    '<div class="wealth-actions"><button type="button" data-export>Download CSV</button><button type="button" data-reset>Reset</button></div>' +
    '<p>Private to this tab. Keep downloaded files safe.</p></div>' +
    '<div class="wealth-output" tabindex="-1" role="region" aria-label="One month of income results">' +
    '<div class="wealth-status" role="status" aria-atomic="true"></div>' +
    '<div data-results>' + schedule(plan) + '</div></div></div>'
}

export function mountCalculator(root) {
  const compare = createComparison()
  const find = selector => root.querySelector(selector)
  const result = find('[data-results]')
  const status = find('[role=status]')
  const download = find('[data-export]')
  const quick = find('[data-jump]')
  const input = name => find('[name="' + name + '"]')
  const number = name => input(name).valueAsNumber

  function update() {
    let plan
    try {
      plan = calculate(Object.fromEntries(Object.keys(examples[0][1]).map(key => [key, number(key)])))
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      download.disabled = true
      quick.textContent = 'Review inputs ↓'
      const message = document.createElement('p')
      message.className = 'wealth-error'
      message.textContent = status.textContent = error.message
      result.replaceChildren(message)
      return
    }
    download.disabled = false
    // Only numbers and validated ISO dates are rendered here.
    result.innerHTML = schedule(plan)
    compare(result, plan)
    status.textContent = summary(plan)
    quick.textContent = summary(plan) + ' ↓'
    return plan
  }
  function click(event) {
    const b = event.target.closest('button')
    if (!b || !root.contains(b) || b.disabled) return
    if (b === quick) {
      const output = find('.wealth-output')
      output.focus({ preventScroll: true })
      output.scrollIntoView({block:'start'})
      return
    }
    if (b === download) {
      const plan = update()
      if (!plan) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([toCsv(plan)], {type:'text/csv;charset=utf-8'}))
      link.download = 'savings-rate-calculator.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      return
    }

    if (b.hasAttribute('data-reset') || b.hasAttribute('data-scenario')) {
      find('.wealth-fields').innerHTML = controls(examples[Number(b.dataset.scenario ?? 0)][1])
      update()
    }
  }
  root.addEventListener('input', update)
  root.addEventListener('click', click)
  update()
  return () => {
    root.removeEventListener('input', update)
    root.removeEventListener('click', click)
  }
}

// Scoped to one mount. Only model results are retained, never raw fields or storage.
function createComparison() {
  let pinned
  const format = (value, unit) => {
    if (value === null) return 'Not reached'
    const n = Math.abs(value) < 0.005 ? 0 : value
    return unit === '$' ? n.toLocaleString('en-US', {style:'currency', currency:'USD'})
      : n.toLocaleString('en-US',{maximumFractionDigits:2}) + (unit === '%' ? '%' : ' ' + unit)
  }
  return function show(container, current, context = '') {
    const slot = document.createElement('section')
    slot.className = 'plan-compare'
    slot.setAttribute('aria-label','Compare scenarios')
    function draw() {
      const rows = scenarioChanges(current, pinned?.result)
      slot.replaceChildren()
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = pinned ? 'Clear comparison' : 'Pin these results'
      button.onclick = event => {
        event.stopPropagation()
        pinned = pinned ? undefined : { result:current, context }
        draw()
        slot.querySelector('button').focus({preventScroll:true})
      }
      slot.append(button)
      const note = document.createElement('p')
      note.textContent = pinned ? 'Change the inputs to compare against the pinned results in this tab.' : 'Change spending or payroll savings to compare what you keep each month and each year.'
      slot.append(note)
      if (!pinned) return
      const grid = document.createElement('div')
      grid.className = 'plan-values'
      function cell(value, tag = 'span') {
        const el = document.createElement(tag)
        el.textContent = value
        grid.append(el)
      }
      cell('Measure','b')
      cell('Pinned' + (pinned.context ? ' · '+pinned.context : ''),'b')
      cell('Now' + (context ? ' · '+context : ''),'b')
      for (const row of rows) {
        cell(row.label)
        cell(format(row.before,row.unit))
        const delta = row.change
        const label = delta === null ? '' : (delta >= 0.005 ? '+' : '') + format(delta, row.unit === '%' ? 'pp' : row.unit)
        cell(format(row.value,row.unit),'b')
        if (label) {
          const change = document.createElement('small')
          change.textContent = label
          grid.lastChild.append(change)
        }
      }
      slot.append(grid)
      note.textContent = 'Changes below each current value are relative to pinned results.' +
        (rows.some(row=>row.unit === '%' || row.unit === 'pp') ? ' pp means percentage points.' : '')
    }
    draw()
    const first = container.firstElementChild
    if (first) first.after(slot)
    else container.append(slot)
  }
}
