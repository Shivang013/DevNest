import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ExternalLink,
  Medal,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import {
  createHackathon,
  deleteHackathon,
  getHackathons,
  updateHackathon,
} from '../services/career'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './CareerTrackers.css'

const EMPTY_HACKATHON = {
  name: '',
  startDate: '',
  endDate: '',
  registrationUrl: '',
  prizeWon: false,
  award: '',
  notes: '',
}

const tabs = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
]

function todayKey() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getStatus(hackathon, today) {
  if (today < hackathon.startDate) return 'upcoming'
  if (today > hackathon.endDate) return 'completed'
  return 'ongoing'
}

function formatDate(date) {
  if (!date) return ''
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function HackathonForm({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="career-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="career-dialog" role="dialog" aria-modal="true" aria-labelledby="hackathon-dialog-title">
        <header className="career-dialog-header">
          <div>
            <p className="eyebrow">EVENT TRACKER</p>
            <h2 id="hackathon-dialog-title">{editing ? 'Edit Hackathon' : 'Add Hackathon'}</h2>
          </div>
          <button type="button" className="career-close-button" onClick={onCancel} disabled={saving} aria-label="Close dialog">
            <X size={20} />
          </button>
        </header>
        <form className="career-form" onSubmit={onSubmit}>
          {error && (
            <div className="career-form-error" role="alert">
              {error}
            </div>
          )}
          <div className="career-form-grid">
            <label className="career-field career-field--full">
              Hackathon name <span aria-hidden="true">*</span>
              <input
                type="text"
                required
                maxLength={120}
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. HackMIT"
              />
            </label>
            
            <label className="career-field">
              Start date <span aria-hidden="true">*</span>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
              />
            </label>
            <label className="career-field">
              End date <span aria-hidden="true">*</span>
              <input
                type="date"
                required
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
              />
            </label>
            <label className="career-field career-field--full">
              Registration link
              <input
                type="url"
                maxLength={500}
                value={form.registrationUrl}
                onChange={(event) => setForm((current) => ({ ...current, registrationUrl: event.target.value }))}
                placeholder="https://..."
              />
            </label>
            <label className="career-check-field career-field--full">
              <input
                type="checkbox"
                checked={form.prizeWon}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  prizeWon: event.target.checked,
                  award: event.target.checked ? current.award : '',
                }))}
              />
              <span>I won a prize at this hackathon</span>
            </label>
            {form.prizeWon && (
              <label className="career-field career-field--full">
                Prize or award
                <input
                  type="text"
                  maxLength={120}
                  value={form.award}
                  onChange={(event) => setForm((current) => ({ ...current, award: event.target.value }))}
                  placeholder="e.g. Best use of AI"
                />
              </label>
            )}
            <label className="career-field career-field--full">
              Notes
              <textarea
                rows={3}
                maxLength={2000}
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                placeholder="Team, project idea, reminders..."
              />
            </label>
          </div>
          <footer className="career-form-actions">
            <button type="submit" className="career-primary-button" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Hackathon'}
            </button>
            <button type="button" className="career-secondary-button" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function Hackathons() {
  const [hackathons, setHackathons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [filter, setFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_HACKATHON)
  const today = todayKey()

  useEffect(() => {
    let active = true
    getHackathons()
      .then((items) => {
        if (active) setHackathons(items)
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

  const counts = useMemo(() => {
    const result = { total: hackathons.length, upcoming: 0, ongoing: 0, completed: 0, prizesWon: 0 }
    hackathons.forEach((hackathon) => {
      result[getStatus(hackathon, today)] += 1
      if (hackathon.prizeWon) result.prizesWon += 1
    })
    return result
  }, [hackathons, today])

  const visibleHackathons = useMemo(
    () => hackathons.filter((item) => filter === 'all' || getStatus(item, today) === filter),
    [filter, hackathons, today],
  )

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_HACKATHON)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(hackathon) {
    setEditing(hackathon)
    setForm({
      name: hackathon.name,
      startDate: hackathon.startDate,
      endDate: hackathon.endDate,
      registrationUrl: hackathon.registrationUrl,
      prizeWon: hackathon.prizeWon,
      award: hackathon.award,
      notes: hackathon.notes,
    })
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    if (form.endDate < form.startDate) {
      setFormError('End date cannot be before start date.')
      return
    }
    setSaving(true)
    try {
      const saved = editing
        ? await updateHackathon(editing.id, form)
        : await createHackathon(form)
      setHackathons((current) => editing
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved])
      setModalOpen(false)
      setEditing(null)
      setForm(EMPTY_HACKATHON)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(hackathon) {
    if (!window.confirm(`Delete "${hackathon.name}"?`)) return
    setPendingId(hackathon.id)
    setError('')
    try {
      await deleteHackathon(hackathon.id)
      setHackathons((current) => current.filter((item) => item.id !== hackathon.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <main className="dashboard career-page">
      <header className="career-page-header">
        <div>
          <p className="eyebrow">CAREER / EVENTS</p>
          <h1>Hackathons</h1>
          <p className="career-page-subtitle">Keep track of events, deadlines, and wins.</p>
        </div>
      </header>

      {error && <div className="career-error" role="alert">{error}</div>}

      <section className="career-stats" aria-label="Hackathon statistics">
        <article className="career-stat-card">
          <span>Total</span><strong>{counts.total}</strong>
        </article>
        <article className="career-stat-card career-stat-card--violet">
          <span>Upcoming</span><strong>{counts.upcoming}</strong>
        </article>
        <article className="career-stat-card career-stat-card--amber">
          <span>Ongoing</span><strong>{counts.ongoing}</strong>
        </article>
        <article className="career-stat-card career-stat-card--green">
          <span>Completed</span><strong>{counts.completed}</strong>
        </article>
        <article className="career-stat-card career-stat-card--amber">
          <span>Prizes won</span><strong>{counts.prizesWon}</strong>
        </article>
      </section>

      <nav className="career-tabs" aria-label="Filter hackathons">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={filter === tab.value ? 'is-active' : ''}
            aria-pressed={filter === tab.value}
            onClick={() => setFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="career-empty" role="status">Loading hackathons...</div>
      ) : (
        <>
          {hackathons.length > 0 && visibleHackathons.length === 0 && (
            <div className="career-empty" role="status">
              <p>No {filter} hackathons right now.</p>
            </div>
          )}
          <section className="career-card-grid" aria-label="Hackathons">
            {visibleHackathons.map((hackathon) => {
              const status = getStatus(hackathon, today)
              return (
                <article className="career-card" key={hackathon.id}>
                  <div className="career-card-heading">
                    <div className="career-card-title">
                      <span className={`career-status career-status--${status}`}>{status}</span>
                      <h2>{hackathon.name}</h2>
                    </div>
                    <div className="career-card-actions">
                      <button type="button" onClick={() => openEdit(hackathon)} aria-label={`Edit ${hackathon.name}`}>
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(hackathon)}
                        disabled={pendingId === hackathon.id}
                        aria-label={`Delete ${hackathon.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <p className="career-card-date">
                    <CalendarDays size={15} />
                    {formatDate(hackathon.startDate)} - {formatDate(hackathon.endDate)}
                  </p>
                  {hackathon.prizeWon && (
                    <p className="career-card-award">
                      <Medal size={15} /> {hackathon.award || 'Prize won'}
                    </p>
                  )}
                  {hackathon.notes && <p className="career-card-notes">{hackathon.notes}</p>}
                  {hackathon.registrationUrl && (
                    <a className="career-card-link" href={hackathon.registrationUrl} target="_blank" rel="noreferrer">
                      Event link <ExternalLink size={14} />
                    </a>
                  )}
                </article>
              )
            })}
            <WorkspaceCreateTile
              title="Add a hackathon"
              description="Keep an event and its deadlines in view."
              onClick={openCreate}
            />
          </section>
        </>
      )}

      {modalOpen && (
        <HackathonForm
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

export default Hackathons
