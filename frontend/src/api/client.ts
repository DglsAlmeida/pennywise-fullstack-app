const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5080').replace(/\/$/, '')

export type ProblemDetails = {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

const readProblem = async (response: Response): Promise<ProblemDetails | null> => {
  try {
    return (await response.json()) as ProblemDetails
  } catch {
    return null
  }
}

export const apiGet = async <T>(path: string): Promise<T> => {
  return apiRequest<T>(path)
}

export const apiRequest = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    const problem = await readProblem(response)
    const message = problem?.detail ?? problem?.title ?? `Request failed with status ${response.status}`
    throw new ApiError(response.status, message, problem?.errors)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
