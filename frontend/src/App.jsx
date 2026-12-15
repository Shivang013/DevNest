
import { lazy, Suspense, useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import FocusMode from './pages/FocusMode'
import Habits from './pages/Habit'
import AuthPage from './pages/AuthPage'
import { getCurrentUser, logout } from './services/auth'
import './App.css'
import './WorkspaceTheme.css'

const DSATracker = lazy(() => import('./pages/DSATracker'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Hackathons = lazy(() => import('./pages/Hackathons'))
const Placements = lazy(() => import('./pages/Placements'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Projects = lazy(() => import('./pages/Projects'))
const CoreSubjects = lazy(() => import('./pages/CoreSubjects'))
const Skills = lazy(() => import('./pages/Skills'))
const Settings = lazy(() => import('./pages/Settings'))

const HISTORY_KEY = 'devnestPage'

const VALID_PAGES = [
  'Dashboard',
  'DSA Tracker',
  'Habits',
  'Tasks',
  'Analytics',
  'Projects',
  'Core Subjects',
  'Skills',
  'Hackathons',
  'Placements',
  'Settings',
  'Focus Mode',
]

function App() {
  const [authStatus, setAuthStatus] = useState('checking')
  const [user, setUser] = useState(null)
  const [authError, setAuthError] = useState('')
  const [activePage, setActivePage] = useState('Dashboard')

  const [theme, setTheme] = useState(
    () => window.localStorage.getItem('devnest-theme') === 'light'
      ? 'light'
      : 'dark',
  )

  const resetToken = new URLSearchParams(window.location.search).get('resetToken')

  // Apply theme
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('devnest-theme', theme)
  }, [theme])

  // Check authentication
  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((currentUser) => {
        if (!active) return

        setUser(currentUser)
        setAuthStatus(currentUser ? 'authenticated' : 'unauthenticated')
        setAuthError('')
      })
      .catch((error) => {
        if (!active) return

        setAuthError(error.message)
        setAuthStatus('error')
      })

    function handleUnauthorized() {
      setUser(null)
      setActivePage('Dashboard')
      setAuthError('Your session expired. Please log in again.')
      setAuthStatus('unauthenticated')
    }

    window.addEventListener('DevNest:unauthorized', handleUnauthorized)

    return () => {
      active = false
      window.removeEventListener('DevNest:unauthorized', handleUnauthorized)
    }
  }, [])

  // Browser Back and Forward navigation
  useEffect(() => {
    if (authStatus !== 'authenticated') return

    // Mark the current browser entry
    window.history.replaceState(
      {
        ...window.history.state,
        [HISTORY_KEY]: 'Dashboard',
      },
      '',
      window.location.href,
    )

    function handlePopState(event) {
      const previousPage = event.state?.[HISTORY_KEY]

      if (VALID_PAGES.includes(previousPage)) {
        setActivePage(previousPage)
      } else {
        // Fallback to Dashboard if the history entry is not a DevNest page
        window.history.replaceState(
          {
            ...window.history.state,
            [HISTORY_KEY]: 'Dashboard',
          },
          '',
          window.location.href,
        )

        setActivePage('Dashboard')
      }
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [authStatus])

  // Central navigation function
  function navigateToPage(page) {
    if (!VALID_PAGES.includes(page)) return
    if (page === activePage) return

    window.history.pushState(
      {
        ...window.history.state,
        [HISTORY_KEY]: page,
      },
      '',
      window.location.href,
    )

    setActivePage(page)
  }

  function retrySessionCheck() {
    setAuthStatus('checking')
    setAuthError('')

    getCurrentUser()
      .then((currentUser) => {
        setUser(currentUser)
        setAuthStatus(currentUser ? 'authenticated' : 'unauthenticated')
      })
      .catch((error) => {
        setAuthError(error.message)
        setAuthStatus('error')
      })
  }

  function handleAuthenticated(currentUser) {
    const url = new URL(window.location.href)

    if (url.searchParams.has('resetToken')) {
      url.searchParams.delete('resetToken')

      window.history.replaceState(
        window.history.state,
        '',
        `${url.pathname}${url.search}${url.hash}`,
      )
    }

    setUser(currentUser)
    setAuthError('')
    setAuthStatus('authenticated')
    setActivePage('Dashboard')
  }

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === 'light' ? 'dark' : 'light',
    )
  }

  function openDashboardSearch() {
    window.dispatchEvent(new Event('devnest:open-dashboard-search'))
  }

  async function handleLogout() {
    setAuthError('')

    try {
      await logout()

      setUser(null)
      setActivePage('Dashboard')
      setAuthStatus('unauthenticated')
    } catch (error) {
      setAuthError(error.message)
    }
  }

  // Authentication loading screen
  if (authStatus === 'checking') {
    return (
      <div className="app-shell auth-loading-shell">
        <main className="auth-loading" role="status">
          Checking your session...
        </main>
      </div>
    )
  }

  // Login / signup / password reset
  if (authStatus !== 'authenticated' || resetToken) {
    return (
      <AuthPage
        initialMode={resetToken ? 'reset' : 'login'}
        resetToken={resetToken}
        theme={theme}
        onToggleTheme={toggleTheme}
        startupError={authError}
        onRetry={retrySessionCheck}
        onAuthenticated={handleAuthenticated}
      />
    )
  }

  const shellClassName = activePage === 'Focus Mode'
    ? 'app-shell'
    : `app-shell app-shell--themed${
        activePage === 'Dashboard'
          ? ' app-shell--dashboard'
          : ' app-shell--workspace'
      }`

  return (
    <div className={shellClassName}>
      {authError && (
        <div className="session-alert" role="alert">
          {authError}
        </div>
      )}

      {activePage === 'Focus Mode' ? (
        <FocusMode
          onNavigate={navigateToPage}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <>
          <Sidebar
            activePage={activePage}
            onNavigate={navigateToPage}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
            user={user}
            onOpenSearch={
              activePage === 'Dashboard'
                ? openDashboardSearch
                : undefined
            }
          />

          {activePage === 'DSA Tracker' ? (
            <Suspense fallback={<main className="dashboard">Loading DSA tracker...</main>}>
              <DSATracker userId={user.id} />
            </Suspense>
          ) : activePage === 'Habits' ? (
            <Habits />
          ) : activePage === 'Tasks' ? (
            <Suspense fallback={<main className="dashboard">Loading tasks...</main>}>
              <Tasks />
            </Suspense>
          ) : activePage === 'Analytics' ? (
            <Suspense fallback={<main className="dashboard">Loading analytics...</main>}>
              <Analytics userId={user.id} />
            </Suspense>
          ) : activePage === 'Projects' ? (
            <Suspense fallback={<main className="dashboard">Loading projects...</main>}>
              <Projects />
            </Suspense>
          ) : activePage === 'Core Subjects' ? (
            <Suspense fallback={<main className="dashboard">Loading core subjects...</main>}>
              <CoreSubjects />
            </Suspense>
          ) : activePage === 'Skills' ? (
            <Suspense fallback={<main className="dashboard">Loading skills...</main>}>
              <Skills />
            </Suspense>
          ) : activePage === 'Hackathons' ? (
            <Suspense fallback={<main className="dashboard">Loading hackathons...</main>}>
              <Hackathons />
            </Suspense>
          ) : activePage === 'Placements' ? (
            <Suspense fallback={<main className="dashboard">Loading placements...</main>}>
              <Placements />
            </Suspense>
          ) : activePage === 'Settings' ? (
            <Suspense fallback={<main className="dashboard">Loading settings...</main>}>
              <Settings user={user} />
            </Suspense>
          ) : (
            <Suspense fallback={<main className="dashboard">Loading dashboard...</main>}>
              <Dashboard
                user={user}
                onNavigate={navigateToPage}
              />
            </Suspense>
          )}
        </>
      )}
    </div>
  )
}

export default App
