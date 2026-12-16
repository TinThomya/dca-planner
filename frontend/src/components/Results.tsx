import { useState, type FormEvent } from 'react'
import type { DcaResult } from '../api'
import { formatMoney } from '../format'
import { validatePlanName } from '../validation'
import { GrowthChart } from './GrowthChart'

interface Props {
  result: DcaResult
  heading: string
  subheading?: string
  // Only passed for a fresh calculation; saved plans are not saved again.
  onSave?: (name: string) => Promise<void>
}

export function Results({ result, heading, subheading, onSave }: Props) {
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
        <Metric label="Total principal" value={result.total_principal} />
        <Metric label="Compound profit" value={result.compound_profit} accent />
        <Metric label="Total value" value={result.total_value} strong />
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={view === 'chart'} onClick={() => setView('chart')}>Chart</button>
        <button role="tab" aria-selected={view === 'table'} onClick={() => setView('table')}>Yearly table</button>
      </div>

      {view === 'chart' ? (
        <GrowthChart data={result.yearly_breakdown} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Year</th><th>Principal</th><th>Profit</th><th>Value</th></tr>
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

function Metric({ label, value, accent, strong }: { label: string; value: number; accent?: boolean; strong?: boolean }) {
  return (
    <div className={`metric ${accent ? 'accent' : ''} ${strong ? 'strong' : ''}`}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">{formatMoney(value)}</span>
    </div>
  )
}

function SaveForm({ onSave }: { onSave: (name: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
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
      setError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="save-form" onSubmit={handleSubmit} noValidate>
      <div className="save-row">
        <input
          type="text"
          placeholder="Name this plan"
          value={name}
          maxLength={120}
          onChange={(e) => { setName(e.target.value); setError(null) }}
          aria-invalid={!!error}
        />
        <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save plan'}</button>
      </div>
      {error && <span className="field-error">{error}</span>}
    </form>
  )
}
