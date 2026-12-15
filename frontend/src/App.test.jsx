import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { getCurrentUser } from './services/auth'

vi.mock('./services/auth', () => ({
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('./pages/AuthPage', () => ({
  default: ({ onAuthenticated }) => (
    <button type="button" onClick={() => onAuthenticated({ id: 'user-1', name: 'Test User' })}>
      Finish sign in
    </button>
  ),
}))

vi.mock('./pages/Dashboard', () => ({
  default: () => <main>Dashboard content</main>,
}))

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.dataset.theme = 'light'
  getCurrentUser.mockResolvedValue(null)
  window.history.replaceState({}, '', '/?keep=1&resetToken=reset-token#home')
})

test('successful authentication clears the reset token and opens the workspace', async () => {
  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Finish sign in' }))

  expect(await screen.findByText('Dashboard content')).toBeTruthy()
  const url = new URL(window.location.href)
  expect(url.searchParams.has('resetToken')).toBe(false)
  expect(url.searchParams.get('keep')).toBe('1')
  expect(url.hash).toBe('#home')
  expect(screen.getByRole('heading', { name: 'DevNest' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy()
})

test('dark mode is the default and the theme toggle persists light mode', async () => {
  getCurrentUser.mockResolvedValue({ id: 'user-1', name: 'Test User' })
  window.history.replaceState({}, '', '/')
  render(<App />)

  fireEvent.click(await screen.findByRole('button', { name: 'Switch to light mode' }))

  expect(await screen.findByRole('button', { name: 'Switch to dark mode' })).toBeTruthy()
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(window.localStorage.getItem('devnest-theme')).toBe('light')
})
