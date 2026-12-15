import { useState } from 'react'
import { Bookmark, ChevronDown, Layers3 } from 'lucide-react'

function sameSelection(left, right) {
  return left.type === right.type
    && left.stepTitle === right.stepTitle
    && left.topic === right.topic
}

function TopicSidebar({ groups, selection, bookmarkedCount, onSelect }) {
  const [expandedSteps, setExpandedSteps] = useState(() => new Set([groups[0]?.title]))

  function toggleExpanded(title) {
    setExpandedSteps((current) => {
      const next = new Set(current)
      if (next.has(title)) next.delete(title)
      else next.add(title)
      return next
    })
  }

  return (
    <aside className="dsa-topic-sidebar" aria-label="Problem topics">
      <div className="dsa-topic-sidebar-heading">
        <p className="eyebrow">YOUR SHEET</p>
        <span>{groups.length} topics</span>
      </div>
      <nav className="dsa-topic-nav" aria-label="DSA topics">
        <button
          type="button"
          className={`dsa-topic-shortcut${selection.type === 'all' ? ' is-active' : ''}`}
          onClick={() => onSelect({ type: 'all' })}
        >
          <Layers3 size={15} />
          <span>All problems</span>
          <span className="dsa-topic-shortcut-count">
            {groups.reduce((total, group) => total + group.problems.length, 0)}
          </span>
        </button>
        <button
          type="button"
          className={`dsa-topic-shortcut${selection.type === 'bookmarks' ? ' is-active' : ''}`}
          onClick={() => onSelect({ type: 'bookmarks' })}
        >
          <Bookmark size={15} />
          <span>Bookmarks</span>
          <span className="dsa-topic-shortcut-count">{bookmarkedCount}</span>
        </button>

        <div className="dsa-topic-divider" />
        {groups.map((group) => {
          const stepSelection = { type: 'step', stepTitle: group.title }
          const selected = sameSelection(selection, stepSelection)
          const expanded = expandedSteps.has(group.title)
          return (
            <section className="dsa-topic-group" key={group.title}>
              <div className={`dsa-topic-group-heading${selected ? ' is-active' : ''}`}>
                <button
                  type="button"
                  className="dsa-topic-group-select"
                  onClick={() => onSelect(stepSelection)}
                  aria-current={selected ? 'true' : undefined}
                >
                  <span className="dsa-topic-step-number">{String(group.step).padStart(2, '0')}</span>
                  <span className="dsa-topic-group-title">{group.title}</span>
                  <span className="dsa-topic-group-count">{group.solved}/{group.problems.length}</span>
                </button>
                <button
                  type="button"
                  className={`dsa-topic-expand${expanded ? ' is-expanded' : ''}`}
                  onClick={() => toggleExpanded(group.title)}
                  aria-label={`${expanded ? 'Collapse' : 'Expand'} ${group.title} subtopics`}
                  aria-expanded={expanded}
                >
                  <ChevronDown size={14} />
                </button>
              </div>
              <div className="dsa-topic-progress-track" aria-hidden="true">
                <span style={{ width: `${group.problems.length ? (group.solved / group.problems.length) * 100 : 0}%` }} />
              </div>
              {expanded && (
                <div className="dsa-subtopic-list">
                  {group.subtopics.map((subtopic) => {
                    const subtopicSelection = {
                      type: 'subtopic',
                      stepTitle: group.title,
                      topic: subtopic.title,
                    }
                    const subtopicActive = sameSelection(selection, subtopicSelection)
                    return (
                      <button
                        type="button"
                        key={subtopic.title}
                        className={`dsa-subtopic-button${subtopicActive ? ' is-active' : ''}`}
                        onClick={() => onSelect(subtopicSelection)}
                        aria-current={subtopicActive ? 'true' : undefined}
                      >
                        <span className="dsa-subtopic-name">{subtopic.title}</span>
                        <span>{subtopic.solved}/{subtopic.problems.length}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </nav>
    </aside>
  )
}

export default TopicSidebar
