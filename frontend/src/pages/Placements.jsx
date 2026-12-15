import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  createApplication,
  deleteApplication,
  getApplications,
  updateApplication,
} from '../services/career'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './CareerTrackers.css'

const EMPTY_APPLICATION = {
  company: '',
  role: '',
  status: 'applied',
  deadline: '',
  interviewDate: '',
  notes: '',
}

const statuses = [
  { value: 'all', label: 'All' },
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offers' },
  { value: 'rejected', label: 'Rejected' },
]

const statusLabels = {
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer',
  rejected: 'Rejected',
}

function formatDate(date) {
  if (!date) return ''
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function ApplicationForm({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="career-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="career-dialog" role="dialog" aria-modal="true" aria-labelledby="application-dialog-title">
        <header className="career-dialog-header">
          <div>
            <p className="eyebrow">PLACEMENT TRACKER</p>
            <h2 id="application-dialog-title">{editing ? 'Edit Application' : 'Add New Application'}</h2>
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
            <label className="career-field">
              Company <span aria-hidden="true">*</span>
              <input
                type="text"
                required
                maxLength={120}
                value={form.company}
                onChange={(event) => setForm((current) => ({ ...current, company: event.target.value }))}
                placeholder="Company name"
              />
            </label>
            <label className="career-field">
              Role <span aria-hidden="true">*</span>
              <input
                type="text"
                required
                maxLength={120}
                value={form.role}
                onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
                placeholder="e.g. Software Engineer Intern"
              />
            </label>
            <label className="career-field career-field--full">
              Status
              <select
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className="career-field">
              Application Deadline
              <input
                type="date"
                value={form.deadline}
                onChange={(event) => setForm((current) => ({ ...current, deadline: event.target.value }))}
              />
            </label>
            <label className="career-field">
              Interview Date
              <input
                type="date"
                value={form.interviewDate}
                onChange={(event) => setForm((current) => ({ ...current, interviewDate: event.target.value }))}
              />
            </label>
            <label className="career-field career-field--full">
              Notes
              <textarea
                rows={4}
                maxLength={2000}
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                placeholder="Referral, recruiter contact, preparation notes..."
              />
            </label>
          </div>
          <footer className="career-form-actions">
            <button type="submit" className="career-primary-button" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Application'}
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

function Placements() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_APPLICATION)

  useEffect(() => {
    let active = true
    getApplications()
      .then((items) => {
        if (active) setApplications(items)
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

  const counts = useMemo(() => ({
    total: applications.length,
    applied: applications.filter((item) => item.status === 'applied').length,
    interviewing: applications.filter((item) => item.status === 'interviewing').length,
    offers: applications.filter((item) => item.status === 'offer').length,
    rejected: applications.filter((item) => item.status === 'rejected').length,
  }), [applications])

  const visibleApplications = useMemo(() => {
    const query = search.trim().toLowerCase()
    return applications.filter((application) => {
      if (filter !== 'all' && application.status !== filter) return false
      return !query
        || application.company.toLowerCase().includes(query)
        || application.role.toLowerCase().includes(query)
    })
  }, [applications, filter, search])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_APPLICATION)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(application) {
    setEditing(application)
    setForm({
      company: application.company,
      role: application.role,
      status: application.status,
      deadline: application.deadline,
      interviewDate: application.interviewDate,
      notes: application.notes,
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
        ? await updateApplication(editing.id, form)
        : await createApplication(form)
      setApplications((current) => editing
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current])
      setModalOpen(false)
      setEditing(null)
      setForm(EMPTY_APPLICATION)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(application) {
    if (!window.confirm(`Delete the ${application.role} application at ${application.company}?`)) return
    setPendingId(application.id)
    setError('')
    try {
      await deleteApplication(application.id)
      setApplications((current) => current.filter((item) => item.id !== application.id))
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
          <p className="eyebrow">CAREER / JOB SEARCH</p>
          <h1>Placements</h1>
          <p className="career-page-subtitle">Track applications, deadlines, and interviews.</p>
        </div>
      </header>

      {error && <div className="career-error" role="alert">{error}</div>}

      <section className="career-stats" aria-label="Application statistics">
        <article className="career-stat-card">
          <span>Total applications</span><strong>{counts.total}</strong>
        </article>
        <article className="career-stat-card career-stat-card--violet">
          <span>Applied</span><strong>{counts.applied}</strong>
        </article>
        <article className="career-stat-card career-stat-card--amber">
          <span>Interviewing</span><strong>{counts.interviewing}</strong>
        </article>
        <article className="career-stat-card career-stat-card--green">
          <span>Offers</span><strong>{counts.offers}</strong>
        </article>
        <article className="career-stat-card career-stat-card--red">
          <span>Rejected</span><strong>{counts.rejected}</strong>
        </article>
      </section>

      <div className="career-list-controls">
        <nav className="career-tabs" aria-label="Filter applications">
          {statuses.map((status) => (
            <button
              key={status.value}
              type="button"
              className={filter === status.value ? 'is-active' : ''}
              aria-pressed={filter === status.value}
              onClick={() => setFilter(status.value)}
            >
              {status.label}
            </button>
          ))}
        </nav>
        <label className="career-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search company or role</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search company or role..."
          />
        </label>
      </div>

      {loading ? (
        <div className="career-empty" role="status">Loading applications...</div>
      ) : (
        <>
          {applications.length > 0 && visibleApplications.length === 0 && (
            <div className="career-empty" role="status">
              <p>No applications match this filter.</p>
            </div>
          )}
          <section className="career-card-grid" aria-label="Job applications">
            {visibleApplications.map((application) => (
              <article className="career-card" key={application.id}>
                <div className="career-card-heading">
                  <div className="career-card-title">
                    <span className={`career-status career-status--${application.status}`}>
                      {statusLabels[application.status]}
                    </span>
                    <h2>{application.company}</h2>
                    <p>{application.role}</p>
                  </div>
                  <div className="career-card-actions">
                    <button type="button" onClick={() => openEdit(application)} aria-label={`Edit ${application.company} application`}>
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(application)}
                      disabled={pendingId === application.id}
                      aria-label={`Delete ${application.company} application`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {(application.deadline || application.interviewDate) && (
                  <div className="career-date-list">
                    {application.deadline && (
                      <p><CalendarDays size={15} /><span>Deadline</span>{formatDate(application.deadline)}</p>
                    )}
                    {application.interviewDate && (
                      <p><CalendarDays size={15} /><span>Interview</span>{formatDate(application.interviewDate)}</p>
                    )}
                  </div>
                )}
                {application.notes && <p className="career-card-notes">{application.notes}</p>}
              </article>
            ))}
            <WorkspaceCreateTile
              title="Add an application"
              description="Keep the next opportunity on your radar."
              onClick={openCreate}
            />
          </section>
        </>
      )}

      {modalOpen && (
        <ApplicationForm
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

export default Placements
