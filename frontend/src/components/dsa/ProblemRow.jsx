import { useState } from 'react'
import { Bookmark, ExternalLink, FileText } from 'lucide-react'
import { getPlatformLinks, getProblemProgress } from '../../utils/dsaProgress'

const statusLabels = {
  'not-started': 'Not started',
  attempted: 'Attempted',
  solved: 'Solved',
}

function ProblemRow({ problem, progress, onStatusChange, onBookmarkToggle, onNoteChange }) {
  const [notesOpen, setNotesOpen] = useState(false)
  const saved = getProblemProgress(progress, problem.id)
  const links = getPlatformLinks(problem)
  const difficulty = problem.difficulty || 'Unrated'

  return (
    <article className="dsa-problem-row">
      <div className="dsa-problem-main">
        <span className="dsa-problem-order">{String(problem.order).padStart(3, '0')}</span>
        <div className="dsa-problem-copy">
          <h3>{problem.title}</h3>
          <p>{problem.topic}</p>
        </div>
        <span className={`dsa-difficulty dsa-difficulty--${difficulty.toLowerCase()}`}>
          {difficulty}
        </span>
      </div>
      <div className="dsa-problem-actions">
        <div className="dsa-platform-links" aria-label="Problem platforms">
          {links.map((link) => (
            <a key={link.label} href={link.url} target="_blank" rel="noreferrer">
              {link.label}
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ))}
        </div>
        <label className="dsa-status-label">
          <span className="sr-only">Status for {problem.title}</span>
          <select
            className={`dsa-status-select dsa-status-select--${saved.status}`}
            value={saved.status}
            onChange={(event) => onStatusChange(problem.id, event.target.value)}
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={`dsa-icon-action${saved.bookmarked ? ' is-bookmarked' : ''}`}
          onClick={() => onBookmarkToggle(problem.id, !saved.bookmarked)}
          aria-label={`${saved.bookmarked ? 'Remove bookmark for' : 'Bookmark'} ${problem.title}`}
          aria-pressed={saved.bookmarked}
          title={saved.bookmarked ? 'Remove bookmark' : 'Bookmark problem'}
        >
          <Bookmark size={16} fill={saved.bookmarked ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className={`dsa-icon-action${notesOpen ? ' is-open' : ''}`}
          onClick={() => setNotesOpen((open) => !open)}
          aria-expanded={notesOpen}
          aria-label={`${notesOpen ? 'Close notes for' : saved.notes ? 'Edit notes for' : 'Add notes for'} ${problem.title}`}
          title={saved.notes ? 'Edit notes' : 'Add notes'}
        >
          <FileText size={16} />
          {saved.notes && <span className="dsa-note-indicator" />}
        </button>
      </div>
      {notesOpen && (
        <div className="dsa-problem-notes">
          <label htmlFor={`notes-${problem.id}`}>Personal notes</label>
          <textarea
            id={`notes-${problem.id}`}
            rows={3}
            maxLength={2000}
            value={saved.notes}
            onChange={(event) => onNoteChange(problem.id, event.target.value)}
            placeholder="Write an approach, edge case, or reminder..."
          />
          <span>{saved.notes.length}/2000</span>
        </div>
      )}
    </article>
  )
}

export default ProblemRow
