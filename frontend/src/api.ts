// Thin wrapper around fetch for the FastAPI backend.
// Every non-2xx response is turned into an ApiError carrying the server's message.

export interface DcaInput {
  initial_investment: number
  monthly_investment: number
  years: number
  annual_return_rate: number
}

export interface YearRow {
  year: number
  total_principal: number
  total_value: number
  total_profit: number
}

export interface DcaResult {
  total_principal: number
  compound_profit: number
  total_value: number
  yearly_breakdown: YearRow[]
}

export interface PlanSummary extends DcaInput {
  id: number
  name: string
  created_at: string
  total_principal: number
  compound_profit: number
  total_value: number
}

export interface PlanDetail extends PlanSummary {
  yearly_breakdown: YearRow[]
}

export interface FieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  status: number
  details: FieldError[]

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message)
    this.status = status
    this.details = details
  }
}

// Empty by default: the Vite dev proxy forwards /api to the backend.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE_URL + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running?')
  }

  if (res.status === 204) return undefined as T

  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const err = body?.error
    throw new ApiError(res.status, err?.message ?? `Request failed (${res.status})`, err?.details ?? [])
  }
  return body as T
}

export const api = {
  calculate: (input: DcaInput) =>
    request<DcaResult>('/api/calculate', { method: 'POST', body: JSON.stringify(input) }),

  listPlans: () => request<PlanSummary[]>('/api/plans'),

  getPlan: (id: number) => request<PlanDetail>(`/api/plans/${id}`),

  savePlan: (name: string, input: DcaInput) =>
    request<PlanDetail>('/api/plans', { method: 'POST', body: JSON.stringify({ name, ...input }) }),

  deletePlan: (id: number) => request<void>(`/api/plans/${id}`, { method: 'DELETE' }),
}
