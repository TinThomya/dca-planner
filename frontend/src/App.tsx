import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type DcaInput, type DcaResult, type PlanSummary } from './api'
import { CalculatorForm } from './components/CalculatorForm'
import { PlanDetailPage } from './components/PlanDetailPage'
import { PlansPage } from './components/PlansPage'
import { Results } from './components/Results'
import { errorKey } from './errors'
import { LanguageSwitcher, useI18n, type MessageKey } from './i18n'
import { href, useRoute } from './router'
import type { FormErrors } from './validation'

// The latest calculation lives here (not in the calculator page), so switching
// to "Saved plans" and back does not lose it.
interface Calculation {
  input: DcaInput
  result: DcaResult
}

// Messages are kept as translation keys so they follow a language switch.
interface Notice {
  key: MessageKey
  params?: Record<string, string>
  link?: { href: string; label: MessageKey }
}

export default function App() {
  const { t, formatMoney } = useI18n()
  const route = useRoute()

  const [calc, setCalc] = useState<Calculation | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<FormErrors>({})
  const [notice, setNotice] = useState<Notice | null>(null)

  // Saved plans are loaded once in App so the nav can show their count on every page.
  const [plans, setPlans] = useState<PlanSummary[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState<MessageKey | null>(null)

  const loadPlans = useCallback(async () => {
    try {
      setPlans(await api.listPlans())
      setPlansError(null)
    } catch (err) {
      setPlansError(errorKey(err))
    } finally {
      setPlansLoading(false)
    }
  }, [])

  // Load the saved plans from the backend when the page opens, so plans survive a refresh.
  useEffect(() => {
    let cancelled = false // ignore the answer if the component unmounted meanwhile
    api.listPlans()
      .then((p) => { if (!cancelled) setPlans(p) })
      .catch((err) => { if (!cancelled) setPlansError(errorKey(err)) })
      .finally(() => { if (!cancelled) setPlansLoading(false) })
    return () => { cancelled = true }
  }, [])

  function retryPlans() {
    setPlansLoading(true)
    setPlansError(null)
    loadPlans()
  }

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  async function handleCalculate(input: DcaInput) {
    setBusy(true)
    setError(null)
    setServerFieldErrors({})
    try {
      setCalc({ input, result: await api.calculate(input) })
    } catch (err) {
      // Show backend field errors next to the matching inputs.
      if (err instanceof ApiError && err.details.length) {
        setServerFieldErrors(Object.fromEntries(
          err.details.map((d) => [d.field, { key: 'errInvalidInput' as MessageKey, raw: d.message }]),
        ))
      }
      setError(errorKey(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleSave(name: string) {
    if (!calc) return
    const plan = await api.savePlan(name, calc.input) // errors bubble to the save form
    setNotice({ key: 'saved', params: { name: plan.name }, link: { href: href.plan(plan.id), label: 'viewPlan' } })
    await loadPlans()
  }

  async function handleDelete(id: number) {
    try {
      await api.deletePlan(id)
      setNotice({ key: 'planDeleted' })
    } catch (err) {
      setPlansError(errorKey(err))
      throw err
    } finally {
      await loadPlans()
    }
  }

  function describe(i: DcaInput) {
    const lump = i.initial_investment > 0 ? t('describeLump', { amount: formatMoney(i.initial_investment) }) : ''
    return t('describe', {
      lump,
      monthly: formatMoney(i.monthly_investment),
      years: i.years,
      rate: i.annual_return_rate,
    })
  }

  const onPlansPages = route.page !== 'calculator'

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">▲</span>
          <div>
            <h1>{t('appTitle')}</h1>
            <p>{t('appTagline')}</p>
          </div>
          <LanguageSwitcher />
        </div>
        <nav className="nav">
          <a href={href.calculator} aria-current={!onPlansPages ? 'page' : undefined}>{t('navCalculator')}</a>
          <a href={href.plans} aria-current={onPlansPages ? 'page' : undefined}>
            {t('navPlans')} {plans.length > 0 && <span className="nav-count">{plans.length}</span>}
          </a>
        </nav>
      </header>

      {notice && (
        <div className="toast" role="status">
          {t(notice.key, notice.params)}
          {notice.link && <a href={notice.link.href} onClick={() => setNotice(null)}>{t(notice.link.label)}</a>}
        </div>
      )}

      <main className={route.page === 'calculator' ? 'layout' : 'page'}>
        {route.page === 'calculator' && (
          <>
            <div className="col-left">
              <CalculatorForm loading={busy} serverErrors={serverFieldErrors} onCalculate={handleCalculate} />
            </div>
            <div className="col-main">
              {error && <div className="alert" role="alert">{t(error)}</div>}
              {!calc && !error && (
                <section className="card placeholder">
                  <h2>{t('placeholderTitle')}</h2>
                  <p className="muted">{t('placeholderText')}</p>
                </section>
              )}
              {calc && (
                <div className={busy ? 'is-busy' : ''}>
                  <Results result={calc.result} heading={t('projection')} subheading={describe(calc.input)} onSave={handleSave} />
                </div>
              )}
            </div>
          </>
        )}

        {route.page === 'plans' && (
          <PlansPage plans={plans} loading={plansLoading} error={plansError} onRetry={retryPlans} onDelete={handleDelete} />
        )}

        {route.page === 'plan' && (
          <PlanDetailPage key={route.id} id={route.id} describe={describe} onDelete={handleDelete} />
        )}
      </main>
    </div>
  )
}
