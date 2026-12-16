import { useState } from 'react'
import type { PlanSummary } from '../api'
import { formatMoney, formatShortDate } from '../format'

interface Props {
  plans: PlanSummary[]
  loading: boolean
  error: string | null
  selectedId: number | null
  onRetry: () => void
  onSelect: (id: number) => void
  onDelete: (id: number) => Promise<void>
}

export function SavedPlans({ plans, loading, error, selectedId, onRetry, onSelect, onDelete }: Props) {
  return (
    <aside className="card saved">
      <h2>Saved plans {plans.length > 0 && <span className="count">{plans.length}</span>}</h2>

      {loading && plans.length === 0 && <p className="muted"><span className="spinner dark" /> Loading plans…</p>}

      {error && (
        <div className="alert">
          {error} <button className="link" onClick={onRetry}>Retry</button>
        </div>
      )}

      {!loading && !error && plans.length === 0 && (
        <p className="muted empty">No saved plans yet. Calculate a plan and save it to see it here.</p>
      )}

      <ul className="plan-list">
        {plans.map((p) => (
          <PlanItem key={p.id} plan={p} selected={p.id === selectedId} onSelect={onSelect} onDelete={onDelete} />
        ))}
      </ul>
    </aside>
  )
}

function PlanItem({ plan, selected, onSelect, onDelete }: {
  plan: PlanSummary
  selected: boolean
  onSelect: (id: number) => void
  onDelete: (id: number) => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await onDelete(plan.id)
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <li className={`plan ${selected ? 'selected' : ''}`}>
      <button className="plan-main" onClick={() => onSelect(plan.id)}>
        <span className="plan-name">{plan.name}</span>
        <span className="plan-value">{formatMoney(plan.total_value)}</span>
        <span className="plan-meta">
          {formatMoney(plan.monthly_investment)}/mo · {plan.years}y · {plan.annual_return_rate}%
        </span>
        <span className="plan-date">{formatShortDate(plan.created_at)}</span>
      </button>
      <div className="plan-actions">
        {confirming ? (
          <>
            <button className="btn danger small" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
            <button className="btn small" onClick={() => setConfirming(false)} disabled={deleting}>Cancel</button>
          </>
        ) : (
          <button className="icon-btn" aria-label={`Delete ${plan.name}`} onClick={() => setConfirming(true)}>✕</button>
        )}
      </div>
    </li>
  )
}
