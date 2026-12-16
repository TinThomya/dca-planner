// Frontend validation. Mirrors the backend rules in backend/app/schemas.py so the
// user gets instant feedback; the backend still validates everything again.
import type { DcaInput } from './api'
import type { MessageKey } from './i18n'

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

// Errors are stored as message keys (not text) so they re-render in the
// current language if the user switches language after a failed submit.
// `raw` holds the backend's original English message, if the error came from the API.
export interface ErrorMsg {
  key: MessageKey
  params?: Record<string, string | number>
  raw?: string
}

export type FormErrors = Partial<Record<keyof FormValues, ErrorMsg>>

const err = (key: MessageKey, params?: ErrorMsg['params']): ErrorMsg => ({ key, params })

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
    if (n === null) errors.initial_investment = err('errNumber')
    else if (n < 0) errors.initial_investment = err('errNegative')
    else if (n > LIMITS.maxAmount) errors.initial_investment = err('errTooLarge')
    else initial = n
  }

  // Monthly investment: required, more than 0
  const monthly = parseNumber(values.monthly_investment)
  if (values.monthly_investment.trim() === '') errors.monthly_investment = err('errRequired')
  else if (monthly === null) errors.monthly_investment = err('errNumber')
  else if (monthly <= 0) errors.monthly_investment = err('errPositive')
  else if (monthly > LIMITS.maxAmount) errors.monthly_investment = err('errTooLarge')

  // Years: required, whole number 1-50
  const years = parseNumber(values.years)
  if (values.years.trim() === '') errors.years = err('errRequired')
  else if (years === null) errors.years = err('errNumber')
  else if (!Number.isInteger(years)) errors.years = err('errWholeYears')
  else if (years < 1 || years > LIMITS.maxYears) errors.years = err('errYearsRange', { max: LIMITS.maxYears })

  // Annual return: required, 0-100 %
  const rate = parseNumber(values.annual_return_rate)
  if (values.annual_return_rate.trim() === '') errors.annual_return_rate = err('errRequired')
  else if (rate === null) errors.annual_return_rate = err('errNumber')
  else if (rate < 0) errors.annual_return_rate = err('errNegative')
  else if (rate > LIMITS.maxRate) errors.annual_return_rate = err('errRateMax', { max: LIMITS.maxRate })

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

export function validatePlanName(name: string): ErrorMsg | null {
  const s = name.trim()
  if (!s) return err('errNameRequired')
  if (s.length > LIMITS.maxNameLength) return err('errNameLength', { max: LIMITS.maxNameLength })
  return null
}
