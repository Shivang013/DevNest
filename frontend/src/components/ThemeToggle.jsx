import { Moon, Sun } from 'lucide-react'

function ThemeToggle({ theme, onToggle, className = '', compact = false }) {
  const nextTheme = theme === 'light' ? 'dark' : 'light'
  const label = `Switch to ${nextTheme} mode`

  return (
    <button
      type="button"
      className={`theme-toggle${compact ? ' theme-toggle--compact' : ''}${className ? ` ${className}` : ''}`}
      onClick={onToggle}
      aria-label={label}
      title={label}
    >
      {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
      {!compact && <span>{nextTheme === 'dark' ? 'Dark mode' : 'Light mode'}</span>}
    </button>
  )
}

export default ThemeToggle
