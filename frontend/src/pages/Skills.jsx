import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import { createSkill, deleteSkill, getSkills, updateSkill } from '../services/skills'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './ProjectSubjects.css'
import './Skills.css'

const EMPTY_SKILL = {
  name: '',
  category: '',
  level: 'beginner',
  status: 'learning',
  progress: 0,
  notes: '',
  resourceUrl: '',
}

const statusOptions = [
  { value: 'all', label: 'All skills' },
  { value: 'planned', label: 'Planned' },
  { value: 'learning', label: 'Learning' },
  { value: 'practicing', label: 'Practicing' },
  { value: 'mastered', label: 'Mastered' },
]

const statusLabels = {
  planned: 'Planned',
  learning: 'Learning',
  practicing: 'Practicing',
  mastered: 'Mastered',
}

function SkillDialog({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="project-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="skill-dialog-title">
        <header className="project-dialog-header">
          <div>
            <p className="eyebrow">PERSONAL DEVELOPMENT</p>
            <h2 id="skill-dialog-title">{editing ? 'Edit Skill' : 'Add Skill'}</h2>
          </div>
          <button type="button" className="project-close" onClick={onCancel} disabled={saving} aria-label="Close dialog">
            <X size={20} />
          </button>
        </header>
        <form className="project-form" onSubmit={onSubmit}>
          {error && <div className="project-form-error" role="alert">{error}</div>}
          <label className="project-field">
            Skill name <span aria-hidden="true">*</span>
            <input
              autoFocus
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. JavaScript, public speaking"
            />
          </label>
          <label className="project-field">
            Category
            <input
              maxLength={80}
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              placeholder="e.g. Development, Communication"
            />
          </label>
          <div className="project-field-grid">
            <label className="project-field">
              Proficiency
              <select
                value={form.level}
                onChange={(event) => setForm((current) => ({ ...current, level: event.target.value }))}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="project-field">
              Status
              <select
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
              >
                <option value="planned">Planned</option>
                <option value="learning">Learning</option>
                <option value="practicing">Practicing</option>
                <option value="mastered">Mastered</option>
              </select>
            </label>
          </div>
          <label className="project-field skill-progress-field">
            Progress <strong>{form.progress}%</strong>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={form.progress}
              onChange={(event) => setForm((current) => ({ ...current, progress: Number(event.target.value) }))}
            />
          </label>
          <label className="project-field">
            Learning resource link
            <input
              type="url"
              maxLength={500}
              value={form.resourceUrl}
              onChange={(event) => setForm((current) => ({ ...current, resourceUrl: event.target.value }))}
              placeholder="https://..."
            />
          </label>
          <label className="project-field">
            Notes
            <textarea
              rows={3}
              maxLength={2000}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Add practice notes or your next milestone..."
            />
          </label>
          <footer className="project-form-actions">
            <button type="submit" className="project-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Skill'}
            </button>
            <button type="button" className="project-secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          </footer>
        </form>
      </section>
    </div>
  )
}

function Skills() {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_SKILL)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    getSkills()
      .then((items) => {
        if (active) {
          setSkills(items)
          setLoadError('')
        }
      })
      .catch((requestError) => {
        if (active) setLoadError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  const counts = useMemo(() => ({
    total: skills.length,
    active: skills.filter((skill) => ['learning', 'practicing'].includes(skill.status)).length,
    mastered: skills.filter((skill) => skill.status === 'mastered').length,
    average: skills.length
      ? Math.round(skills.reduce((total, skill) => total + skill.progress, 0) / skills.length)
      : 0,
  }), [skills])

  const visibleSkills = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return skills.filter((skill) => {
      const matchesStatus = filter === 'all' || skill.status === filter
      const matchesQuery = !normalizedQuery
        || `${skill.name} ${skill.category} ${skill.notes}`.toLowerCase().includes(normalizedQuery)
      return matchesStatus && matchesQuery
    })
  }, [filter, query, skills])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_SKILL)
    setDialogError('')
    setDialogOpen(true)
  }

  function openEdit(skill) {
    setEditing(skill)
    setForm({
      name: skill.name,
      category: skill.category,
      level: skill.level,
      status: skill.status,
      progress: skill.progress,
      notes: skill.notes,
      resourceUrl: skill.resourceUrl,
    })
    setDialogError('')
    setDialogOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setDialogError('')
    try {
      const saved = editing
        ? await updateSkill(editing.id, form)
        : await createSkill(form)
      setSkills((current) => editing
        ? current.map((skill) => skill.id === saved.id ? saved : skill)
        : [saved, ...current])
      setDialogOpen(false)
      setEditing(null)
      setForm(EMPTY_SKILL)
    } catch (requestError) {
      setDialogError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(skill) {
    if (!window.confirm(`Delete "${skill.name}" from your skills?`)) return
    setPendingId(skill.id)
    setActionError('')
    try {
      await deleteSkill(skill.id)
      setSkills((current) => current.filter((item) => item.id !== skill.id))
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <main className="dashboard project-page skill-page">
      <header className="project-page-header">
        <div>
          <p className="eyebrow">PERSONAL / GROWTH</p>
          <h1>Skills</h1>
          <p>Track what you’re learning and make your next step visible.</p>
        </div>
      </header>

      {loadError && (
        <div className="project-error skill-error" role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setRefreshKey((key) => key + 1)
            }}
          >
            Retry
          </button>
        </div>
      )}
      {actionError && (
        <div className="project-error skill-error" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      <section className="project-stats" aria-label="Skill statistics">
        <article><span>Total skills</span><strong>{counts.total}</strong></article>
        <article className="skill-stat--active"><span>In progress</span><strong>{counts.active}</strong></article>
        <article className="skill-stat--mastered"><span>Mastered</span><strong>{counts.mastered}</strong></article>
        <article className="skill-stat--average"><span>Average progress</span><strong>{counts.average}%</strong></article>
      </section>

      <div className="skill-tools">
        <nav className="project-filters" aria-label="Filter skills by status">
          {statusOptions.map((option) => (
            <button
              type="button"
              key={option.value}
              className={filter === option.value ? 'is-active' : ''}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </nav>
        <label className="skill-search">
          <span className="sr-only">Search skills</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search skills..."
          />
        </label>
      </div>

      {loading ? (
        <div className="project-empty" role="status">Loading skills...</div>
      ) : loadError ? (
        <div className="project-empty">Skills could not be loaded.</div>
      ) : (
        <>
          {visibleSkills.length === 0 && (
            <div className="project-empty skill-empty" role="status">
              <Sparkles size={34} aria-hidden="true" />
              <p>{skills.length === 0 ? 'No skills tracked yet. Start with one skill you want to grow.' : 'No skills match this search or filter.'}</p>
            </div>
          )}
          <section className="project-grid skill-grid" aria-label="Your skills">
            {visibleSkills.map((skill) => (
              <article className="project-card skill-card" key={skill.id}>
                <header className="project-card-header">
                  <div>
                    <span className={`skill-status skill-status--${skill.status}`}>{statusLabels[skill.status]}</span>
                    <h2>{skill.name}</h2>
                  </div>
                  <div className="project-actions">
                    <button type="button" onClick={() => openEdit(skill)} aria-label={`Edit ${skill.name}`}>
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(skill)}
                      disabled={pendingId === skill.id}
                      aria-label={`Delete ${skill.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </header>
                <div className="skill-meta">
                  {skill.category && <span>{skill.category}</span>}
                  <span>{skill.level}</span>
                </div>
                <div className="skill-progress-heading">
                  <span>Progress</span>
                  <strong>{skill.progress}%</strong>
                </div>
                <div className="skill-progress-track" role="progressbar" aria-label={`${skill.name} progress`} aria-valuenow={skill.progress} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${skill.progress}%` }} />
                </div>
                {skill.notes && <p className="skill-notes">{skill.notes}</p>}
                {skill.resourceUrl && (
                  <a className="skill-resource-link" href={skill.resourceUrl} target="_blank" rel="noreferrer">
                    Open learning resource <ExternalLink size={14} />
                  </a>
                )}
              </article>
            ))}
            <WorkspaceCreateTile
              title="Add a skill"
              description="Track a new area of growth."
              onClick={openCreate}
            />
          </section>
        </>
      )}

      {dialogOpen && (
        <SkillDialog
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          onCancel={() => {
            if (!saving) {
              setDialogOpen(false)
              setEditing(null)
            }
          }}
          saving={saving}
          editing={Boolean(editing)}
          error={dialogError}
        />
      )}
    </main>
  )
}

export default Skills
