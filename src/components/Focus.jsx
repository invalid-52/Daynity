import { useState, useRef, useEffect } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  ArrowLeft,
  Check,
  Maximize2,
  Minimize2,
  Coffee,
  Plus,
  Trash2,
  NotebookPen,
  CheckSquare,
} from 'lucide-react'
import {
  Landscape,
  SceneControl,
  Sound,
  IconButton,
  MotionToggle,
} from './Common'

const pad = (n) => String(n).padStart(2, '0')

export function Focus({
  scene,
  demo,
  select,
  link,
  minutes,
  focusState,
  onStartPause,
  onReset,
  onChangeMode,
  onSetLength,
  onSetTask,
  onToggleCycles,
  onSwitchPhase,
  onAddParked,
  onRemoveParked,
  onParkedToTask,
  onParkedToJournal,
  onLogStopwatch,
  paused,
  onTogglePause,
}) {
  const [customMin, setCustomMin] = useState('')
  const [thought, setThought] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef(null)

  const isStopwatch = focusState.mode === 'stopwatch'
  const displaySecs = isStopwatch ? focusState.elapsed : focusState.remaining
  const isRunning = focusState.status === 'running'
  const isCompleted = !isStopwatch && focusState.status === 'completed'

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  function toggleFullscreen() {
    if (
      !document.fullscreenElement &&
      containerRef.current?.requestFullscreen
    ) {
      containerRef.current
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {})
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {})
    }
  }

  return (
    <main ref={containerRef} className="hero focus">
      <Landscape scene={scene} paused={paused} />
      <div className="topbar">
        <a href={link('today')}>
          <ArrowLeft size={18} /> Dashboard
        </a>
        <div className="controls">
          <span>{minutes} min today</span>
          <IconButton
            label={isFullscreen ? 'Exit full screen' : 'Full screen'}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </IconButton>
        </div>
      </div>

      <div className="hero-copy">
        <h1 className="sr-only">Focus</h1>
        <input
          aria-label="Focus task"
          placeholder="What needs your attention?"
          maxLength={80}
          value={focusState.task}
          onChange={(e) => onSetTask(e.target.value)}
        />

        <div
          className="pills"
          style={{ justifyContent: 'center', marginTop: 10 }}
        >
          <button
            type="button"
            disabled={isRunning}
            aria-pressed={!isStopwatch}
            onClick={() => onChangeMode('countdown')}
          >
            Timer
          </button>
          <button
            type="button"
            disabled={isRunning}
            aria-pressed={isStopwatch}
            onClick={() => onChangeMode('stopwatch')}
          >
            Stopwatch
          </button>
          {!isStopwatch && (
            <button
              type="button"
              aria-pressed={focusState.cycles}
              onClick={onToggleCycles}
            >
              <Coffee size={13} /> Cycles {focusState.cycles ? 'on' : 'off'}
            </button>
          )}
        </div>

        <div className="clock" role="timer" aria-live="off">
          {pad(Math.floor(displaySecs / 60))}
          <span>:</span>
          {pad(displaySecs % 60)}
        </div>

        {!isStopwatch && (
          <div className="pills">
            {[5, 15, 25, 50].map((n) => (
              <button
                type="button"
                key={n}
                disabled={isRunning}
                aria-pressed={
                  focusState.length === n && focusState.phase === 'work'
                }
                onClick={() => onSetLength(n)}
              >
                {n} min
              </button>
            ))}
            <form
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onSubmit={(e) => {
                e.preventDefault()
                const v = Number(customMin)
                if (v >= 1 && v <= 180) {
                  onSetLength(v)
                  setCustomMin('')
                }
              }}
            >
              <input
                type="number"
                min="1"
                max="180"
                disabled={isRunning}
                placeholder="Minutes"
                aria-label="Custom minutes"
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value)}
                style={{ width: 68, textAlign: 'center', padding: '4px 6px' }}
              />
            </form>
          </div>
        )}

        <div className="actions">
          <button type="button" onClick={onStartPause} className="btn solid">
            {isCompleted ? (
              <>
                <Check />
                Done · Reset
              </>
            ) : isRunning ? (
              <>
                <Pause />
                Pause
              </>
            ) : (
              <>
                <Play />
                {isStopwatch
                  ? focusState.elapsed > 0
                    ? 'Resume'
                    : 'Start stopwatch'
                  : focusState.remaining === focusState.length * 60
                    ? `Start ${focusState.phase === 'break' ? 'break' : 'focus'}`
                    : 'Resume'}
              </>
            )}
          </button>

          {isStopwatch && focusState.elapsed >= 60 && !isRunning && (
            <button
              type="button"
              className="btn light"
              onClick={onLogStopwatch}
            >
              Log {Math.floor(focusState.elapsed / 60)}m
            </button>
          )}

          {isCompleted && focusState.cycles && (
            <button
              type="button"
              className="btn light"
              onClick={() =>
                onSwitchPhase(focusState.phase === 'work' ? 'break' : 'work')
              }
            >
              {focusState.phase === 'work' ? 'Start 5m break' : 'Start work'}
            </button>
          )}

          <IconButton className="outline" label="Reset timer" onClick={onReset}>
            <RotateCcw />
          </IconButton>
        </div>

        <small role="status">
          {isCompleted
            ? focusState.phase === 'break'
              ? 'Break complete.'
              : `Session complete (${focusState.completedDateKey}). Work minutes logged once.`
            : demo
              ? 'Sample session · Reloading resets this timer.'
              : 'Timer persists across views and reloads. Countdowns log to the local day of scheduled finish.'}
        </small>

        <div className="parking-box">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              if (!thought.trim()) return
              onAddParked(thought.trim())
              setThought('')
            }}
          >
            <input
              aria-label="Park a distraction"
              placeholder="Park a stray thought…"
              value={thought}
              onChange={(e) => setThought(e.target.value)}
            />
            <IconButton label="Park thought" type="submit">
              <Plus size={16} />
            </IconButton>
          </form>
          {focusState.parked.length > 0 && (
            <div className="parked-list">
              {focusState.parked.map((p) => (
                <div className="row line" key={p.id}>
                  <span>{p.text}</span>
                  <div className="controls">
                    <IconButton
                      label="Send to Tasks"
                      onClick={() => onParkedToTask(p)}
                    >
                      <CheckSquare size={14} />
                    </IconButton>
                    <IconButton
                      label="Send to Journal"
                      onClick={() => onParkedToJournal(p)}
                    >
                      <NotebookPen size={14} />
                    </IconButton>
                    <IconButton
                      label="Discard thought"
                      onClick={() => onRemoveParked(p.id)}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="scenery">
        <div className="row" style={{ gap: 8 }}>
          <SceneControl scene={scene} select={select} />
          {onTogglePause && (
            <MotionToggle paused={paused} onToggle={onTogglePause} />
          )}
        </div>
        <Sound showVolume />
      </div>
    </main>
  )
}
