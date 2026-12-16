import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type DcaInput, type DcaResult, type PlanDetail, type PlanSummary } from './api'
import { CalculatorForm } from './components/CalculatorForm'
import { Results } from './components/Results'
import { SavedPlans } from './components/SavedPlans'
import { formatDate, formatMoney } from './format'
import type { FormErrors } from './validation'

// What the main panel shows: nothing yet, a fresh calculation, or a saved plan.
type View =
  | { kind: 'empty' }
  | { kind: 'calculated'; input: DcaInput; result: DcaResult }
  | { kind: 'saved'; plan: PlanDetail }

const message = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong')

export default function App() {
  const [view, setView] = useState<View>({ kind: 'empty' })
  const [busy, setBusy] = useState(false) // calculating or opening a plan
  const [error, setError] = useState<string | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<FormErrors>({})
  const [notice, setNotice] = useState<string | null>(null)

  const [plans, setPlans] = useState<PlanSummary[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState<string | null>(null)

  const loadPlans = useCallback(async () => {
    try {
      setPlans(await api.listPlans())
      setPlansError(null)
    } catch (err) {
      setPlansError(message(err))
    } finally {
      setPlansLoading(false)
    }
  }, [])

  // Load the saved plans from the backend when the page opens, so plans survive a refresh.
  useEffect(() => {
    let cancelled = false // ignore the answer if the component unmounted meanwhile
    api.listPlans()
      .then((p) => { if (!cancelled) setPlans(p) })
      .catch((err) => { if (!cancelled) setPlansError(message(err)) })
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
    const t = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(t)
  }, [notice])

  async function handleCalculate(input: DcaInput) {
    setBusy(true)
    setError(null)
    setServerFieldErrors({})
    try {
      const result = await api.calculate(input)
      setView({ kind: 'calculated', input, result })
    } catch (err) {
      // Show backend field errors next to the matching inputs.
      if (err instanceof ApiError && err.details.length) {
        setServerFieldErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])))
      }
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleSave(name: string) {
    if (view.kind !== 'calculated') return
    const plan = await api.savePlan(name, view.input) // errors bubble to the save form
    setView({ kind: 'saved', plan })
    setNotice(`Saved “${plan.name}”`)
    await loadPlans()
  }

  async function handleSelect(id: number) {
    setBusy(true)
    setError(null)
    try {
      setView({ kind: 'saved', plan: await api.getPlan(id) })
    } catch (err) {
      setError(message(err))
      if (err instanceof ApiError && err.status === 404) loadPlans()
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id: number) {
    try {
      await api.deletePlan(id)
      if (view.kind === 'saved' && view.plan.id === id) setView({ kind: 'empty' })
      setNotice('Plan deleted')
    } catch (err) {
      setPlansError(message(err))
    }
    await loadPlans()
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">▲</span>
          <div>
            <h1>DCA Planner &amp; Saver</h1>
            <p>See how steady monthly investing compounds over time.</p>
          </div>
        </div>
      </header>

      {notice && <div className="toast" role="status">{notice}</div>}

      <main className="layout">
        <div className="col-left">
          <CalculatorForm loading={busy} serverErrors={serverFieldErrors} onCalculate={handleCalculate} />
          <SavedPlans
            plans={plans}
            loading={plansLoading}
            error={plansError}
            selectedId={view.kind === 'saved' ? view.plan.id : null}
            onRetry={retryPlans}
            onSelect={handleSelect}
            onDelete={handleDelete}
          />
        </div>

        <div className="col-main">
          {error && <div className="alert" role="alert">{error}</div>}

          {view.kind === 'empty' && !error && (
            <section className="card placeholder">
              <h2>Your results will appear here</h2>
              <p className="muted">Enter your plan on the left and press Calculate, or open a saved plan.</p>
            </section>
          )}

          {view.kind === 'calculated' && (
            <div className={busy ? 'is-busy' : ''}>
              <Results result={view.result} heading="Projection" subheading={describe(view.input)} onSave={handleSave} />
            </div>
          )}

          {view.kind === 'saved' && (
            <div className={busy ? 'is-busy' : ''}>
              <Results
                result={view.plan}
                heading={view.plan.name}
                subheading={`${describe(view.plan)} · saved ${formatDate(view.plan.created_at)}`}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function describe(i: DcaInput) {
  const lump = i.initial_investment > 0 ? `${formatMoney(i.initial_investment)} upfront + ` : ''
  return `${lump}${formatMoney(i.monthly_investment)}/month for ${i.years} years at ${i.annual_return_rate}%`
}
