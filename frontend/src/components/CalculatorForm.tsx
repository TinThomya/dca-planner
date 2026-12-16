import { useState, type FormEvent } from 'react'
import type { DcaInput } from '../api'
import { validateForm, type FormErrors, type FormValues } from '../validation'

interface Props {
  loading: boolean
  serverErrors: FormErrors
  onCalculate: (input: DcaInput) => void
}

const FIELDS: { key: keyof FormValues; label: string; hint: string; suffix?: string }[] = [
  { key: 'initial_investment', label: 'Initial lump sum', hint: 'Optional, invested on day one' },
  { key: 'monthly_investment', label: 'Monthly investment', hint: 'Added at the end of each month' },
  { key: 'years', label: 'Duration', hint: '1 to 50 years', suffix: 'years' },
  { key: 'annual_return_rate', label: 'Expected annual return', hint: '0 to 100', suffix: '%' },
]

export function CalculatorForm({ loading, serverErrors, onCalculate }: Props) {
  const [values, setValues] = useState<FormValues>({
    initial_investment: '10000',
    monthly_investment: '1000',
    years: '10',
    annual_return_rate: '8',
  })
  const [errors, setErrors] = useState<FormErrors>({})

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const { input, errors } = validateForm(values)
    setErrors(errors)
    if (input) onCalculate(input)
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>Plan your DCA</h2>
      {FIELDS.map(({ key, label, hint, suffix }) => {
        const error = errors[key] ?? serverErrors[key]
        return (
          <label key={key} className={`field ${error ? 'has-error' : ''}`}>
            <span className="field-label">{label}</span>
            <span className="input-wrap">
              {/* type="text" + inputMode keeps a numeric keyboard on mobile while
                  letting our own validation decide what is a valid number */}
              <input
                type="text"
                inputMode="decimal"
                name={key}
                value={values[key]}
                onChange={(e) => {
                  setValues({ ...values, [key]: e.target.value })
                  setErrors({ ...errors, [key]: undefined })
                }}
                aria-invalid={!!error}
                aria-describedby={`${key}-msg`}
                placeholder={key === 'initial_investment' ? '0' : ''}
              />
              {suffix && <span className="suffix">{suffix}</span>}
            </span>
            <span id={`${key}-msg`} className={error ? 'field-error' : 'field-hint'}>
              {error ?? hint}
            </span>
          </label>
        )
      })}
      <button type="submit" className="btn primary" disabled={loading}>
        {loading ? <span className="spinner" aria-label="Calculating" /> : 'Calculate'}
      </button>
    </form>
  )
}
