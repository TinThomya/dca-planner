import { useEffect, useState } from 'react'
import { api, type DcaInput, type PlanDetail } from '../api'
import { errorKey } from '../errors'
import { useI18n, type MessageKey } from '../i18n'
import { href, navigate } from '../router'
import { Results } from './Results'

interface Props {
  id: number
  describe: (input: DcaInput) => string
  onDelete: (id: number) => Promise<void>
}

// Full details of one saved plan at #/plans/:id. The parent renders this with
// key={id}, so each plan id gets a fresh component (and a fresh loading state).
export function PlanDetailPage({ id, describe, onDelete }: Props) {
  const { t, formatDate } = useI18n()
  const [plan, setPlan] = useState<PlanDetail | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.getPlan(id)
      .then((p) => { if (!cancelled) setPlan(p) })
      .catch((err) => { if (!cancelled) setError(errorKey(err)) })
    return () => { cancelled = true }
  }, [id])

  async function handleDelete() {
    setDeleting(true)
    try {
      await onDelete(id)
      navigate(href.plans)
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <div className="detail-page">
      <div className="detail-bar">
        <a className="link" href={href.plans}>{t('backToPlans')}</a>
        {plan && (confirming ? (
          // Ask before deleting, like the saved plans list does.
          <div className="detail-confirm" role="group" aria-label={t('confirmDelete')}>
            <span className="muted">{t('confirmDelete')}</span>
            <button className="btn danger small" onClick={handleDelete} disabled={deleting} autoFocus>
              {deleting ? t('deleting') : t('delete')}
            </button>
            <button className="btn small" onClick={() => setConfirming(false)} disabled={deleting}>{t('cancel')}</button>
          </div>
        ) : (
          <button className="btn danger small" onClick={() => setConfirming(true)}>
            {t('delete')}
          </button>
        ))}
      </div>

      {!plan && !error && (
        <section className="card"><p className="muted"><span className="spinner dark" /> {t('loadingPlan')}</p></section>
      )}
      {error && <div className="alert" role="alert">{t(error)}</div>}

      {plan && (
        <Results
          result={plan}
          heading={plan.name}
          subheading={`${describe(plan)} · ${t('savedOn', { date: formatDate(plan.created_at) })}`}
        />
      )}
    </div>
  )
}
