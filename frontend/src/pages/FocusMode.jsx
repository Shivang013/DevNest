import { useEffect, useState } from 'react'
import {
  Expand,
  Home,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import FocusFireflies from '../components/FocusFireflies'
import ThemeToggle from '../components/ThemeToggle'
import useFocusMusic from '../hooks/useFocusMusic'
import useFocusTimer, { sessionModes } from '../hooks/useFocusTimer'
import forestScene from '../assets/focus-grove.svg'
import './FocusMode.css'

function FocusMode({ onNavigate, theme, onToggleTheme }) {
  const [goal, setGoal] = useState('Deep work session')
  const [screenError, setScreenError] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const {
    activeMode,
    activeModeId,
    isComplete,
    isOpenSession,
    isRunning,
    resetTimer,
    selectMode,
    timeDisplay,
    timerProgress,
    toggleTimer,
  } = useFocusTimer()
  const {
    musicEnabled,
    musicError,
    musicLoading,
    musicVolume,
    toggleMusic,
    updateMusicVolume,
  } = useFocusMusic()

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(document.fullscreenElement !== null)
    }

    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
      setScreenError('')
    } catch (error) {
      setScreenError(`Could not change fullscreen mode: ${error.message}`)
    }
  }

  return (
    <main
      className="focus-immersive"
      style={{ '--forest-scene': `url("${forestScene}")` }}
    >
      <div className="focus-veil" />
      <FocusFireflies />
      <header className="forest-topbar">
        <button
          type="button"
          className="forest-brand"
          onClick={() => onNavigate('Dashboard')}
          aria-label="Return to dashboard"
        >
          <span className="forest-brand-icon">
  <img src="/devnest-logo.png" alt="DevNest" />
</span>
          <span>
            <strong>DevNest</strong>
            <small>FOCUS SPACE</small>
          </span>
        </button>
        <p className="forest-quote">
          “Small steps still move you forward.”
          <span>A note to yourself</span>
        </p>
      </header>

      <section className="forest-center">
        <div className="focus-goal-wrap">
          <span className="goal-spark" aria-hidden="true">✦</span>
          <input
            className="focus-goal"
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            aria-label="What are you focusing on?"
            maxLength={54}
          />
        </div>

        <div className="forest-mode-switch" role="group" aria-label="Timer mode">
          {sessionModes.map((mode) => {
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setScreenError('')
                  selectMode(mode)
                }}
                disabled={isRunning}
                aria-pressed={activeModeId === mode.id}
                className={`forest-mode${activeModeId === mode.id ? ' forest-mode--active' : ''}`}
              >
                {mode.label}
                {mode.kind === 'countdown' && <span>{mode.minutes}m</span>}
              </button>
            )
          })}
        </div>

        <div
          className={`forest-timer${isOpenSession ? ' forest-timer--open' : ''}`}
          role="timer"
          aria-label={`${timeDisplay} ${isOpenSession ? 'elapsed' : 'remaining'}`}
          aria-live="off"
        >
          {timeDisplay}
        </div>
        <p className="forest-timer-caption">
          {isComplete
            ? 'A good block of work. Take a breath.'
            : isOpenSession
              ? isRunning
                ? 'TIME ELAPSED · KEEP GOING'
                : 'OPEN SESSION · COUNTING UP'
              : isRunning
                ? 'TIME REMAINING · STAY WITH IT'
                : `${activeMode.label.toUpperCase()} · READY WHEN YOU ARE`}
        </p>

        <div className="forest-controls">
          <button
            type="button"
            onClick={toggleTimer}
            className="forest-start-button"
          >
            {isRunning ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            {isRunning ? 'Pause' : isComplete ? 'Start again' : 'Start focus'}
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="forest-control-button"
            aria-label="Reset timer"
            title="Reset"
          >
            <RotateCcw size={19} />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="forest-control-button"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            <Expand size={19} />
          </button>
        </div>
        {isRunning && !isOpenSession && (
          <div
            className="forest-progress"
            role="progressbar"
            aria-label="Focus session progress"
            aria-valuenow={Math.round(timerProgress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${timerProgress}%` }} />
          </div>
        )}
      </section>

      <footer className="forest-dock">
        <div className="forest-sound">
          <button
            type="button"
            className={`forest-dock-button${musicEnabled ? ' forest-dock-button--active' : ''}`}
            onClick={() => {
              setScreenError('')
              toggleMusic()
            }}
            aria-pressed={musicEnabled}
            aria-label={musicEnabled ? 'Turn lo-fi music off' : 'Turn lo-fi music on'}
            title={musicEnabled ? 'Turn lo-fi music off' : 'Turn lo-fi music on'}
            disabled={musicLoading}
          >
            <Music2 size={17} />
          </button>
          {musicEnabled ? (
            <label className="forest-volume">
              <Volume2 size={14} />
              <input
                type="range"
                min="0"
                max="100"
                value={musicVolume}
                onChange={updateMusicVolume}
                style={{ '--volume-progress': `${musicVolume}%` }}
                aria-label="Lo-fi music volume"
              />
            </label>
          ) : (
            <span className="forest-sound-label">
              {musicLoading ? 'Starting…' : 'Lo-fi music'}
            </span>
          )}
        </div>

        <div className="forest-dock-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} className="theme-toggle--forest" />
          {screenError && (
            <span className="forest-dock-error" role="status">
              {screenError}
            </span>
          )}
          {musicError && <span className="forest-dock-error" role="status">{musicError}</span>}
          <button
            type="button"
            className="forest-dock-button"
            onClick={() => onNavigate('Dashboard')}
            aria-label="Return to dashboard"
            title="Dashboard"
          >
            <Home size={17} />
          </button>
        </div>
      </footer>
    </main>
  )
}

export default FocusMode
