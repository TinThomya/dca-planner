import { useState, type FormEvent } from 'react'
import type { DcaResult } from '../api'
import { errorKey } from '../errors'
import { useI18n, type MessageKey } from '../i18n'
import { validatePlanName, type ErrorMsg } from '../validation'
import { GrowthChart } from './GrowthChart'

interface Props {
  result: DcaResult
  heading: string
  subheading?: string
  // Only passed for a fresh calculation; saved plans are not saved again.
  onSave?: (name: string) => Promise<void>
}

export function Results({ result, heading, subheading, onSave }: Props) {
  const { t, formatMoney } = useI18n()
  const [view, setView] = useState<'chart' | 'table'>('chart')

  return (
    <section className="card results">
      <header className="results-head">
        <div>
          <h2>{heading}</h2>
          {subheading && <p className="muted">{subheading}</p>}
        </div>
        {onSave && <SaveForm onSave={onSave} />}
      </header>

      <div className="metrics">
        <Metric label="totalPrincipal" value={result.total_principal} />
        <Metric label="compoundProfit" value={result.compound_profit} accent />
        <Metric label="totalValue" value={result.total_value} strong />
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={view === 'chart'} onClick={() => setView('chart')}>{t('tabChart')}</button>
        <button role="tab" aria-selected={view === 'table'} onClick={() => setView('table')}>{t('tabTable')}</button>
      </div>

      {view === 'chart' ? (
        <GrowthChart data={result.yearly_breakdown} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>{t('colYear')}</th><th>{t('colPrincipal')}</th><th>{t('colProfit')}</th><th>{t('colValue')}</th></tr>
            </thead>
            <tbody>
              {result.yearly_breakdown.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  <td>{formatMoney(r.total_principal)}</td>
                  <td className="pos">{formatMoney(r.total_profit)}</td>
                  <td><strong>{formatMoney(r.total_value)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Metric({ label, value, accent, strong }: { label: MessageKey; value: number; accent?: boolean; strong?: boolean }) {
  const { t, formatMoney } = useI18n()
  return (
    <div className={`metric ${accent ? 'accent' : ''} ${strong ? 'strong' : ''}`}>
      <span className="metric-label">{t(label)}</span>
      <span className="metric-value">{formatMoney(value)}</span>
    </div>
  )
}

function SaveForm({ onSave }: { onSave: (name: string) => Promise<void> }) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [error, setError] = useState<ErrorMsg | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const nameError = validatePlanName(name)
    if (nameError) return setError(nameError)
    setSaving(true)
    setError(null)
    try {
      await onSave(name.trim())
      setName('')
    } catch (err) {
      setError({ key: errorKey(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="save-form" onSubmit={handleSubmit} noValidate>
      <div className="save-row">
        <input
          type="text"
          placeholder={t('namePlaceholder')}
          value={name}
          maxLength={120}
          onChange={(e) => { setName(e.target.value); setError(null) }}
          aria-invalid={!!error}
        />
        <button type="submit" className="btn" disabled={saving}>{saving ? t('saving') : t('savePlan')}</button>
      </div>
      {error && <span className="field-error">{t(error.key, error.params)}</span>}
    </form>
  )
}
