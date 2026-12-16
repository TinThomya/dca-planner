// Frontend validation. Mirrors the backend rules in backend/app/schemas.py so the
// user gets instant feedback; the backend still validates everything again.
import type { DcaInput } from './api'

export const LIMITS = {
  maxAmount: 1_000_000_000,
  maxYears: 50,
  maxRate: 100,
  maxNameLength: 100,
}

export interface FormValues {
  initial_investment: string
  monthly_investment: string
  years: string
  annual_return_rate: string
}

export type FormErrors = Partial<Record<keyof FormValues, string>>

// Only plain decimal numbers: no "1e5", no "12abc", no spaces in the middle.
const NUMBER_PATTERN = /^\d+(\.\d+)?$/

function parseNumber(raw: string): number | null {
  const s = raw.trim().replace(/,/g, '')
  const negative = s.startsWith('-')
  const digits = negative ? s.slice(1) : s
  if (!NUMBER_PATTERN.test(digits)) return null
  return negative ? -Number(digits) : Number(digits) // range checks report negatives
}

export function validateForm(values: FormValues): { input?: DcaInput; errors: FormErrors } {
  const errors: FormErrors = {}

  // Initial lump sum: optional, 0 or more
  let initial = 0
  if (values.initial_investment.trim() !== '') {
    const n = parseNumber(values.initial_investment)
    if (n === null) errors.initial_investment = 'Enter a number'
    else if (n < 0) errors.initial_investment = 'Cannot be negative'
    else if (n > LIMITS.maxAmount) errors.initial_investment = 'Too large'
    else initial = n
  }

  // Monthly investment: required, more than 0
  const monthly = parseNumber(values.monthly_investment)
  if (values.monthly_investment.trim() === '') errors.monthly_investment = 'Required'
  else if (monthly === null) errors.monthly_investment = 'Enter a number'
  else if (monthly <= 0) errors.monthly_investment = 'Must be more than 0'
  else if (monthly > LIMITS.maxAmount) errors.monthly_investment = 'Too large'

  // Years: required, whole number 1-50
  const years = parseNumber(values.years)
  if (values.years.trim() === '') errors.years = 'Required'
  else if (years === null) errors.years = 'Enter a number'
  else if (!Number.isInteger(years)) errors.years = 'Whole years only'
  else if (years < 1 || years > LIMITS.maxYears) errors.years = `Between 1 and ${LIMITS.maxYears}`

  // Annual return: required, 0-100 %
  const rate = parseNumber(values.annual_return_rate)
  if (values.annual_return_rate.trim() === '') errors.annual_return_rate = 'Required'
  else if (rate === null) errors.annual_return_rate = 'Enter a number'
  else if (rate < 0) errors.annual_return_rate = 'Cannot be negative'
  else if (rate > LIMITS.maxRate) errors.annual_return_rate = `At most ${LIMITS.maxRate}%`

  if (Object.keys(errors).length > 0) return { errors }
  return {
    errors,
    input: {
      initial_investment: initial,
      monthly_investment: monthly!,
      years: years!,
      annual_return_rate: rate!,
    },
  }
}

export function validatePlanName(name: string): string | null {
  const s = name.trim()
  if (!s) return 'Give the plan a name'
  if (s.length > LIMITS.maxNameLength) return `At most ${LIMITS.maxNameLength} characters`
  return null
}
