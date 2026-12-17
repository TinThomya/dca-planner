// Tiny hash-based router: #/ = calculator, #/plans = saved plans, #/plans/12 = one plan.
// Hash routes need no server configuration, so the same build works with the
// Vite dev server and when FastAPI serves frontend/dist (Render deployment),
// and refreshing on any page keeps you on that page.
import { useEffect, useState } from 'react'

export type Route =
  | { page: 'calculator' }
  | { page: 'plans' }
  | { page: 'plan'; id: number }

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '')
  if (path === '/plans') return { page: 'plans' }
  const m = path.match(/^\/plans\/(\d+)$/)
  if (m) return { page: 'plan', id: Number(m[1]) }
  return { page: 'calculator' }
}

export const href = {
  calculator: '#/',
  plans: '#/plans',
  plan: (id: number) => `#/plans/${id}`,
}

export function navigate(to: string) {
  window.location.hash = to
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
