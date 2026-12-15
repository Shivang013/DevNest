import { useEffect, useMemo, useState } from 'react'
import {
  Code2,
  ExternalLink,
  Pencil,
  Rocket,
  Trash2,
  X,
} from 'lucide-react'
import {
  createProject,
  deleteProject,
  getProjects,
  updateProject,
} from '../services/projects'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './ProjectSubjects.css'

const EMPTY_PROJECT = {
  name: '',
  stage: 'planned',
  notes: '',
  githubUrl: '',
  deploymentUrl: '',
}

const stages = [
  { value: 'all', label: 'All' },
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
]

const stageLabels = {
  planned: 'Planned',
  'in-progress': 'In progress',
  completed: 'Completed',
}

function ProjectForm({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="project-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="project-dialog-title">
        <header className="project-dialog-header">
          <div>
            <p className="eyebrow">PROJECT WORKSPACE</p>
            <h2 id="project-dialog-title">{editing ? 'Edit Project' : 'Add Project'}</h2>
          </div>
          <button type="button" className="project-close" onClick={onCancel} disabled={saving} aria-label="Close dialog">
            <X size={20} />
          </button>
        </header>
        <form className="project-form" onSubmit={onSubmit}>
          {error && (
            <div className="project-form-error" role="alert">
              {error}
            </div>
          )}
          <label className="project-field">
            Project name <span aria-hidden="true">*</span>
            <input
              autoFocus
              type="text"
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. DevNest"
            />
          </label>
          <label className="project-field">
            Stage
            <select
              value={form.stage}
              onChange={(event) => setForm((current) => ({ ...current, stage: event.target.value }))}
            >
              <option value="planned">Planned</option>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <div className="project-field-grid">
            <label className="project-field">
              GitHub link
              <input
                type="url"
                maxLength={500}
                value={form.githubUrl}
                onChange={(event) => setForm((current) => ({ ...current, githubUrl: event.target.value }))}
                placeholder="https://github.com/..."
              />
            </label>
            <label className="project-field">
              Deployment link
              <input
                type="url"
                maxLength={500}
                value={form.deploymentUrl}
                onChange={(event) => setForm((current) => ({ ...current, deploymentUrl: event.target.value }))}
                placeholder="https://..."
              />
            </label>
          </div>
          <label className="project-field">
            Notes
            <textarea
              rows={4}
              maxLength={3000}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Project goals, progress, next steps..."
            />
          </label>
          <footer className="project-form-actions">
            <button type="submit" className="project-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Project'}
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

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [filter, setFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_PROJECT)

  useEffect(() => {
    let active = true
    getProjects()
      .then((items) => {
        if (active) setProjects(items)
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
    total: projects.length,
    planned: projects.filter((project) => project.stage === 'planned').length,
    'in-progress': projects.filter((project) => project.stage === 'in-progress').length,
    completed: projects.filter((project) => project.stage === 'completed').length,
  }), [projects])

  const visibleProjects = useMemo(
    () => projects.filter((project) => filter === 'all' || project.stage === filter),
    [filter, projects],
  )

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_PROJECT)
    setFormError('')
    setModalOpen(true)
  }

  function openEdit(project) {
    setEditing(project)
    setForm({
      name: project.name,
      stage: project.stage,
      notes: project.notes,
      githubUrl: project.githubUrl,
      deploymentUrl: project.deploymentUrl,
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
        ? await updateProject(editing.id, form)
        : await createProject(form)
      setProjects((current) => editing
        ? current.map((project) => project.id === saved.id ? saved : project)
        : [saved, ...current])
      setModalOpen(false)
      setEditing(null)
      setForm(EMPTY_PROJECT)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(project) {
    if (!window.confirm(`Delete "${project.name}"?`)) return
    setPendingId(project.id)
    setError('')
    try {
      await deleteProject(project.id)
      setProjects((current) => current.filter((item) => item.id !== project.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <main className="dashboard project-page">
      <header className="project-page-header">
        <div>
          <p className="eyebrow">WORKSPACE / BUILDS</p>
          <h1>Projects</h1>
          <p>Keep your ideas, progress, and shipped work in one place.</p>
        </div>
      </header>

      {error && <div className="project-error" role="alert">{error}</div>}

      <section className="project-stats" aria-label="Project statistics">
        <article><span>Total projects</span><strong>{counts.total}</strong></article>
        <article className="project-stat--planned"><span>Planned</span><strong>{counts.planned}</strong></article>
        <article className="project-stat--progress"><span>In progress</span><strong>{counts['in-progress']}</strong></article>
        <article className="project-stat--completed"><span>Completed</span><strong>{counts.completed}</strong></article>
      </section>

      <nav className="project-filters" aria-label="Filter projects">
        {stages.map((stage) => (
          <button
            type="button"
            key={stage.value}
            className={filter === stage.value ? 'is-active' : ''}
            aria-pressed={filter === stage.value}
            onClick={() => setFilter(stage.value)}
          >
            {stage.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="project-empty" role="status">Loading projects...</div>
      ) : (
        <>
          {visibleProjects.length === 0 && projects.length > 0 && (
            <div className="project-empty" role="status">
              <p>No {filter} projects.</p>
            </div>
          )}
          <section className="project-grid" aria-label="Projects">
            {visibleProjects.map((project) => (
              <article className="project-card" key={project.id}>
                <div className="project-card-header">
                  <div>
                    <span className={`project-stage project-stage--${project.stage}`}>
                      {stageLabels[project.stage]}
                    </span>
                    <h2>{project.name}</h2>
                  </div>
                  <div className="project-actions">
                    <button type="button" onClick={() => openEdit(project)} aria-label={`Edit ${project.name}`}>
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(project)}
                      disabled={pendingId === project.id}
                      aria-label={`Delete ${project.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {project.notes && <p className="project-notes">{project.notes}</p>}
                <div className="project-links">
                  {project.githubUrl && (
                    <a href={project.githubUrl} target="_blank" rel="noreferrer">
                      <Code2 size={15} /> GitHub <ExternalLink size={13} />
                    </a>
                  )}
                  {project.deploymentUrl && (
                    <a href={project.deploymentUrl} target="_blank" rel="noreferrer">
                      <Rocket size={15} /> Live demo <ExternalLink size={13} />
                    </a>
                  )}
                  {!project.githubUrl && !project.deploymentUrl && (
                    <span className="project-no-links">No links added</span>
                  )}
                </div>
              </article>
            ))}
            <WorkspaceCreateTile
              title="Add a project"
              description="Make room for your next build."
              onClick={openCreate}
            />
          </section>
        </>
      )}

      {modalOpen && (
        <ProjectForm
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

export default Projects
