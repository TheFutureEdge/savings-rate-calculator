// Inputs use one period, one currency and no assumed tax or matching rules.
function hundredths(value, limit, label) {
  if (!Number.isFinite(value) || value < 0 || value > limit || !/^\d+(\.\d{1,2})?$/.test(String(value)))
    throw new RangeError(label + ' must be between 0 and ' + limit + ' with up to two decimals.')
  return Math.round(value * 100)
}

export function calculate({ gross, takeHome, spending, payroll = 0, employer = 0, target = 20 } = {}) {
  const grossCents = hundredths(gross, 10000000, 'Gross pay')
  const takeHomeCents = hundredths(takeHome, 10000000, 'Take-home pay')
  const spendingCents = hundredths(spending, 10000000, 'Spending')
  const payrollCents = hundredths(payroll, 10000000, 'Employee savings')
  const employerCents = hundredths(employer, 10000000, 'Employer contribution')
  const goal = hundredths(target, 100, 'Target percentage')
  if (!grossCents) throw new RangeError('Enter positive gross pay to calculate a savings rate.')
  if (takeHomeCents + payrollCents > grossCents)
    throw new RangeError('Take-home pay plus your payroll savings cannot exceed gross pay. Use amounts for the same month.')
  const cashCents = takeHomeCents - spendingCents
  const personalCents = cashCents + payrollCents
  const totalCents = personalCents + employerCents
  const compensationCents = grossCents + employerCents
  // Round up once, so even a fractional-cent target is actually met.
  const requiredCents = Math.ceil(grossCents * goal / 10000)
  const gapCents = Math.max(0, requiredCents - personalCents)
  const spendingLimitCents = takeHomeCents + payrollCents - requiredCents
  return { grossCents, takeHomeCents, spendingCents, payrollCents, employerCents, target,
    cashCents, personalCents, totalCents, compensationCents,
    cashRate: takeHomeCents ? 100 * cashCents / takeHomeCents : null,
    personalRate: 100 * personalCents / grossCents,
    combinedRate: 100 * totalCents / compensationCents,
    requiredCents, gapCents, spendingLimitCents, annualCents: personalCents * 12 }
}

export function toCsv(plan) {
  const money = n => (n / 100).toFixed(2)
  const ratio = n => n === null ? '' : n.toFixed(6)
  return [
    ['Monthly US dollars','Amount'],
    ...[['Gross pay',plan.grossCents],['Take-home pay',plan.takeHomeCents],
      ['Spending',plan.spendingCents],['Payroll savings',plan.payrollCents],
      ['Employer contribution',plan.employerCents]].map(([label,cents]) => [label,money(cents)]),
    [], ['Measure','Saved USD','Income USD','Percent'],
    ['Cash',money(plan.cashCents),money(plan.takeHomeCents),ratio(plan.cashRate)],
    ['Personal',money(plan.personalCents),money(plan.grossCents),ratio(plan.personalRate)],
    ['With employer',money(plan.totalCents),money(plan.compensationCents),ratio(plan.combinedRate)],
    [], ['Target percent','Required USD','Extra per month USD','Spending ceiling USD','Unfunded at zero spending USD','Annual personal savings USD'],
    [plan.target, money(plan.requiredCents), money(plan.gapCents), money(Math.max(0,plan.spendingLimitCents)),
      money(Math.max(0,-plan.spendingLimitCents)), money(plan.annualCents)]
  ].map(row => row.join(',')).join('\r\n') + '\r\n'
}
// Turn the exact model output into comparable metrics without parsing display text.
export function scenarioChanges(current, pinned) {
  function values(r) {
    return [
      ['Cash left', r.cashCents / 100, '$'],
      ['Personal savings', r.personalCents / 100, '$'],
      ['Personal rate', r.personalRate, '%'],
      ['Annual savings', r.annualCents / 100, '$']
    ]
  }
  const saved = pinned ? values(pinned) : []
  return values(current).map(([label, value, unit], i) => {
    const before = saved[i]?.[1] ?? null
    const change = before === null || value === null ? null : value - before
    return { label, unit, before, value, change }
  })
}
