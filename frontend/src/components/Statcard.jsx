import { ArrowUpRight } from 'lucide-react'

const toneClasses = {
  pine: 'stat-card--pine',
  blue: 'stat-card--blue',
  ochre: 'stat-card--ochre',
  rust: 'stat-card--rust',
}

function StatCard({ title, value, subtitle, icon: Icon, tone, trend }) {
  const toneClass = toneClasses[tone] || toneClasses.pine

  return (
    <article className={`stat-card ${toneClass}`}>
      <div className="stat-topline">
        <p className="stat-title">{title}</p>
        <Icon size={17} className="stat-icon" />
      </div>
      <p className="stat-value">{value}</p>
      <div className="stat-foot">
        <p>{subtitle}</p>
        {trend && (
          <span className="stat-trend" aria-label="Trending up">
            <ArrowUpRight size={13} />
          </span>
        )}
      </div>
    </article>
  )
}

export default StatCard
