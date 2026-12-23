export interface Input {
  gross: number
  takeHome: number
  spending: number
  payroll?: number
  employer?: number
  target?: number
}
export interface Plan {
  grossCents: number; takeHomeCents: number; spendingCents: number
  payrollCents: number; employerCents: number; target: number
  cashCents: number; personalCents: number; totalCents: number; compensationCents: number
  cashRate: number | null; personalRate: number; combinedRate: number
  requiredCents: number; gapCents: number; spendingLimitCents: number; annualCents: number
}
export function calculate(input: Input): Plan
export function toCsv(plan: Plan): string
export function scenarioChanges(current: Plan, pinned?: Plan): Array<{
  label: string; unit: string; before: number | null; value: number | null; change: number | null
}>
