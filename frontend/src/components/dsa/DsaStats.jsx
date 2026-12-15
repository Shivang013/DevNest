import { Bookmark, CheckCircle2, CircleDashed, Target, Timer } from 'lucide-react'

const cards = [
  { key: 'total', label: 'Total problems', icon: Target, tone: 'blue' },
  { key: 'solved', label: 'Solved', icon: CheckCircle2, tone: 'green' },
  { key: 'attempted', label: 'Attempted', icon: Timer, tone: 'amber' },
  { key: 'remaining', label: 'Not started', icon: CircleDashed, tone: 'slate' },
]

function DsaStats({ stats, bookmarkedCount }) {
  return (
    <section className="dsa-stats" aria-label="DSA progress statistics">
      {cards.map(({ key, label, icon: Icon, tone }) => (
        <article className={`dsa-stat-card dsa-stat-card--${tone}`} key={key}>
          <div className="dsa-stat-heading">
            <span>{label}</span>
            <Icon size={16} aria-hidden="true" />
          </div>
          <strong>{stats[key]}</strong>
        </article>
      ))}
      <article className="dsa-stat-card dsa-stat-card--violet">
        <div className="dsa-stat-heading">
          <span>Completion</span>
          <Bookmark size={16} aria-hidden="true" />
        </div>
        <strong>{stats.percentage}<span>%</span></strong>
        <div className="dsa-stat-progress" aria-label={`${stats.percentage}% solved`}>
          <span style={{ width: `${stats.percentage}%` }} />
        </div>
        <small>{bookmarkedCount} bookmarked</small>
      </article>
    </section>
  )
}

export default DsaStats
