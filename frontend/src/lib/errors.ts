import { ApiError } from '../api/client'

export const errorMessage = (error: unknown): string =>
  error instanceof Error && error.message
    ? error.message
    : 'Something went wrong. Please try again.'

export const isNotFoundError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404

export const fieldErrors = (error: unknown): Record<string, string> | null => {
  if (!(error instanceof ApiError) || !error.errors) return null
  return Object.fromEntries(
    Object.entries(error.errors).map(([field, messages]) => [field, messages[0] ?? '']),
  )
}
