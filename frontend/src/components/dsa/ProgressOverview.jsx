function ProgressOverview({ stats, difficulties }) {
  return (
    <section className="dsa-analytics" aria-label="DSA analytics">
      <div className="dsa-overall-progress">
        <div className="dsa-overall-copy">
          <div>
            <p className="eyebrow">SHEET MASTERY</p>
            <h2>Progress at a glance</h2>
          </div>
          <strong>{stats.percentage}<span>%</span></strong>
        </div>
        <div
          className="dsa-overall-track"
          role="progressbar"
          aria-label="Overall solved progress"
          aria-valuemin={0}
          aria-valuemax={stats.total}
          aria-valuenow={stats.solved}
        >
          <span style={{ width: `${stats.percentage}%` }} />
        </div>
        <p>{stats.solved} of {stats.total} problems solved</p>
      </div>
      <div className="dsa-difficulty-overview">
        <div className="dsa-analytics-heading">
          <div>
            <p className="eyebrow">BY DIFFICULTY</p>
            <h2>Problem breakdown</h2>
          </div>
        </div>
        <div className="dsa-difficulty-bars">
          {difficulties.map((item) => {
            const percentage = item.total ? Math.round((item.solved / item.total) * 100) : 0
            return (
              <div className="dsa-difficulty-bar-row" key={item.difficulty}>
                <span className={`dsa-difficulty-label dsa-difficulty-label--${item.difficulty.toLowerCase()}`}>
                  {item.difficulty}
                </span>
                <div className="dsa-difficulty-track" aria-label={`${item.difficulty}: ${item.solved} of ${item.total} solved`}>
                  <span className={`dsa-difficulty-fill dsa-difficulty-fill--${item.difficulty.toLowerCase()}`} style={{ width: `${percentage}%` }} />
                </div>
                <span className="dsa-difficulty-count">{item.solved}<i>/{item.total}</i></span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default ProgressOverview
