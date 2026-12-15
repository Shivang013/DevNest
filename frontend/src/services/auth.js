import { apiRequest } from './api'

async function request(path, body) {
  return apiRequest(
    `/api/auth${path}`,
    {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    {
      dispatchUnauthorized: false,
      networkErrorMessage: 'Cannot connect to the authentication service. Check that the backend is running.',
    },
  )
}

export async function getCurrentUser() {
  const result = await apiRequest(
    '/api/auth/me',
    { method: 'GET' },
    {
      allowUnauthorized: true,
      dispatchUnauthorized: false,
      networkErrorMessage: 'Cannot connect to the authentication service. Check that the backend is running.',
    },
  )
  if (!result) return null
  return result.user
}

export function login(credentials) {
  return request('/login', credentials)
}

export function startSignup(details) {
  return request('/signup/start', details)
}

export function verifySignup(email, code) {
  return request('/signup/verify', { email, code })
}

export function resendSignupCode(email) {
  return request('/signup/resend', { email })
}

export function requestPasswordReset(email) {
  return request('/password/forgot', { email })
}

export function resetPassword(token, password) {
  return request('/password/reset', { token, password })
}

export function logout() {
  return request('/logout', {})
}
