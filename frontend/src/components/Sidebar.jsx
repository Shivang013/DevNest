import { useState } from 'react'
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Search,
  Settings,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react'
import ThemeToggle from './ThemeToggle'

const navigation = [
  {
    title: '',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'Tasks', icon: ListTodo },
      { name: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Learn',
    items: [
      { name: 'DSA Tracker', icon: Code2, tile: true },
      { name: 'Core Subjects', icon: BookOpen, tile: true },
      { name: 'Projects', icon: FolderKanban, tile: true },
    ],
  },
  {
    title: 'Career',
    items: [
      { name: 'Placements', icon: BriefcaseBusiness, tile: true },
      { name: 'Hackathons', icon: Trophy, tile: true },
    ],
  },
  {
    title: 'Self',
    items: [
      { name: 'Habits', icon: CheckCircle2, tile: true },
      { name: 'Skills', icon: Sparkles, tile: true },
    ],
  },
]

function Sidebar({ activePage, onNavigate, onLogout, onOpenSearch, theme, onToggleTheme, user }) {
  const [collapsed, setCollapsed] = useState(false)
  const initials = (user?.name || 'DevNest')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      <div className="brand">
        <div className="brand-mark">
  <img src="/devnest-logo.png" alt="DevNest" />
</div>
        {!collapsed && (
          <div className="brand-copy">
            <h1>DevNest</h1>
          </div>
        )}
      </div>

      {activePage === 'Dashboard' && onOpenSearch && (
        <button
          type="button"
          className="sidebar-search"
          onClick={onOpenSearch}
          aria-label="Search everything"
        >
          <Search size={18} />
          {!collapsed && (
            <>
              <span>Search</span>
              <kbd>Ctrl K</kbd>
            </>
          )}
        </button>
      )}

      <nav aria-label="Main navigation" className="sidebar-nav">
        {navigation.map((group) => (
          <div key={group.title} className="nav-group">
            {!collapsed && group.title && <p className="nav-heading">{group.title}</p>}
            <div className="nav-items">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = activePage === item.name

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => onNavigate(item.name)}
                    title={collapsed ? item.name : undefined}
                    aria-label={item.name}
                    aria-current={isActive ? 'page' : undefined}
                    className={`nav-item${isActive ? ' nav-item--active' : ''}`}
                  >
                    {item.tile ? (
                      <span className="nav-icon-tile"><Icon size={15} /></span>
                    ) : (
                      <Icon size={18} />
                    )}
                    {!collapsed && <span className="nav-label">{item.name}</span>}
                    {isActive && !collapsed && <span className="nav-indicator" />}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <button
          type="button"
          className="sidebar-focus-button"
          onClick={() => onNavigate('Focus Mode')}
          title={collapsed ? 'Start focus mode' : undefined}
          aria-label="Start focus mode"
        >
          <Timer size={18} />
          {!collapsed && <span>Start focus mode</span>}
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} compact={collapsed} />
        <div className={`sidebar-account${collapsed ? ' sidebar-account--collapsed' : ''}`}>
          <div className="sidebar-account-avatar" aria-hidden="true">{initials}</div>
          {!collapsed && (
            <div className="sidebar-account-copy">
              <strong>
                {user?.name}
              </strong>
              <span>{user?.email}</span>
            </div>
          )}
          <button
            type="button"
            className="sidebar-settings"
            onClick={() => onNavigate('Settings')}
            title={collapsed ? 'Settings' : undefined}
            aria-label="Settings"
            aria-current={activePage === 'Settings' ? 'page' : undefined}
            className={activePage === 'Settings' ? 'sidebar-settings sidebar-settings--active' : 'sidebar-settings'}
          >
            <Settings size={17} />
          </button>
          <button
            type="button"
            className="sidebar-logout"
            onClick={onLogout}
            title={collapsed ? 'Log out' : undefined}
            aria-label="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="collapse-button"
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          {!collapsed && <span>Fold menu</span>}
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
