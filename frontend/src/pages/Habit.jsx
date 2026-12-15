import { useEffect, useMemo, useState } from 'react'
import { Check, Flame, Trash2, X } from 'lucide-react'
import {
  addHabitCompletion,
  createHabit,
  deleteHabit,
  getHabits,
  removeHabitCompletion,
} from '../services/habits'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'

const EMPTY_FORM = { name: '', description: '', frequency: 'daily' }

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function weekStart(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return localDateKey(date)
}

function periodStart(dateKey, frequency) {
  if (frequency === 'weekly') return weekStart(dateKey)
  if (frequency === 'monthly') return `${dateKey.slice(0, 7)}-01`
  return dateKey
}

function isCompleteThisPeriod(habit, today) {
  const currentPeriod = periodStart(today, habit.frequency)
  return habit.completions.some((date) => periodStart(date, habit.frequency) === currentPeriod)
}

function currentStreak(habit, today) {
  const completions = new Set(habit.completions)
  const isComplete = (period) => [...completions].some(
    (date) => periodStart(date, habit.frequency) === period,
  )
  let cursor = periodStart(today, habit.frequency)

  if (!isComplete(cursor)) {
    const previous = new Date(`${cursor}T00:00:00`)
    if (habit.frequency === 'weekly') previous.setDate(previous.getDate() - 7)
    else if (habit.frequency === 'monthly') previous.setMonth(previous.getMonth() - 1, 1)
    else previous.setDate(previous.getDate() - 1)
    cursor = periodStart(localDateKey(previous), habit.frequency)
  }

  let streak = 0
  while (true) {
    if (!isComplete(cursor)) return streak
    streak += 1
    const previous = new Date(`${cursor}T00:00:00`)
    if (habit.frequency === 'weekly') previous.setDate(previous.getDate() - 7)
    else if (habit.frequency === 'monthly') previous.setMonth(previous.getMonth() - 1, 1)
    else previous.setDate(previous.getDate() - 1)
    cursor = periodStart(localDateKey(previous), habit.frequency)
  }
}

function Habits() {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const today = localDateKey()

  useEffect(() => {
    let active = true
    getHabits()
      .then((items) => {
        if (active) setHabits(items)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const completedCount = useMemo(
    () => habits.filter((habit) => isCompleteThisPeriod(habit, today)).length,
    [habits, today],
  )
  const longestStreak = useMemo(
    () => habits.reduce((longest, habit) => Math.max(longest, currentStreak(habit, today)), 0),
    [habits, today],
  )

  async function handleCreate(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const habit = await createHabit(form)
      setHabits((current) => [...current, habit])
      setForm(EMPTY_FORM)
      setModalOpen(false)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(habit) {
    setPendingId(habit.id)
    setError('')
    try {
      const completed = isCompleteThisPeriod(habit, today)
      if (completed) {
        const currentPeriod = periodStart(today, habit.frequency)
        const completionDate = habit.completions.find(
          (date) => periodStart(date, habit.frequency) === currentPeriod,
        )
        const updated = await removeHabitCompletion(habit.id, completionDate)
        setHabits((current) => current.map((item) => item.id === habit.id ? updated : item))
      } else {
        const updated = await addHabitCompletion(habit.id, today)
        setHabits((current) => current.map((item) => item.id === habit.id ? updated : item))
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId(null)
    }
  }

  async function handleDelete(habit) {
    if (!window.confirm(`Delete "${habit.name}" and its completion history?`)) return
    setPendingId(habit.id)
    setError('')
    try {
      await deleteHabit(habit.id)
      setHabits((current) => current.filter((item) => item.id !== habit.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId(null)
    }
  }

  return (
    <main className="dashboard habits-page">
      <header className="habits-header">
        <div>
          <p className="eyebrow">PERSONAL / CONSISTENCY</p>
          <h1 className="habits-title">Habits</h1>
          <p className="habits-subtitle">Small steps, repeated often.</p>
        </div>
      </header>

      {error && (
        <div className="habits-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="habits-checklist" aria-labelledby="habits-checklist-title">
        <div className="habits-section-heading">
          <div>
            <p className="eyebrow">YOUR ROUTINE</p>
            <h2 id="habits-checklist-title">Today's checklist</h2>
          </div>
          <span className="habits-progress">{completedCount} / {habits.length} complete</span>
        </div>

        {loading ? (
          <p className="habits-empty">Loading your habits…</p>
        ) : (
          <div className="habits-list">
            {habits.length === 0 ? (
              <p className="habits-empty">No habits yet. Add one to start building consistency.</p>
            ) : habits.map((habit) => {
              const isComplete = isCompleteThisPeriod(habit, today)
              const streak = currentStreak(habit, today)
              return (
                <article className={`habit-row${isComplete ? ' habit-row--complete' : ''}`} key={habit.id}>
                  <button
                    type="button"
                    className={`habit-check${isComplete ? ' habit-check--complete' : ''}`}
                    onClick={() => handleToggle(habit)}
                    disabled={pendingId === habit.id}
                    aria-label={`${isComplete ? 'Mark incomplete' : 'Complete'} ${habit.name}`}
                    aria-pressed={isComplete}
                  >
                    {isComplete && <Check size={16} />}
                  </button>
                  <div className="habit-details">
                    <h3>{habit.name}</h3>
                    {habit.description && <p>{habit.description}</p>}
                    <span className="habit-frequency">{habit.frequency}</span>
                  </div>
                  <div className="habit-streak" aria-label={`${streak} ${habit.frequency} streak`}>
                    <Flame size={16} />
                    <strong>{streak}</strong>
                    <span>{habit.frequency === 'monthly' ? 'month streak' : habit.frequency === 'weekly' ? 'week streak' : 'day streak'}</span>
                  </div>
                  <button
                    type="button"
                    className="habit-delete-button"
                    onClick={() => handleDelete(habit)}
                    disabled={pendingId === habit.id}
                    aria-label={`Delete ${habit.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              )
            })}
            <WorkspaceCreateTile
              compact
              title="Add a habit"
              description="Make a small promise to yourself."
              onClick={() => setModalOpen(true)}
            />
          </div>
        )}
      </section>

      <section className="habits-stats" aria-label="Habit statistics">
        <article className="habit-stat-card">
          <p>Total habits</p>
          <strong>{habits.length}</strong>
        </article>
        <article className="habit-stat-card habit-stat-card--green">
          <p>Completed this period</p>
          <strong>{completedCount} <span>/ {habits.length}</span></strong>
        </article>
        <article className="habit-stat-card habit-stat-card--amber">
          <p>Longest current streak</p>
          <strong>{longestStreak} <span>{new Set(habits.map((habit) => habit.frequency)).size > 1 ? 'periods' : habits[0]?.frequency === 'monthly' ? 'months' : habits[0]?.frequency === 'weekly' ? 'weeks' : 'days'}</span></strong>
        </article>
      </section>

      {modalOpen && (
        <div
          className="habit-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModalOpen(false)
          }}
        >
          <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
            <header className="habit-modal-header">
              <div>
                <p className="eyebrow">MAKE IT REPEATABLE</p>
                <h2 id="habit-modal-title">Add a habit</h2>
              </div>
              <button
                type="button"
                className="habit-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                disabled={saving}
              >
                <X size={19} />
              </button>
            </header>
            <form className="habit-form" onSubmit={handleCreate}>
              <label>
                Habit name <span aria-hidden="true">*</span>
                <input
                  autoFocus
                  maxLength={100}
                  required
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. Solve two DSA problems"
                />
              </label>
              <label>
                Why does it matter? <span className="habit-optional">Optional</span>
                <textarea
                  maxLength={500}
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Add a note to remind yourself"
                />
              </label>
              <label>
                Frequency
                <select
                  value={form.frequency}
                  onChange={(event) => setForm((current) => ({ ...current, frequency: event.target.value }))}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
              <div className="habit-form-actions">
                <button type="submit" className="habits-primary-button" disabled={saving}>
                  {saving ? 'Saving…' : 'Add habit'}
                </button>
                <button
                  type="button"
                  className="habits-secondary-button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default Habits
