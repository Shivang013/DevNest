import { useEffect, useState } from 'react'

export const sessionModes = [
  { id: 'focus', label: 'Focus', kind: 'countdown', minutes: 25 },
  { id: 'short-break', label: 'Short break', kind: 'countdown', minutes: 5 },
  { id: 'long-break', label: 'Long break', kind: 'countdown', minutes: 15 },
  { id: 'open', label: 'Open session', kind: 'stopwatch' },
]

export function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
  }

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

export default function useFocusTimer() {
  const [activeModeId, setActiveModeId] = useState('focus')
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [timerAnchor, setTimerAnchor] = useState(null)

  const activeMode = sessionModes.find((mode) => mode.id === activeModeId)
  const isOpenSession = activeMode.kind === 'stopwatch'
  const isRunning = timerAnchor !== null
  const displayedSeconds = isOpenSession ? elapsedSeconds : remainingSeconds
  const timeDisplay = formatTime(displayedSeconds)
  const isComplete = !isOpenSession && remainingSeconds === 0
  const timerProgress = isOpenSession
    ? 100
    : 100 - (remainingSeconds / (activeMode.minutes * 60)) * 100

  useEffect(() => {
    if (timerAnchor === null) return undefined

    const updateTimer = () => {
      if (isOpenSession) {
        setElapsedSeconds(Math.floor((Date.now() - timerAnchor) / 1000))
        return
      }

      const next = Math.max(0, Math.ceil((timerAnchor - Date.now()) / 1000))
      setRemainingSeconds((current) => (current === next ? current : next))
      if (next === 0) setTimerAnchor(null)
    }

    updateTimer()
    const intervalId = window.setInterval(updateTimer, 250)

    return () => window.clearInterval(intervalId)
  }, [isOpenSession, timerAnchor])

  const selectMode = (mode) => {
    if (isRunning) return

    setActiveModeId(mode.id)
    setRemainingSeconds(mode.kind === 'countdown' ? mode.minutes * 60 : 0)
    setElapsedSeconds(0)
  }

  const toggleTimer = () => {
    if (isRunning) {
      if (isOpenSession) {
        setElapsedSeconds(Math.floor((Date.now() - timerAnchor) / 1000))
      } else {
        setRemainingSeconds(
          Math.max(0, Math.ceil((timerAnchor - Date.now()) / 1000)),
        )
      }
      setTimerAnchor(null)
      return
    }

    if (isOpenSession) {
      setTimerAnchor(Date.now() - elapsedSeconds * 1000)
      return
    }

    const secondsToRun = remainingSeconds || activeMode.minutes * 60
    setRemainingSeconds(secondsToRun)
    setTimerAnchor(Date.now() + secondsToRun * 1000)
  }

  const resetTimer = () => {
    setTimerAnchor(null)
    setRemainingSeconds(isOpenSession ? 0 : activeMode.minutes * 60)
    setElapsedSeconds(0)
  }

  return {
    activeMode,
    activeModeId,
    displayedSeconds,
    isComplete,
    isOpenSession,
    isRunning,
    remainingSeconds,
    resetTimer,
    selectMode,
    timeDisplay,
    timerProgress,
    toggleTimer,
  }
}
