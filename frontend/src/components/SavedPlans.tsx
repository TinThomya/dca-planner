import { useState } from 'react'
import type { PlanSummary } from '../api'
import { useI18n, type MessageKey } from '../i18n'

interface Props {
  plans: PlanSummary[]
  loading: boolean
  error: MessageKey | null
  selectedId: number | null
  onRetry: () => void
  onSelect: (id: number) => void
  onDelete: (id: number) => Promise<void>
}

export function SavedPlans({ plans, loading, error, selectedId, onRetry, onSelect, onDelete }: Props) {
  const { t } = useI18n()
  return (
    <aside className="card saved">
      <h2>{t('savedPlans')} {plans.length > 0 && <span className="count">{plans.length}</span>}</h2>

      {loading && plans.length === 0 && <p className="muted"><span className="spinner dark" /> {t('loadingPlans')}</p>}

      {error && (
        <div className="alert">
          {t(error)} <button className="link" onClick={onRetry}>{t('retry')}</button>
        </div>
      )}

      {!loading && !error && plans.length === 0 && (
        <p className="muted empty">{t('noPlans')}</p>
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
  const { t, formatMoney, formatShortDate } = useI18n()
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
          {formatMoney(plan.monthly_investment)}{t('perMonth')} · {plan.years}{t('yearsShort')} · {plan.annual_return_rate}%
        </span>
        <span className="plan-date">{formatShortDate(plan.created_at)}</span>
      </button>
      <div className="plan-actions">
        {confirming ? (
          <>
            <button className="btn danger small" onClick={handleDelete} disabled={deleting}>
              {deleting ? t('deleting') : t('delete')}
            </button>
            <button className="btn small" onClick={() => setConfirming(false)} disabled={deleting}>{t('cancel')}</button>
          </>
        ) : (
          <button className="icon-btn" aria-label={t('deletePlanAria', { name: plan.name })} onClick={() => setConfirming(true)}>✕</button>
        )}
      </div>
    </li>
  )
}
