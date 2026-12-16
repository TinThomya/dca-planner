import { useState, type FormEvent } from 'react'
import type { DcaInput } from '../api'
import { useI18n, type MessageKey } from '../i18n'
import { validateForm, type ErrorMsg, type FormErrors, type FormValues } from '../validation'

interface Props {
  loading: boolean
  serverErrors: FormErrors
  onCalculate: (input: DcaInput) => void
}

const FIELDS: { key: keyof FormValues; label: MessageKey; hint: MessageKey; suffix?: MessageKey | '%' }[] = [
  { key: 'initial_investment', label: 'initialLabel', hint: 'initialHint' },
  { key: 'monthly_investment', label: 'monthlyLabel', hint: 'monthlyHint' },
  { key: 'years', label: 'yearsLabel', hint: 'yearsHint', suffix: 'yearsSuffix' },
  { key: 'annual_return_rate', label: 'rateLabel', hint: 'rateHint', suffix: '%' },
]

export function CalculatorForm({ loading, serverErrors, onCalculate }: Props) {
  const { t, lang } = useI18n()
  const [values, setValues] = useState<FormValues>({
    initial_investment: '10000',
    monthly_investment: '1000',
    years: '10',
    annual_return_rate: '8',
  })
  const [errors, setErrors] = useState<FormErrors>({})

  // Backend messages are English; in Thai we show the translated generic text.
  const show = (e: ErrorMsg) => (e.raw && lang === 'en' ? e.raw : t(e.key, e.params))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const { input, errors } = validateForm(values)
    setErrors(errors)
    if (input) onCalculate(input)
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{t('formTitle')}</h2>
      {FIELDS.map(({ key, label, hint, suffix }) => {
        const error = errors[key] ?? serverErrors[key]
        return (
          <label key={key} className={`field ${error ? 'has-error' : ''}`}>
            <span className="field-label">{t(label)}</span>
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
              {suffix && <span className="suffix">{suffix === '%' ? '%' : t(suffix)}</span>}
            </span>
            <span id={`${key}-msg`} className={error ? 'field-error' : 'field-hint'}>
              {error ? show(error) : t(hint)}
            </span>
          </label>
        )
      })}
      <button type="submit" className="btn primary" disabled={loading}>
        {loading ? <span className="spinner" aria-label={t('calculating')} /> : t('calculate')}
      </button>
    </form>
  )
}
