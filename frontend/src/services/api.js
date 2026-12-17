export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}
const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
export async function apiRequest(
  path,
  options = {},
  {
    allowUnauthorized = false,
    dispatchUnauthorized = true,
    networkErrorMessage = 'Cannot connect to the backend. Check that the API is running.',
    preserveNetworkErrors = false,
  } = {},
) {
  let response
  try {
    const requestUrl = /^https?:\/\//i.test(path)
  ? path
  : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`

response = await fetch(requestUrl, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch (error) {
    if (preserveNetworkErrors) throw error
    if (error instanceof TypeError) {
      throw new Error(networkErrorMessage, { cause: error })
    }
    throw error
  }

  if (response.status === 401) {
    if (allowUnauthorized) return null
    if (dispatchUnauthorized) window.dispatchEvent(new Event('DevNest:unauthorized'))
  }
  if (response.status === 204) return {}

  let result
  try {
    result = await response.json()
  } catch {
    if (!response.ok) throw new ApiError(response.status, `Request failed (${response.status}).`)
    throw new ApiError(response.status, 'The server returned an invalid response.')
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      result && typeof result.error === 'string'
        ? result.error
        : `Request failed (${response.status}).`,
    )
  }
  return result
}
