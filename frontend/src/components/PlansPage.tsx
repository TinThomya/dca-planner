import { useMemo, useState } from 'react'
import type { PlanSummary } from '../api'
import { useI18n, type MessageKey } from '../i18n'
import { href } from '../router'

type Sort = 'newest' | 'oldest' | 'value' | 'name'

interface Props {
  plans: PlanSummary[]
  loading: boolean
  error: MessageKey | null
  onRetry: () => void
  onDelete: (id: number) => Promise<void>
}

// Saved plans on their own page, laid out as a grid with search and sorting,
// so a long list no longer pushes the calculator down.
export function PlansPage({ plans, loading, error, onRetry, onDelete }: Props) {
  const { t, locale } = useI18n()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('newest')

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? plans.filter((p) => p.name.toLowerCase().includes(q)) : [...plans]
    // The API returns newest first (by id); other orders are applied here.
    if (sort === 'oldest') list.reverse()
    if (sort === 'value') list.sort((a, b) => b.total_value - a.total_value)
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, locale))
    return list
  }, [plans, query, sort, locale])

  return (
    <section className="card plans-page">
      <header className="plans-head">
        <h2>{t('navPlans')} {plans.length > 0 && <span className="count">{plans.length}</span>}</h2>
        {plans.length > 0 && (
          <div className="plans-tools">
            <input
              type="search"
              placeholder={t('searchPlaceholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t('searchPlaceholder')}
            />
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('sortLabel')}>
              <option value="newest">{t('sortNewest')}</option>
              <option value="oldest">{t('sortOldest')}</option>
              <option value="value">{t('sortValue')}</option>
              <option value="name">{t('sortName')}</option>
            </select>
          </div>
        )}
      </header>

      {loading && plans.length === 0 && <p className="muted"><span className="spinner dark" /> {t('loadingPlans')}</p>}

      {error && (
        <div className="alert">
          {t(error)} <button className="link" onClick={onRetry}>{t('retry')}</button>
        </div>
      )}

      {!loading && !error && plans.length === 0 && (
        <div className="empty-state">
          <p className="muted">{t('noPlans')}</p>
          <a className="btn primary" href={href.calculator}>{t('goCalculate')}</a>
        </div>
      )}

      {plans.length > 0 && query.trim() && (
        <p className="muted small">
          {shown.length === 0 ? t('noMatches', { query: query.trim() }) : t('showingCount', { shown: shown.length, total: plans.length })}
        </p>
      )}

      <ul className="plan-grid">
        {shown.map((p) => <PlanCard key={p.id} plan={p} onDelete={onDelete} />)}
      </ul>
    </section>
  )
}

function PlanCard({ plan, onDelete }: { plan: PlanSummary; onDelete: (id: number) => Promise<void> }) {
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
    <li className="plan-card">
      <a className="plan-card-main" href={href.plan(plan.id)}>
        <span className="plan-name">{plan.name}</span>
        <span className="plan-value">{formatMoney(plan.total_value)}</span>
        <span className="plan-meta">
          {formatMoney(plan.monthly_investment)}{t('perMonth')} · {plan.years}{t('yearsShort')} · {plan.annual_return_rate}%
        </span>
        <span className="plan-date">{formatShortDate(plan.created_at)}</span>
      </a>
      <div className="plan-card-actions">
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
