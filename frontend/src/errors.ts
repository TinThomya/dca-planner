import { ApiError } from './api'
import type { MessageKey } from './i18n'

// Pick a translated message for an error thrown by the API client.
export function errorKey(err: unknown): MessageKey {
  if (err instanceof ApiError) {
    if (err.status === 0) return 'errServerDown'
    if (err.status === 404) return 'errNotFound'
    if (err.status === 400) return 'errInvalidInput'
  }
  return 'errGeneric'
}
