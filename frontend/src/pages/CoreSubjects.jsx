import { useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  createSubject,
  createSubjectResource,
  deleteSubject,
  deleteSubjectResource,
  getSubjects,
  updateSubject,
  updateSubjectResource,
} from '../services/subjects'
import WorkspaceCreateTile from '../components/WorkspaceCreateTile'
import './ProjectSubjects.css'

const EMPTY_SUBJECT = { name: '', description: '' }
const EMPTY_RESOURCE = { title: '', type: 'article', url: '', notes: '' }

const resourceTypes = [
  { value: 'article', label: 'Article' },
  { value: 'video', label: 'Video' },
  { value: 'course', label: 'Course' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'notes', label: 'Notes' },
  { value: 'other', label: 'Other' },
]

function SubjectDialog({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="project-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="subject-dialog-title">
        <header className="project-dialog-header">
          <div>
            <p className="eyebrow">CORE SUBJECTS</p>
            <h2 id="subject-dialog-title">{editing ? 'Edit Subject' : 'Add Subject'}</h2>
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
            Subject name <span aria-hidden="true">*</span>
            <input
              autoFocus
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Database Management Systems"
            />
          </label>
          <label className="project-field">
            Description
            <textarea
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="What are you studying in this subject?"
            />
          </label>
          <footer className="project-form-actions">
            <button type="submit" className="project-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Subject'}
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

function ResourceDialog({ form, setForm, onSubmit, onCancel, saving, editing, error }) {
  return (
    <div
      className="project-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title">
        <header className="project-dialog-header">
          <div>
            <p className="eyebrow">STUDY LIBRARY</p>
            <h2 id="resource-dialog-title">{editing ? 'Edit Resource' : 'Add Resource'}</h2>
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
            Resource title <span aria-hidden="true">*</span>
            <input
              autoFocus
              type="text"
              required
              maxLength={140}
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="e.g. Process Scheduling Notes"
            />
          </label>
          <label className="project-field">
            Resource type
            <select
              value={form.type}
              onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
            >
              {resourceTypes.map((type) => <option value={type.value} key={type.value}>{type.label}</option>)}
            </select>
          </label>
          <label className="project-field">
            Link
            <input
              type="url"
              maxLength={500}
              value={form.url}
              onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
              placeholder="https://..."
            />
          </label>
          <label className="project-field">
            Notes or content
            <textarea
              rows={4}
              maxLength={2000}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Add a note or paste study content..."
            />
            <small>Add a link or notes so this resource has something to open.</small>
          </label>
          <footer className="project-form-actions">
            <button type="submit" className="project-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add Resource'}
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

function CoreSubjects() {
  const [subjects, setSubjects] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [dialog, setDialog] = useState('')
  const [editingSubject, setEditingSubject] = useState(null)
  const [editingResource, setEditingResource] = useState(null)
  const [subjectForm, setSubjectForm] = useState(EMPTY_SUBJECT)
  const [resourceForm, setResourceForm] = useState(EMPTY_RESOURCE)

  useEffect(() => {
    let active = true
    getSubjects()
      .then((items) => {
        if (active) {
          setSubjects(items)
          setSelectedId(items[0]?.id || '')
        }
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

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === selectedId) || subjects[0] || null,
    [selectedId, subjects],
  )

  function openCreateSubject() {
    setEditingSubject(null)
    setSubjectForm(EMPTY_SUBJECT)
    setDialogError('')
    setDialog('subject')
  }

  function openEditSubject(subject) {
    setEditingSubject(subject)
    setSubjectForm({ name: subject.name, description: subject.description })
    setDialogError('')
    setDialog('subject')
  }

  async function handleSubjectSubmit(event) {
    event.preventDefault()
    setDialogError('')
    setSaving(true)
    try {
      const saved = editingSubject
        ? await updateSubject(editingSubject.id, subjectForm)
        : await createSubject(subjectForm)
      setSubjects((current) => editingSubject
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved])
      setSelectedId(saved.id)
      setDialog('')
      setEditingSubject(null)
    } catch (requestError) {
      setDialogError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteSubject(subject) {
    if (!window.confirm(`Delete "${subject.name}" and all its resources?`)) return
    setPendingId(subject.id)
    setError('')
    try {
      await deleteSubject(subject.id)
      const remaining = subjects.filter((item) => item.id !== subject.id)
      setSubjects(remaining)
      if (selectedId === subject.id) setSelectedId(remaining[0]?.id || '')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  function openCreateResource() {
    setEditingResource(null)
    setResourceForm(EMPTY_RESOURCE)
    setDialogError('')
    setDialog('resource')
  }

  function openEditResource(resource) {
    setEditingResource(resource)
    setResourceForm({
      title: resource.title,
      type: resource.type,
      url: resource.url,
      notes: resource.notes,
    })
    setDialogError('')
    setDialog('resource')
  }

  async function handleResourceSubmit(event) {
    event.preventDefault()
    setDialogError('')
    if (!resourceForm.url.trim() && !resourceForm.notes.trim()) {
      setDialogError('Add a link or some resource notes.')
      return
    }
    if (!selectedSubject) return

    setSaving(true)
    try {
      const saved = editingResource
        ? await updateSubjectResource(selectedSubject.id, editingResource.id, resourceForm)
        : await createSubjectResource(selectedSubject.id, resourceForm)
      setSubjects((current) => current.map((subject) => subject.id === saved.id ? saved : subject))
      setDialog('')
      setEditingResource(null)
    } catch (requestError) {
      setDialogError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteResource(resource) {
    if (!selectedSubject || !window.confirm(`Delete resource "${resource.title}"?`)) return
    setPendingId(resource.id)
    setError('')
    try {
      const saved = await deleteSubjectResource(selectedSubject.id, resource.id)
      setSubjects((current) => current.map((subject) => subject.id === saved.id ? saved : subject))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <main className="dashboard subject-page">
      <header className="project-page-header">
        <div>
          <p className="eyebrow">LEARNING / CORE SUBJECTS</p>
          <h1>Core Subjects</h1>
          <p>Organize your notes, references, and study resources by subject.</p>
        </div>
      </header>

      {error && <div className="project-error" role="alert">{error}</div>}

      {loading ? (
        <div className="project-empty" role="status">Loading subjects...</div>
      ) : (
        <>
          <section className="subject-grid" aria-label="Subjects">
            {subjects.map((subject) => (
              <button
                type="button"
                key={subject.id}
                className={`subject-card${selectedSubject?.id === subject.id ? ' is-selected' : ''}`}
                onClick={() => setSelectedId(subject.id)}
                aria-pressed={selectedSubject?.id === subject.id}
              >
                <span className="subject-card-icon"><BookOpen size={18} /></span>
                <span className="subject-card-copy">
                  <strong>{subject.name}</strong>
                  <small>{subject.resources.length} {subject.resources.length === 1 ? 'resource' : 'resources'}</small>
                </span>
              </button>
            ))}
            <WorkspaceCreateTile
              compact
              title="Add a subject"
              description="Create a study space."
              onClick={openCreateSubject}
            />
          </section>

          {selectedSubject ? (
            <section className="subject-detail-panel" aria-labelledby="subject-detail-title">
              <header className="subject-detail-header">
                <div>
                  <p className="eyebrow">CORE SUBJECT</p>
                  <h2 id="subject-detail-title">{selectedSubject.name}</h2>
                  {selectedSubject.description && <p>{selectedSubject.description}</p>}
                </div>
                <div className="subject-detail-actions">
                  <button type="button" className="project-secondary" onClick={() => openEditSubject(selectedSubject)}>
                    <Pencil size={15} /> Edit details
                  </button>
                  <button
                    type="button"
                    className="subject-delete-button"
                    onClick={() => handleDeleteSubject(selectedSubject)}
                    disabled={pendingId === selectedSubject.id}
                    aria-label={`Delete ${selectedSubject.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                  <button type="button" className="project-primary" onClick={openCreateResource}>
                    <Plus size={16} /> Add Resource
                  </button>
                </div>
              </header>

              {selectedSubject.resources.length === 0 ? (
                <div className="subject-resource-empty">
                  <FileText size={28} aria-hidden="true" />
                  <p>No resources yet. Add a link or notes for this subject.</p>
                  <button type="button" onClick={openCreateResource}>Add your first resource</button>
                </div>
              ) : (
                <div className="subject-resource-list">
                  {selectedSubject.resources.map((resource) => (
                    <article className="subject-resource" key={resource.id}>
                      <div className="subject-resource-icon"><FileText size={17} /></div>
                      <div className="subject-resource-copy">
                        <div className="subject-resource-title">
                          <h3>{resource.title}</h3>
                          <span>{resource.type}</span>
                        </div>
                        {resource.notes && <p>{resource.notes}</p>}
                        {resource.url && (
                          <a href={resource.url} target="_blank" rel="noreferrer">
                            Open resource <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                      <div className="project-actions">
                        <button type="button" onClick={() => openEditResource(resource)} aria-label={`Edit ${resource.title}`}>
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResource(resource)}
                          disabled={pendingId === resource.id}
                          aria-label={`Delete ${resource.title}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <div className="project-empty">No subjects are available.</div>
          )}
        </>
      )}

      {dialog === 'subject' && (
        <SubjectDialog
          form={subjectForm}
          setForm={setSubjectForm}
          onSubmit={handleSubjectSubmit}
          onCancel={() => setDialog('')}
          saving={saving}
          editing={Boolean(editingSubject)}
          error={dialogError}
        />
      )}
      {dialog === 'resource' && (
        <ResourceDialog
          form={resourceForm}
          setForm={setResourceForm}
          onSubmit={handleResourceSubmit}
          onCancel={() => setDialog('')}
          saving={saving}
          editing={Boolean(editingResource)}
          error={dialogError}
        />
      )}
    </main>
  )
}

export default CoreSubjects
