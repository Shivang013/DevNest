import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Bell,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  Flame,
  FolderKanban,
  ListTodo,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'

import { getHabits } from '../services/habits'
import { getProjects } from '../services/projects'
import { getTasks, updateTask } from '../services/tasks'
import { getSkills } from '../services/skills'
import { loadDsaProgress } from '../services/dsaProgress'
import './Dashboard.css'

const destinations = [
  { title: 'Dashboard', page: 'Dashboard', description: 'Your study overview' },
  { title: 'Tasks', page: 'Tasks', description: 'Plan and complete tasks' },
  { title: 'DSA Tracker', page: 'DSA Tracker', description: 'Continue problem practice' },
  { title: 'Core Subjects', page: 'Core Subjects', description: 'Study notes and resources' },
  { title: 'Projects', page: 'Projects', description: 'Manage your projects' },
  { title: 'Placements', page: 'Placements', description: 'Track job applications' },
  { title: 'Hackathons', page: 'Hackathons', description: 'Explore hackathons' },
  { title: 'Habits', page: 'Habits', description: 'Build consistent routines' },
  { title: 'Skills', page: 'Skills', description: 'Track your learning progress' },
  { title: 'Focus Mode', page: 'Focus Mode', description: 'Start a focus session' },
  { title: 'Analytics', page: 'Analytics', description: 'Review your progress' },
]

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getActivityForWeek(habits, weekOffset) {
  const today = new Date()
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset * 7)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    const key = dateKey(date)
    return {
      day: date.toLocaleDateString(undefined, { weekday: 'short' }),
      checkIns: habits.filter((habit) => habit.completions.includes(key)).length,
    }
  })
}

function getCalendarDays(month) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (firstDay.getDay() + 6) % 7
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cellCount = Math.ceil((offset + dayCount) / 7) * 7

  return Array.from({ length: cellCount }, (_, index) => (
    new Date(month.getFullYear(), month.getMonth(), index - offset + 1)
  ))
}

function formatDueDate(value) {
  if (!value) return 'No due date'
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function Dashboard({ user, onNavigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [pendingTaskId, setPendingTaskId] = useState('')
  const [actionError, setActionError] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  useEffect(() => {
    let active = true
    Promise.all([
      getTasks(),
      getProjects(),
      getHabits(),
      getSkills(),
      loadDsaProgress(user.id),
      import('../utils/dsaProgress'),
    ])
      .then(([tasks, projects, habits, skills, dsaResult, dsaUtils]) => {
        if (active) {
          setData({
            tasks,
            projects,
            habits,
            skills,
            warning: dsaResult.warning,
            dsaStats: dsaUtils.getOverallProgress(dsaUtils.dsaProblems, dsaResult.progress),
            topics: dsaUtils.getTopicGroups(dsaUtils.dsaProblems, dsaResult.progress),
          })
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
  }, [refreshKey, user.id])

  useEffect(() => {
    function openSearch() {
      setSearchOpen(true)
      setSearchQuery('')
    }

    function handleShortcuts(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openSearch()
      } else if (event.key === 'Escape') {
        setSearchOpen(false)
        setNotificationsOpen(false)
      }
    }
    window.addEventListener('keydown', handleShortcuts)
    window.addEventListener('devnest:open-dashboard-search', openSearch)
    return () => {
      window.removeEventListener('keydown', handleShortcuts)
      window.removeEventListener('devnest:open-dashboard-search', openSearch)
    }
  }, [])

  const todayKey = dateKey(new Date())
  const calendarDays = getCalendarDays(calendarMonth)
  const calendarTitle = calendarMonth.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const analytics = useMemo(() => {
    if (!data) return null
    const dsaStats = data.dsaStats
    const topics = data.topics
    const habitsCompletedToday = data.habits.filter((habit) => habit.completions.includes(todayKey)).length
    const nextTopic = topics.find((topic) => topic.solved < topic.problems.length) || topics[topics.length - 1]
    return {
      dsaStats,
      habitsCompletedToday,
      activeProjects: data.projects.filter((project) => project.stage === 'in-progress').length,
      nextTopic,
      nextTopicPercent: nextTopic?.problems.length
        ? Math.round((nextTopic.solved / nextTopic.problems.length) * 100)
        : 0,
      activity: getActivityForWeek(data.habits, weekOffset),
    }
  }, [data, todayKey, weekOffset])

  const todayTasks = useMemo(() => {
    if (!data) return []
    return data.tasks
      .filter((task) => task.dueDate === todayKey || (!task.dueDate && !task.completed) || (task.dueDate < todayKey && !task.completed))
      .sort((left, right) => {
        if (left.completed !== right.completed) return left.completed ? 1 : -1
        const priority = { high: 0, medium: 1, low: 2 }
        return (priority[left.priority] - priority[right.priority]) || left.title.localeCompare(right.title)
      })
      .slice(0, 4)
  }, [data, todayKey])

  const scheduledTasks = useMemo(() => {
    if (!data) return []
    return data.tasks
      .filter((task) => task.dueDate === todayKey)
      .sort((left, right) => left.completed === right.completed
        ? left.title.localeCompare(right.title)
        : left.completed ? 1 : -1)
      .slice(0, 4)
  }, [data, todayKey])

  const notifications = useMemo(
    () => (data?.tasks || [])
      .filter((task) => !task.completed && task.dueDate && task.dueDate <= todayKey)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate)),
    [data, todayKey],
  )

  const searchResults = useMemo(() => {
    const allItems = [
      ...destinations,
      ...(data?.tasks || []).map((task) => ({
        title: task.title,
        page: 'Tasks',
        description: `Task · ${task.dueDate ? formatDueDate(task.dueDate) : 'No due date'}`,
      })),
      ...(data?.projects || []).map((project) => ({
        title: project.name,
        page: 'Projects',
        description: `Project · ${project.stage.replace('-', ' ')}`,
      })),
      ...(data?.skills || []).map((skill) => ({
        title: skill.name,
        page: 'Skills',
        description: `Skill · ${skill.status}`,
      })),
    ]
    const query = searchQuery.trim().toLowerCase()
    return (query
      ? allItems.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query))
      : destinations).slice(0, 8)
  }, [data, searchQuery])

  const completedTodayTasks = todayTasks.filter((task) => task.completed).length

  async function handleToggleTask(task) {
    setPendingTaskId(task.id)
    setActionError('')
    try {
      const updated = await updateTask(task.id, { ...task, completed: !task.completed })
      setData((current) => ({
        ...current,
        tasks: current.tasks.map((item) => item.id === task.id ? updated : item),
      }))
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setPendingTaskId('')
    }
  }

  if (!data) {
    return (
      <main className="dashboard">
        <section className="dashboard-load-state" role={loading ? 'status' : 'alert'}>
          <p className="eyebrow">STUDY OVERVIEW</p>
          <h1>{loading ? 'Loading your workspace…' : 'Your dashboard could not load'}</h1>
          {!loading && <p>{error}</p>}
          {!loading && (
            <button
              type="button"
              className="focus-button"
              onClick={() => {
                setLoading(true)
                setError('')
                setRefreshKey((key) => key + 1)
              }}
            >
              Retry
            </button>
          )}
        </section>
      </main>
    )
  }

  const today = new Date()
  const greeting =
    today.getHours() < 12
      ? 'Good morning'
      : today.getHours() < 18
        ? 'Good afternoon'
        : 'Good evening'
  const dateLabel = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
  const maximumHabitCount = Math.max(data.habits.length, 1)
  const taskDates = new Set(data.tasks.map((task) => task.dueDate).filter(Boolean))

  return (
    <main className="dashboard dashboard-home">
      <div className="dashboard-primary">
        <div className="chips">
          {/* <span className="chip plain"><span className="dot" />{dateLabel}</span> */}
          <span className="chip">
            <Flame size={18} />
            <strong>{analytics.habitsCompletedToday}/{data.habits.length}</strong>
            habits today
          </span>
          <div className="dashboard-popover-anchor">
            <button
              type="button"
              aria-label={`Notifications${notifications.length ? `, ${notifications.length} tasks due` : ''}`}
              aria-expanded={notificationsOpen}
              className="quiet-button icon-button notification-button"
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Bell size={18} />
              {notifications.length > 0 && <span className="notification-mark" />}
            </button>
            {notificationsOpen && (
              <div className="dashboard-notification-panel" role="region" aria-label="Notifications">
                <div className="dashboard-popover-heading">
                  <strong>Due task reminders</strong>
                  <button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications">
                    <X size={17} />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="dashboard-popover-empty">You’re all caught up. No overdue or due-today tasks.</p>
                ) : (
                  notifications.slice(0, 5).map((task) => (
                    <button
                      type="button"
                      className="dashboard-notification-item"
                      key={task.id}
                      onClick={() => {
                        setNotificationsOpen(false)
                        onNavigate('Tasks')
                      }}
                    >
                      <strong>{task.title}</strong>
                      <span>{task.dueDate < todayKey ? 'Overdue' : 'Due today'} · {formatDueDate(task.dueDate)}</span>
                    </button>
                  ))
                )}
                <button type="button" className="dashboard-popover-link" onClick={() => onNavigate('Tasks')}>
                  Open tasks
                  <ArrowUpRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        <section className="hero">
          <h1>
            {greeting},<br />
            <span className="name">
              <span className="name-initial">{firstName[0]}</span>{firstName.slice(1)}.
            </span>
          </h1>
          <h2>Pick one thing. Give it your&nbsp;<span className="hl">full attention</span></h2>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => onNavigate('Focus Mode')}>
              <Play size={18} />
              Start a focus session
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('Tasks')}>
              <ListTodo size={18} />
              All tasks
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('Tasks')}>
              <CalendarDays size={18} />
              Open planner
            </button>
          </div>
        </section>

        <section className="stats" aria-label="Progress">
          <article className="stat">
            <div className="top">Problems solved <Code2 size={18} /></div>
            <div className="num">{analytics.dsaStats.solved}</div>
            <small>of {analytics.dsaStats.total} in tracker</small>
          </article>
          <article className="stat">
            <div className="top">Today&apos;s plan <Clock3 size={18} /></div>
            <div className="num">{todayTasks.length}</div>
            <small>{todayTasks.length - completedTodayTasks} still to do</small>
          </article>
          <article className="stat">
            <div className="top">Active projects <FolderKanban size={18} /></div>
            <div className="num">{analytics.activeProjects}</div>
            <small>of {data.projects.length} total</small>
          </article>
          <article className="stat">
            <div className="top">Habits today <Flame size={18} /></div>
            <div className="num">{analytics.habitsCompletedToday}/{data.habits.length}</div>
            <small>check-ins done</small>
          </article>
        </section>

        <section className="focus-card" aria-labelledby="priority-title">
          <span className="badge">Today&apos;s plan</span>
          <div className="plus" aria-hidden="true"><Plus size={36} /></div>
          <h3 id="priority-title">Today&apos;s priorities</h3>
          <h4>A few things worth finishing.</h4>
          {actionError && <p className="dashboard-action-error" role="alert">{actionError}</p>}
          <div className="tasks">
            {todayTasks.length === 0 ? (
              <p className="dashboard-task-empty">No tasks due today. Add a task or take a break.</p>
            ) : todayTasks.map((task) => (
              <button
                type="button"
                key={task.id}
                className={`task${task.completed ? ' done' : ''}`}
                disabled={pendingTaskId === task.id}
                aria-pressed={task.completed}
                aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                onClick={() => handleToggleTask(task)}
              >
                <span className="box">
                  {task.completed && <Check size={14} />}
                </span>
                <span className="label">{task.title}</span>
                <span className="pri">
                  {task.priority}{task.dueDate ? ` · ${formatDueDate(task.dueDate)}` : ''}
                </span>
              </button>
            ))}
          </div>
          <div className="progress">
            <span>{completedTodayTasks} / {todayTasks.length} done</span>
            <div
              className="bar"
              role="progressbar"
              aria-valuenow={completedTodayTasks}
              aria-valuemin={0}
              aria-valuemax={Math.max(todayTasks.length, 1)}
              aria-label="Today's task completion"
            >
              <i style={{ width: `${todayTasks.length ? (completedTodayTasks / todayTasks.length) * 100 : 0}%` }} />
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="habit-title">
          <div className="week-chart-head">
            <div>
              <h3 id="habit-title">Weekly habit check-ins</h3>
              <p>Completed habits each day</p>
            </div>
            <label className="sr-only" htmlFor="habitRange">Select habit chart week</label>
            <select
              className="week-select"
              id="habitRange"
              aria-label="Select week"
              value={weekOffset === 0 ? 'current' : 'previous'}
              onChange={(event) => setWeekOffset(event.target.value === 'previous' ? -1 : 0)}
            >
              <option value="current">This week</option>
              <option value="previous">Previous week</option>
            </select>
          </div>
          <div
            className="week-bars"
            role="img"
            aria-label={`Habit check-ins ${weekOffset === 0 ? 'this week' : 'previous week'}`}
          >
            {analytics.activity.map((item, index) => (
              <div
                className="week-day"
                key={`${item.day}-${index}`}
                aria-label={`${item.day}: ${item.checkIns} of ${data.habits.length} habits checked in`}
              >
                <span className="week-count">{item.checkIns}</span>
                <div className="week-bar-track">
                  <span
                    className="week-bar"
                    style={{ height: `${Math.max((item.checkIns / maximumHabitCount) * 100, 2)}%` }}
                  />
                </div>
                <span className="week-day-label">{item.day}</span>
              </div>
            ))}
          </div>
        </section>

        {data.warning && <p className="dashboard-data-warning" role="status">{data.warning}</p>}
      </div>

      <aside className="dashboard-context rail" aria-label="Schedule">
        <section className="rail-card">
          <div className="cal-head">
            <b>{calendarTitle}</b>
            <div className="cal-nav">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="cal" role="grid" aria-label={`${calendarTitle} calendar`}>
            {weekdays.map((day, index) => (
              <span className="dow" key={`${day}-${index}`}>{day}</span>
            ))}
            {calendarDays.map((date) => {
              const isCurrentMonth = date.getMonth() === calendarMonth.getMonth()
              const isToday = dateKey(date) === todayKey
              const hasTasks = taskDates.has(dateKey(date))
              return (
                <span
                  className={`d${isCurrentMonth ? '' : ' out'}${isToday ? ' today' : ''}${hasTasks && !isToday ? ' has' : ''}`}
                  key={dateKey(date)}
                  role="gridcell"
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}${hasTasks ? ', tasks due' : ''}`}
                >
                  {date.getDate()}
                </span>
              )
            })}
          </div>
        </section>

        <section className="rail-card rail-goals">
          <div className="rail-label">Due today</div>
          {scheduledTasks.length === 0 ? (
            <button type="button" className="rail-row link" onClick={() => onNavigate('Tasks')}>
              <span className="ic"><CalendarCheck size={18} /></span>
              <span><b>Nothing scheduled</b><p>You have room to plan.</p></span>
              <ArrowUpRight size={18} className="go" />
            </button>
          ) : scheduledTasks.map((task) => (
            <button type="button" className="rail-row link" key={task.id} onClick={() => onNavigate('Tasks')}>
              <span className="ic"><CalendarCheck size={18} /></span>
              <span><b>{task.title}</b><p>{task.priority} priority</p></span>
              <ArrowUpRight size={18} className="go" />
            </button>
          ))}
          <div className="rail-label">Goals in motion</div>
          <div className="grid2">
            <button type="button" className="cell" onClick={() => onNavigate('DSA Tracker')}>
              <span className="ic tile"><Code2 size={15} /></span>
              <b>{analytics.nextTopic?.title || 'DSA Tracker'}</b>
              <p>{analytics.nextTopic
                ? `${analytics.nextTopic.solved} / ${analytics.nextTopic.problems.length} solved`
                : 'Open your tracker'}</p>
            </button>
            <button type="button" className="cell" onClick={() => onNavigate('Projects')}>
              <span className="ic tile"><FolderKanban size={15} /></span>
              <b>Projects</b>
              <p>{analytics.activeProjects} active · {data.projects.length} total</p>
            </button>
            <button type="button" className="cell" onClick={() => onNavigate('Habits')}>
              <span className="ic tile"><Flame size={15} /></span>
              <b>Habits</b>
              <p>{analytics.habitsCompletedToday} / {data.habits.length} checked in</p>
            </button>
            <button type="button" className="cell" onClick={() => onNavigate('Skills')}>
              <span className="ic tile"><Sparkles size={15} /></span>
              <b>Skills</b>
              <p>{data.skills.length} tracked</p>
            </button>
          </div>
        </section>
      </aside>

      {searchOpen && (
        <div
          className="dashboard-search-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false)
          }}
        >
          <section className="dashboard-search-dialog" role="dialog" aria-modal="true" aria-labelledby="dashboard-search-title">
            <header>
              <h2 id="dashboard-search-title">Search your workspace</h2>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X size={18} />
              </button>
            </header>
            <label className="dashboard-search-input">
              <Search size={17} />
              <input
                autoFocus
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search pages, tasks, and projects..."
              />
              <kbd>ESC</kbd>
            </label>
            <div className="dashboard-search-results" role="listbox" aria-label="Search results">
              {searchResults.length === 0 ? (
                <p className="dashboard-popover-empty">No matches found.</p>
              ) : searchResults.map((item, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  key={`${item.page}-${item.title}-${index}`}
                  onClick={() => {
                    setSearchOpen(false)
                    onNavigate(item.page)
                  }}
                >
                  <span><strong>{item.title}</strong><small>{item.description}</small></span>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
            <footer><span>Navigate with a result</span><kbd>Ctrl K</kbd></footer>
          </section>
        </div>
      )}
    </main>
  )
}

export default Dashboard
