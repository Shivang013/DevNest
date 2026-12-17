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
  const result = await apiRequest('/api/auth/me', { method: 'GET' }, {
    allowUnauthorized: true,
    dispatchUnauthorized: false,
    networkErrorMessage: 'Cannot connect to the authentication service. Check that the backend is running.',
  })
  return result ? result.user : null
}

export function login(credentials) { return request('/login', credentials) }
export function signup(details) { return request('/signup', details) }
export function loginWithGoogle(credential) { return request('/google', { credential }) }
export function logout() { return request('/logout', {}) }
