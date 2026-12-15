
import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, Pencil, Trash2, X } from 'lucide-react'
import { createTask, deleteTask, getTasks, updateTask } from '../services/tasks'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './WorkspacePages.css'

const EMPTY_TASK = {
  title: '',
  dueDate: '',
  priority: 'medium',
  notes: '',
  completed: false,
}

const filters = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'completed', label: 'Completed' },
]

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getWeekRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  return [localDateKey(start), localDateKey(end)]
}

function formatDate(date) {
  if (!date) return 'No due date'

  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function TaskDialog({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="workspace-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section
        className="workspace-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-dialog-title"
      >
        <header className="workspace-dialog-header">
          <div>
            <p className="eyebrow">PERSONAL PLANNER</p>
            <h2 id="task-dialog-title">
              {editing ? 'Edit Task' : 'Add Task'}
            </h2>
          </div>

          <button
            type="button"
            className="workspace-close"
            onClick={onCancel}
            disabled={saving}
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </header>

        <form className="workspace-form" onSubmit={onSubmit}>
          {error && (
            <div className="workspace-form-error" role="alert">
              {error}
            </div>
          )}

          <label className="workspace-field">
            Task title <span aria-hidden="true">*</span>
            <input
              autoFocus
              type="text"
              required
              maxLength={200}
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              placeholder="What do you need to get done?"
            />
          </label>

          <div className="workspace-field-grid">
            <label className="workspace-field">
              Due date
              <input
                type="date"
                value={form.dueDate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dueDate: event.target.value,
                  }))
                }
              />
            </label>

            <label className="workspace-field">
              Priority
              <select
                value={form.priority}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    priority: event.target.value,
                  }))
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          <label className="workspace-field">
            Notes
            <textarea
              rows={3}
              maxLength={1000}
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              placeholder="Optional details or reminders..."
            />
          </label>

          <footer className="workspace-form-actions">
            <button
              type="submit"
              className="workspace-primary"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editing
                  ? 'Save changes'
                  : 'Add Task'}
            </button>

            <button
              type="button"
              className="workspace-secondary"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [filter, setFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_TASK)

  useEffect(() => {
    let active = true

    getTasks()
      .then((items) => {
        if (active) setTasks(items)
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

  const [weekStart, weekEnd] = getWeekRange()

  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (filter === 'completed') return task.completed
        if (filter === 'today') return task.dueDate === localDateKey()
        if (filter === 'week') {
          return task.dueDate >= weekStart && task.dueDate <= weekEnd
        }
        return true
      }),
    [filter, tasks, weekEnd, weekStart],
  )

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_TASK)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(task) {
    setEditing(task)

    setForm({
      title: task.title,
      dueDate: task.dueDate,
      priority: task.priority,
      notes: task.notes,
      completed: task.completed,
    })

    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSaving(true)

    try {
      const saved = editing
        ? await updateTask(editing.id, form)
        : await createTask(form)

      setTasks((current) =>
        editing
          ? current.map((task) =>
              task.id === saved.id ? saved : task,
            )
          : [saved, ...current],
      )

      setModalOpen(false)
      setEditing(null)
      setForm(EMPTY_TASK)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(task) {
    setPendingId(task.id)
    setError('')

    try {
      const updated = await updateTask(task.id, {
        ...task,
        completed: !task.completed,
      })

      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? updated : item,
        ),
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  async function handleDelete(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return

    setPendingId(task.id)
    setError('')

    try {
      await deleteTask(task.id)

      setTasks((current) =>
        current.filter((item) => item.id !== task.id),
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <main className="dashboard workspace-page">
      <header className="workspace-page-header">
        <div>
          <p className="eyebrow">PERSONAL / PLANNER</p>
          <h1>Tasks</h1>
          <p>Keep the next steps clear and manageable.</p>
        </div>
      </header>

      {error && (
        <div className="workspace-error" role="alert">
          {error}
        </div>
      )}

      <nav className="workspace-filters" aria-label="Filter tasks">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            className={filter === item.value ? 'is-active' : ''}
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="workspace-empty" role="status">
          Loading tasks...
        </div>
      ) : (
        <>
          {visibleTasks.length > 0 && (
            <section className="workspace-task-list" aria-label="Tasks">
              {visibleTasks.map((task) => (
                <article
                  className={`workspace-task${task.completed ? ' is-complete' : ''}`}
                  key={task.id}
                >
                  <button
                    type="button"
                    className={`workspace-task-check${task.completed ? ' is-checked' : ''}`}
                    onClick={() => handleToggle(task)}
                    disabled={pendingId === task.id}
                    aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                    aria-pressed={task.completed}
                  >
                    {task.completed && <Check size={16} />}
                  </button>

                  <div className="workspace-task-content">
                    <h2>{task.title}</h2>

                    {task.notes && (
                      <p className="workspace-task-notes">
                        {task.notes}
                      </p>
                    )}

                    <div className="workspace-task-meta">
                      <span className="workspace-task-date">
                        <CalendarDays size={14} />
                        {formatDate(task.dueDate)}
                      </span>

                      <span className={`workspace-priority workspace-priority--${task.priority}`}>
                        {task.priority}
                      </span>
                    </div>
                  </div>

                  <div className="workspace-task-actions">
                    <button
                      type="button"
                      onClick={() => openEdit(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      disabled={pendingId === task.id}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}

          {visibleTasks.length === 0 && tasks.length > 0 && (
            <div className="workspace-empty">
              <p>
                No tasks in{' '}
                {filter === 'all'
                  ? 'this list'
                  : `the ${filter} filter`}
                .
              </p>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              width: '100%',
              marginTop: '14px',
            }}
          >
            <WorkspaceCreateTile
              title="Add a task"
              description="Make room for your next task."
              onClick={openCreate}
            />
          </div>
        </>
      )}

      {modalOpen && (
        <TaskDialog
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          onCancel={() => {
            if (!saving) {
              setModalOpen(false)
              setEditing(null)
            }
          }}
          saving={saving}
          editing={Boolean(editing)}
          error={formError}
        />
      )}
    </main>
  )
}

export default Tasks
