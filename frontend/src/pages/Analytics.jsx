import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getApplications } from '../services/career'
import { getHabits } from '../services/habits'
import { loadDsaProgress } from '../services/dsaProgress'
import { getTasks } from '../services/tasks'
import { getProjects } from '../services/projects'
import {
  dsaProblems,
  getOverallProgress,
  getTopicGroups,
} from '../utils/dsaProgress'
import './WorkspacePages.css'

const applicationStages = [
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offers' },
  { value: 'rejected', label: 'Rejected' },
]

function Analytics({ userId }) {
  const [data, setData] = useState(null)
  const [warning, setWarning] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadAnalytics() {
      try {
        const [tasks, habits, applications, projects, dsaResult] = await Promise.all([
          getTasks(),
          getHabits(),
          getApplications(),
          getProjects(),
          loadDsaProgress(userId),
        ])
        if (active) {
          setData({ tasks, habits, applications, projects, progress: dsaResult.progress })
          setWarning(dsaResult.warning)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAnalytics()
    return () => {
      active = false
    }
  }, [userId])

  const analytics = useMemo(() => {
    if (!data) return null

    const dsaStats = getOverallProgress(dsaProblems, data.progress)
    const topics = getTopicGroups(dsaProblems, data.progress).map((group) => ({
      name: group.title.replace(/^\d+[\s.]*/, '').slice(0, 18),
      solved: group.solved,
      remaining: group.problems.length - group.solved,
      total: group.problems.length,
    }))
    const completedTasks = data.tasks.filter((task) => task.completed).length
    const stageCounts = applicationStages.map((stage) => ({
      ...stage,
      count: data.applications.filter((application) => application.status === stage.value).length,
    }))
    const activeApplications = data.applications.filter(
      (application) => ['applied', 'interviewing'].includes(application.status),
    ).length
    const projectStages = [
      { value: 'completed', label: 'Completed' },
      { value: 'in-progress', label: 'In progress' },
      { value: 'planned', label: 'Planned' },
    ].map((stage) => ({
      ...stage,
      count: data.projects.filter((project) => project.stage === stage.value).length,
    }))

    return {
      dsaStats,
      topics,
      projectsTotal: data.projects.length,
      activeProjects: data.projects.filter((project) => project.stage === 'in-progress').length,
      projectStages,
      completedTasks,
      tasksTotal: data.tasks.length,
      habitsTotal: data.habits.length,
      applicationsTotal: data.applications.length,
      activeApplications,
      stageCounts,
    }
  }, [data])

  if (loading) {
    return (
      <main className="dashboard workspace-page">
        <div className="workspace-empty" role="status">Loading your analytics...</div>
      </main>
    )
  }

  if (error || !analytics) {
    return (
      <main className="dashboard workspace-page">
        <header className="workspace-page-header">
          <div>
            <p className="eyebrow">YOUR PROGRESS</p>
            <h1>Analytics</h1>
          </div>
        </header>
        <div className="workspace-error" role="alert">{error || 'Analytics could not be loaded.'}</div>
      </main>
    )
  }

  const pendingTasks = analytics.tasksTotal - analytics.completedTasks

  return (
    <main className="dashboard workspace-page analytics-page">
      <header className="workspace-page-header">
        <div>
          <p className="eyebrow">YOUR PROGRESS</p>
          <h1>Analytics</h1>
          <p>See how your learning and career goals are moving forward.</p>
        </div>
      </header>

      {warning && <div className="workspace-warning" role="status">{warning}</div>}

      <section className="analytics-kpis" aria-label="Workspace overview">
        <article className="analytics-kpi">
          <span>Total Tasks</span>
          <strong>{analytics.tasksTotal}</strong>
          <small>{analytics.completedTasks} completed</small>
        </article>
        <article className="analytics-kpi analytics-kpi--violet">
          <span>DSA Problems</span>
          <strong>{analytics.dsaStats.total}</strong>
          <small>{analytics.dsaStats.solved} solved</small>
        </article>
        <article className="analytics-kpi analytics-kpi--amber">
          <span>Projects</span>
          <strong>{analytics.projectsTotal}</strong>
          <small>{analytics.activeProjects} in progress</small>
        </article>
        <article className="analytics-kpi analytics-kpi--green">
          <span>Habits</span>
          <strong>{analytics.habitsTotal}</strong>
          <small>active routines</small>
        </article>
        <article className="analytics-kpi analytics-kpi--blue">
          <span>Applications</span>
          <strong>{analytics.applicationsTotal}</strong>
          <small>{analytics.activeApplications} active in pipeline</small>
        </article>
      </section>

      <section className="analytics-grid analytics-grid--top">
        <article className="analytics-panel analytics-dsa-panel">
          <header className="analytics-panel-heading">
            <div>
              <p className="eyebrow">STRIVER'S A2Z</p>
              <h2>DSA Progress by Topic</h2>
            </div>
            <span>{analytics.dsaStats.solved}/{analytics.dsaStats.total} solved</span>
          </header>
          <div className="analytics-chart" role="img" aria-label="Solved and remaining DSA problems by topic">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topics} margin={{ top: 10, right: 12, left: -12, bottom: 45 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={65}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--border-strong)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  width={34}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface-raised)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '5px',
                    color: 'var(--text)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [value, name === 'solved' ? 'Solved' : 'Remaining']}
                />
                <Legend
                  formatter={(value) => value === 'solved' ? 'Solved' : 'Remaining'}
                  wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '12px' }}
                />
                <Bar dataKey="solved" stackId="problems" fill="var(--success)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="remaining" stackId="problems" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="analytics-panel">
          <header className="analytics-panel-heading">
            <div>
              <p className="eyebrow">CAREER</p>
              <h2>Application Pipeline</h2>
            </div>
            <span>{analytics.applicationsTotal} total</span>
          </header>
          {analytics.applicationsTotal === 0 ? (
            <div className="analytics-no-data">No application data yet.</div>
          ) : (
            <div className="analytics-stage-list">
              {analytics.stageCounts.map((stage) => (
                <div className="analytics-stage" key={stage.value}>
                  <div className="analytics-stage-copy">
                    <span>{stage.label}</span>
                    <strong>{stage.count}</strong>
                  </div>
                  <div className="analytics-track">
                    <span
                      className={`analytics-track-fill analytics-track-fill--${stage.value}`}
                      style={{ width: `${(stage.count / analytics.applicationsTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="analytics-grid">
        <article className="analytics-panel analytics-status-panel">
          <header className="analytics-panel-heading">
            <div>
              <p className="eyebrow">PERSONAL PLANNER</p>
              <h2>Task Status</h2>
            </div>
          </header>
          {analytics.tasksTotal === 0 ? (
            <div className="analytics-no-data">No task data yet.</div>
          ) : (
            <div className="analytics-progress-list">
              <div className="analytics-progress-row">
                <div><span>Completed</span><strong>{analytics.completedTasks}/{analytics.tasksTotal}</strong></div>
                <div className="analytics-track">
                  <span
                    className="analytics-track-fill analytics-track-fill--complete"
                    style={{ width: `${(analytics.completedTasks / analytics.tasksTotal) * 100}%` }}
                  />
                </div>
              </div>
              <div className="analytics-progress-row">
                <div><span>Pending</span><strong>{pendingTasks}/{analytics.tasksTotal}</strong></div>
                <div className="analytics-track">
                  <span
                    className="analytics-track-fill analytics-track-fill--pending"
                    style={{ width: `${(pendingTasks / analytics.tasksTotal) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </article>

        <article className="analytics-panel analytics-status-panel">
          <header className="analytics-panel-heading">
            <div>
              <p className="eyebrow">PROJECTS</p>
              <h2>Project Status</h2>
            </div>
          </header>
          {analytics.projectsTotal === 0 ? (
            <div className="analytics-no-data">No project data yet.</div>
          ) : (
            <div className="analytics-progress-list">
              {analytics.projectStages.map((stage) => (
                <div className="analytics-progress-row" key={stage.value}>
                  <div>
                    <span>{stage.label}</span>
                    <strong>{stage.count}/{analytics.projectsTotal}</strong>
                  </div>
                  <div className="analytics-track">
                    <span
                      className={`analytics-track-fill analytics-track-fill--${stage.value === 'completed' ? 'complete' : stage.value === 'in-progress' ? 'pending' : 'applied'}`}
                      style={{ width: `${(stage.count / analytics.projectsTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </main>
  )
}

export default Analytics
