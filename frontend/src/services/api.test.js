import { afterEach, expect, test, vi } from 'vitest'
import { apiRequest } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

test('turns non-JSON server errors into a useful HTTP error', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    status: 502,
    ok: false,
    json: () => Promise.reject(new SyntaxError('Unexpected token <')),
  }))

  await expect(apiRequest('/api/tasks')).rejects.toMatchObject({
    name: 'ApiError',
    status: 502,
    message: 'Request failed (502).',
  })
})

test('reports malformed successful responses without exposing JSON parser details', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    status: 200,
    ok: true,
    json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
  }))

  await expect(apiRequest('/api/tasks')).rejects.toMatchObject({
    name: 'ApiError',
    status: 200,
    message: 'The server returned an invalid response.',
  })
})

test('dispatches the unauthorized event for protected API requests', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    status: 401,
    ok: false,
    json: async () => ({ error: 'Please log in.' }),
  })
  vi.stubGlobal('fetch', fetchMock)
  const dispatchEvent = vi.spyOn(window, 'dispatchEvent')

  await expect(apiRequest('/api/tasks')).rejects.toThrow('Please log in.')

  expect(dispatchEvent).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'DevNest:unauthorized' }),
  )
})

test('preserves network TypeErrors when a caller needs local fallback', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))

  await expect(apiRequest(
    '/api/dsa-progress',
    {},
    { preserveNetworkErrors: true },
  )).rejects.toBeInstanceOf(TypeError)
})
