import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import Skills from './Skills'
import { deleteSkill, getSkills } from '../services/skills'

vi.mock('../services/skills', () => ({
  createSkill: vi.fn(),
  deleteSkill: vi.fn(),
  getSkills: vi.fn(),
  updateSkill: vi.fn(),
}))

const skill = {
  id: 'skill-1',
  name: 'JavaScript',
  category: 'Development',
  level: 'beginner',
  status: 'learning',
  progress: 30,
  notes: '',
  resourceUrl: '',
}

beforeEach(() => {
  getSkills.mockResolvedValue([skill])
  deleteSkill.mockRejectedValue(new Error('Delete failed'))
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

test('a delete failure shows an action error without hiding loaded skills', async () => {
  render(<Skills />)

  fireEvent.click(await screen.findByRole('button', { name: 'Delete JavaScript' }))

  expect((await screen.findByRole('alert')).textContent).toContain('Delete failed')
  expect(screen.getByRole('heading', { name: 'JavaScript' })).toBeTruthy()
  expect(screen.queryByText('Skills could not be loaded.')).toBeNull()
})
