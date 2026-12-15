import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import DSATracker from './DSATracker'
import { loadDsaProgress, saveDsaProgress } from '../services/dsaProgress'

vi.mock('../services/dsaProgress', () => ({
  loadDsaProgress: vi.fn(),
  saveDsaProgress: vi.fn(),
}))

vi.mock('../utils/dsaProgress', () => ({
  dsaProblems: [{ id: 'problem-1', title: 'Example problem', topic: 'Arrays', order: 1 }],
  getDifficultyProgress: () => [],
  getPlatformLinks: () => [],
  getOverallProgress: () => ({
    total: 1,
    solved: 0,
    attempted: 0,
    remaining: 1,
    percentage: 0,
  }),
  getProblemProgress: (progress, problemId) => progress[problemId] || {
    status: 'not-started',
    bookmarked: false,
    notes: '',
  },
  getTopicGroups: () => [],
  updateProblemProgress: (progress, problemId, changes) => ({
    ...progress,
    [problemId]: {
      status: progress[problemId]?.status || 'not-started',
      bookmarked: progress[problemId]?.bookmarked || false,
      notes: progress[problemId]?.notes || '',
      ...changes,
    },
  }),
}))

const delayForDebounce = () => new Promise((resolve) => setTimeout(resolve, 400))

beforeEach(() => {
  saveDsaProgress.mockResolvedValue({ storage: 'backend', warning: '' })
})

test('does not save empty progress when loading fails', async () => {
  loadDsaProgress.mockRejectedValue(new Error('load failed'))
  render(<DSATracker userId="user-1" />)

  expect(await screen.findByText(/Could not load saved progress/)).toBeTruthy()
  await delayForDebounce()

  expect(saveDsaProgress).not.toHaveBeenCalled()
})

test('does not redundantly save progress immediately after a successful load', async () => {
  loadDsaProgress.mockResolvedValue({
    progress: { problem: { status: 'solved', bookmarked: false, notes: '' } },
    storage: 'backend',
    warning: '',
  })
  render(<DSATracker userId="user-1" />)

  expect(await screen.findByText('Synced to backend')).toBeTruthy()
  await delayForDebounce()

  expect(saveDsaProgress).not.toHaveBeenCalled()
})

test('saves user changes after progress has loaded', async () => {
  loadDsaProgress.mockResolvedValue({ progress: {}, storage: 'backend', warning: '' })
  render(<DSATracker userId="user-1" />)
  const status = (await screen.findAllByLabelText(/Status for/))[0]

  fireEvent.change(status, { target: { value: 'attempted' } })

  await waitFor(() => expect(saveDsaProgress).toHaveBeenCalled())
  expect(saveDsaProgress.mock.calls[0][1]).toBe('user-1')
  expect(Object.values(saveDsaProgress.mock.calls[0][0])[0].status).toBe('attempted')
})
