import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpenCheck, Download, Search } from 'lucide-react'
import DsaStats from '../components/dsa/DsaStats'
import ProblemRow from '../components/dsa/ProblemRow'
import ProgressOverview from '../components/dsa/ProgressOverview'
import TopicSidebar from '../components/dsa/TopicSidebar'
import { loadDsaProgress, saveDsaProgress } from '../services/dsaProgress'
import {
  dsaProblems,
  getDifficultyProgress,
  getOverallProgress,
  getProblemProgress,
  getTopicGroups,
  updateProblemProgress,
} from '../utils/dsaProgress'
import './DSATracker.css'

function selectionValue(selection) {
  if (selection.type === 'bookmarks') return 'bookmarks'
  if (selection.type === 'step') return `step:${encodeURIComponent(selection.stepTitle)}`
  if (selection.type === 'subtopic') {
    return `subtopic:${encodeURIComponent(selection.stepTitle)}:${encodeURIComponent(selection.topic)}`
  }
  return 'all'
}

function selectionFromValue(value) {
  if (value === 'bookmarks') return { type: 'bookmarks' }
  if (value.startsWith('step:')) {
    return { type: 'step', stepTitle: decodeURIComponent(value.slice('step:'.length)) }
  }
  if (value.startsWith('subtopic:')) {
    const [stepTitle, topic] = value.slice('subtopic:'.length).split(':')
    return {
      type: 'subtopic',
      stepTitle: decodeURIComponent(stepTitle),
      topic: decodeURIComponent(topic),
    }
  }
  return { type: 'all' }
}

function DSATracker({ userId }) {
  const [progress, setProgress] = useState({})
  const [progressLoaded, setProgressLoaded] = useState(false)
  const [canSaveProgress, setCanSaveProgress] = useState(false)
  const lastSavedProgress = useRef(null)
  const loadedUserId = useRef(null)
  const [storageMode, setStorageMode] = useState('loading')
  const [storageError, setStorageError] = useState('')
  const [selection, setSelection] = useState({ type: 'all' })
  const [search, setSearch] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    let active = true
    loadedUserId.current = null
    async function initializeProgress() {
      try {
        const result = await loadDsaProgress(userId)
        if (active) {
          setProgress(result.progress)
          lastSavedProgress.current = JSON.stringify(result.progress)
          loadedUserId.current = userId
          setCanSaveProgress(true)
          setStorageMode(result.storage)
          setStorageError(result.warning)
        }
      } catch (error) {
        if (active) {
          setStorageMode('local')
          setStorageError(`Could not load saved progress: ${error.message}`)
        }
      } finally {
        if (active) setProgressLoaded(true)
      }
    }

    initializeProgress()
    return () => {
      active = false
    }
  }, [userId])

  useEffect(() => {
    if (!progressLoaded || !canSaveProgress || loadedUserId.current !== userId) return undefined

    const serializedProgress = JSON.stringify(progress)
    if (serializedProgress === lastSavedProgress.current) return undefined

    let active = true
    const timeout = setTimeout(() => {
      saveDsaProgress(progress, userId)
        .then((result) => {
          if (active) {
            lastSavedProgress.current = serializedProgress
            setStorageMode(result.storage)
            setStorageError(result.warning)
          }
        })
        .catch((error) => {
          if (active) setStorageError(`Could not save DSA progress: ${error.message}`)
        })
    }, 350)

    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [canSaveProgress, progress, progressLoaded, userId])

  const stats = useMemo(() => getOverallProgress(dsaProblems, progress), [progress])
  const groups = useMemo(() => getTopicGroups(dsaProblems, progress), [progress])
  const difficulties = useMemo(
    () => getDifficultyProgress(dsaProblems, progress),
    [progress],
  )
  const bookmarkedCount = useMemo(
    () => dsaProblems.filter((problem) => getProblemProgress(progress, problem.id).bookmarked).length,
    [progress],
  )

  const visibleProblems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return dsaProblems.filter((problem) => {
      if (normalizedSearch && !problem.title.toLowerCase().includes(normalizedSearch)) return false
      if (selection.type === 'bookmarks' && !getProblemProgress(progress, problem.id).bookmarked) return false
      if (selection.type === 'step' && problem.stepTitle !== selection.stepTitle) return false
      if (
        selection.type === 'subtopic'
        && (problem.stepTitle !== selection.stepTitle || problem.topic !== selection.topic)
      ) return false
      if (difficultyFilter !== 'all' && (problem.difficulty || 'Unrated') !== difficultyFilter) return false
      if (
        statusFilter !== 'all'
        && getProblemProgress(progress, problem.id).status !== statusFilter
      ) return false
      return true
    })
  }, [difficultyFilter, progress, search, selection, statusFilter])

  function updateProgress(problemId, changes) {
    const next = updateProblemProgress(progress, problemId, changes)
    setProgress(next)
  }

  function handleSelectionChange(event) {
    setSelection(selectionFromValue(event.target.value))
  }

  function exportSheet(format) {
    const rows = dsaProblems.map((problem) => ({
      id: problem.id,
      order: problem.order,
      title: problem.title,
      topic: problem.topic,
      difficulty: problem.difficulty || 'Unrated',
      status: getProblemProgress(progress, problem.id).status,
      bookmarked: getProblemProgress(progress, problem.id).bookmarked,
      notes: getProblemProgress(progress, problem.id).notes,
      url: problem.url || '',
    }))
    const content = format === 'json'
      ? JSON.stringify({ exportedAt: new Date().toISOString(), problems: rows }, null, 2)
      : [
          Object.keys(rows[0] || {}).join(','),
          ...rows.map((row) => Object.values(row)
            .map((value) => `"${String(value).replaceAll('"', '""')}"`)
            .join(',')),
        ].join('\r\n')
    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `devnest-dsa-sheet-${new Date().toISOString().slice(0, 10)}.${format === 'json' ? 'json' : 'csv'}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="dashboard dsa-page">
      <header className="dsa-page-header">
        <div className="dsa-page-title-group">
          <span className="dsa-page-icon"><BookOpenCheck size={18} /></span>
          <div>
            <p className="eyebrow">LEARNING PATH / STRIVER'S A2Z</p>
            <h1>DSA Tracker</h1>
            <p>Work through the sheet, one problem at a time.</p>
          </div>
        </div>
        <div className="dsa-page-badges">
          <span className="dsa-source-badge">A2Z DSA Sheet</span>
          <span className={`dsa-storage-badge dsa-storage-badge--${storageMode}`}>
            {storageMode === 'backend'
              ? 'Synced to backend'
              : storageMode === 'local'
                ? 'Saved on this device'
                : 'Loading progress'}
          </span>
          <div className="dsa-export-actions" aria-label="Export problem sheet">
            {['csv', 'json'].map((format) => (
              <button
                type="button"
                key={format}
                onClick={() => exportSheet(format)}
                aria-label={`Export ${format.toUpperCase()} sheet`}
              >
                <Download size={14} />
                {format.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      {storageError && (
        <div className="dsa-storage-error" role="alert">
          {storageError}
        </div>
      )}

      <DsaStats
        stats={stats}
        bookmarkedCount={bookmarkedCount}
      />
      <ProgressOverview stats={stats} difficulties={difficulties} />

      <section className="dsa-workspace" aria-label="DSA problems">
        <TopicSidebar
          groups={groups}
          selection={selection}
          bookmarkedCount={bookmarkedCount}
          onSelect={setSelection}
        />
        <div className="dsa-problem-panel">
          <div className="dsa-list-header">
            <div>
              <p className="eyebrow">PRACTICE LIBRARY</p>
              <h2>Problems <span>{visibleProblems.length}</span></h2>
            </div>
            <div className="dsa-filter-summary">
              Showing {visibleProblems.length} of {dsaProblems.length}
            </div>
          </div>

          <div className="dsa-filters" role="search">
            <label className="dsa-search-field">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search problems by name</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search problems..."
              />
            </label>
            <label>
              <span className="sr-only">Filter by topic</span>
              <select value={selectionValue(selection)} onChange={handleSelectionChange}>
                <option value="all">All topics</option>
                <option value="bookmarks">Bookmarks</option>
                {groups.map((group) => (
                  <optgroup label={group.title} key={group.title}>
                    <option value={`step:${encodeURIComponent(group.title)}`}>{group.title}</option>
                    {group.subtopics.map((subtopic) => (
                      <option
                        key={subtopic.title}
                        value={`subtopic:${encodeURIComponent(group.title)}:${encodeURIComponent(subtopic.title)}`}
                      >
                        {subtopic.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by difficulty</span>
              <select value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}>
                <option value="all">All difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Unrated">Unrated</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="not-started">Not started</option>
                <option value="attempted">Attempted</option>
                <option value="solved">Solved</option>
              </select>
            </label>
          </div>

          {!progressLoaded ? (
            <div className="dsa-empty-state" role="status">Loading your saved progress...</div>
          ) : visibleProblems.length > 0 ? (
            <div className="dsa-problem-list">
              {visibleProblems.map((problem) => (
                <ProblemRow
                  key={problem.id}
                  problem={problem}
                  progress={progress}
                  onStatusChange={(id, status) => updateProgress(id, { status })}
                  onBookmarkToggle={(id, bookmarked) => updateProgress(id, { bookmarked })}
                  onNoteChange={(id, notes) => updateProgress(id, { notes })}
                />
              ))}
            </div>
          ) : (
            <div className="dsa-empty-state">
              <Search size={20} />
              <h3>No matching problems</h3>
              <p>Try changing the search or filters to see more of the sheet.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

export default DSATracker
