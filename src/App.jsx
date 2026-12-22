import { useState, useEffect, useRef } from 'react'
import {
  Sun,
  ChartNoAxesCombined,
  Timer,
  Plus,
  SlidersHorizontal,
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react'
import { Landing } from './components/Landing'
import { Welcome } from './components/Welcome'
import { Brand, Dialog, Footer } from './components/Common'
import { Today } from './components/Widgets'
import { QuickLog } from './components/QuickLog'
import { Customize } from './components/Customize'
import { Insights } from './components/Insights'
import { Focus } from './components/Focus'
import {
  load,
  example,
  dateKey,
  dayFor,
  updateDay,
  STORAGE,
  uid,
  validate,
  upgradeV1toV2,
} from './model'
import {
  FOCUS_STORAGE,
  createFocusState,
  evaluateFocusTick,
  loadFocusState,
  markSessionCompletedOnce,
  pauseFocus,
  resetFocus,
  saveFocusState,
  startFocus,
} from './focusTimer'
import { scheduledSceneForNow } from './personalize'
import './styles.css'

const init = load()
const pages = [
  ['today', 'Today', Sun],
  ['insights', 'Insights', ChartNoAxesCombined],
  ['focus', 'Focus', Timer],
]

function getRoute() {
  const [first, ...rest] = location.hash.slice(1).split('/')
  const demo = first === 'demo'
  const [route, initial] = demo ? rest : [first, ...rest]
  return {
    demo,
    page: pages.some((p) => p[0] === route) ? route : 'home',
    initial,
    anchor: route,
  }
}

export default function App() {
  const [now, tick] = useState(() => new Date())
  const [route, routeTo] = useState(() => {
    if (!location.hash && init.db.profile.openTodayDirectly) {
      location.hash = '#today'
    }
    return getRoute()
  })
  const [mine, setMine] = useState(init.db)
  const [sample, setSample] = useState(() =>
    example(new Date(), init.db.profile.scene),
  )
  const [editing, edit] = useState(false)
  const [widgetTarget, setWidgetTarget] = useState('')
  const [quick, openQuick] = useState(false)
  const [undoSnapshot, setUndoSnapshot] = useState(null)
  const [tourStep, setTourStep] = useState(-1)
  const [manualSceneOverride, setManualSceneOverride] = useState(false)
  const [issue, setIssue] = useState(
    init.blocked
      ? 'Storage is unavailable or unreadable. Changes are temporary. Your previous data is untouched.'
      : '',
  )

  // Lifted Focus Timer state (personal persisted; demo in-memory)
  const [mineFocus, setMineFocus] = useState(() => loadFocusState())
  const [sampleFocus, setSampleFocus] = useState(() => createFocusState(25, ''))

  const lastWrite = useRef(init.db)
  const lastFocus = useRef(mineFocus)
  const { demo, page, initial, anchor } = route
  const db = demo ? sample : mine
  const save = demo ? setSample : setMine
  const focusState = demo ? sampleFocus : mineFocus
  const setFocusState = demo ? setSampleFocus : setMineFocus

  const scheduled =
    !manualSceneOverride && scheduledSceneForNow(db.profile, now)
  const scene = scheduled || db.profile.scene
  const { quiet, pauseDecorations, appearance, textScale } = db.profile
  const link = (path) => '#' + (demo ? 'demo/' : '') + path
  const key = dateKey(now)
  const returning = Object.keys(mine.days || {}).length > 0

  useEffect(() => {
    if (!widgetTarget || page !== 'today' || editing) return
    if (db.profile.hidden.includes(widgetTarget)) {
      edit(true)
      return
    }
    const index = db.profile.order
      .filter((w) => !db.profile.hidden.includes(w))
      .indexOf(widgetTarget)
    const card = document.querySelector('.widgets')?.children[index]
    if (card) {
      card.tabIndex = -1
      card.focus({ preventScroll: true })
      card.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    setWidgetTarget('')
  }, [widgetTarget, page, editing, db.profile])

  // Keyboard shortcut Ctrl/Cmd + K
  useEffect(() => {
    function handle(e) {
      if (
        ['today', 'insights', 'focus'].includes(page) &&
        !editing &&
        !document.querySelector('dialog[open]') &&
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault()
        openQuick(true)
      }
    }
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  }, [page, editing])

  // Clock, hash routing, focus/visibility sync, cross-tab storage sync
  useEffect(() => {
    const go = () => {
      edit(false)
      openQuick(false)
      setUndoSnapshot(null)
      setManualSceneOverride(false)
      routeTo(getRoute())
      tick(new Date())
    }
    const sync = () => tick(new Date())
    const onStorage = (e) => {
      if (e.key === FOCUS_STORAGE && e.newValue) {
        lastFocus.current = loadFocusState()
        setMineFocus(lastFocus.current)
      }
      if (e.key === STORAGE && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue)
          if (validate(parsed)) {
            const upgraded = upgradeV1toV2(parsed)
            lastWrite.current = upgraded
            setMine(upgraded)
          }
        } catch {
          // Ignore invalid external write
        }
      }
    }
    window.addEventListener('hashchange', go)
    window.addEventListener('focus', sync)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', sync)
    const timer = setInterval(sync, 1000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', go)
      window.removeEventListener('focus', sync)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  // Evaluate focus timer tick on every clock update (handles sleep & midnight)
  useEffect(() => {
    if (focusState.status !== 'running') return
    const { next, justCompleted } = evaluateFocusTick(focusState, now.getTime())
    if (
      next.remaining !== focusState.remaining ||
      next.elapsed !== focusState.elapsed ||
      next.status !== focusState.status
    ) {
      setFocusState(next)
    }
    if (justCompleted && justCompleted.minutes > 0) {
      if (markSessionCompletedOnce(justCompleted.sessionId, demo)) {
        save((prev) =>
          updateDay(prev, justCompleted.dateKey, {
            focus:
              (dayFor(prev, justCompleted.dateKey).focus || 0) +
              justCompleted.minutes,
          }),
        )
      }
    }
  }, [now, focusState, demo])

  // Persist personal focus state
  useEffect(() => {
    const prev = lastFocus.current
    lastFocus.current = mineFocus
    // Timestamps reconstruct running timers without a storage write every second.
    if (
      prev === mineFocus ||
      (mineFocus.status === 'running' &&
        prev.status === 'running' &&
        prev.targetAt === mineFocus.targetAt &&
        prev.startedAt === mineFocus.startedAt &&
        prev.task === mineFocus.task &&
        prev.parked === mineFocus.parked &&
        prev.cycles === mineFocus.cycles)
    )
      return
    saveFocusState(mineFocus, false)
  }, [mineFocus])

  // Page title & scroll
  useEffect(() => {
    document.title =
      'Daynity — ' +
      (page === 'home'
        ? 'Life, One Day at a Time'
        : page[0].toUpperCase() + page.slice(1))
    if (page === 'home' && ['inside', 'scenes', 'faq'].includes(anchor))
      document
        .getElementById(anchor)
        ?.scrollIntoView({ behavior: quiet ? 'instant' : 'auto' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    if (page === 'home') setSample(example(new Date(), mine.profile.scene))
  }, [route])

  // Persist personal dashboard state
  useEffect(() => {
    if (lastWrite.current === mine || init.blocked) return
    try {
      localStorage.setItem(STORAGE, JSON.stringify(mine))
      lastWrite.current = mine
      setIssue('')
    } catch {
      setIssue(
        'Browser storage is full or unavailable. Export a backup before leaving.',
      )
    }
  }, [mine])

  function select(nextScene) {
    setManualSceneOverride(true)
    const change = (prev) => ({
      ...prev,
      profile: { ...prev.profile, scene: nextScene },
    })
    save(change)
    if (page === 'home') setSample(change)
  }

  function patch(values) {
    const today = dateKey(new Date())
    save((prev) => updateDay(prev, today, values))
  }

  function applyQuickEntries(entries) {
    let next = db
    for (const item of entries) {
      if (item.kind === 'day' && item.patch) {
        next = updateDay(next, item.dateKey, item.patch)
      } else if (item.kind === 'expense' && item.expense) {
        const d = dayFor(next, item.dateKey)
        next = updateDay(next, item.dateKey, {
          expenses: [...(d.expenses || []), item.expense],
        })
      } else if (item.kind === 'habit' && item.habitId) {
        const d = dayFor(next, item.dateKey)
        next = updateDay(next, item.dateKey, {
          habits: d.habits.map((h) =>
            h.id === item.habitId ? { ...h, done: true, skipped: false } : h,
          ),
        })
      } else if (item.kind === 'task' && item.task) {
        next = { ...next, tasks: [...(next.tasks || []), item.task] }
      }
    }
    setUndoSnapshot({ before: db, after: next })
    save(next)
  }

  function prepareFocus(minutes, task = '') {
    setFocusState({
      ...createFocusState(minutes, task),
      status: 'idle',
    })
    location.hash = link('focus')
  }

  function toggleFocusRun() {
    if (focusState.status === 'completed') {
      setFocusState(resetFocus(focusState, focusState.length, focusState.phase))
    } else if (focusState.status === 'running') {
      setFocusState(pauseFocus(focusState, Date.now()))
    } else {
      setFocusState(startFocus(focusState, Date.now()))
    }
  }

  const dashboard = ['today', 'insights'].includes(page)
  const askForName =
    dashboard &&
    !demo &&
    !mine.profile.name.trim() &&
    !mine.profile.namePromptDone
  const pad = (n) => String(n).padStart(2, '0')
  const focusActiveOutside =
    page !== 'focus' &&
    (focusState.status === 'running' || focusState.status === 'paused')
  const focusSecs =
    focusState.mode === 'stopwatch' ? focusState.elapsed : focusState.remaining

  const resolvedAppearance =
    appearance === 'system'
      ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : appearance || 'scene'

  const tourSteps = [
    {
      title: 'Welcome to the Daynity sample',
      body: 'This guided tour runs in an isolated sample for Mira. Your personal records are untouched.',
    },
    {
      title: 'Today & Quick log (Ctrl/Cmd + K)',
      body: 'Tap habits or water directly, or use Quick log for entries like "water 2", "steps +500" or "spent ₹150 on lunch #food".',
    },
    {
      title: 'Personalize in your own words',
      body: 'Open Customize → Set the mood to describe your ideal layout, or try Week in bloom and Insights.',
    },
  ]

  return (
    <div
      className={
        'app ' +
        (quiet ? 'quiet ' : '') +
        (textScale === 'large' ? 'text-large ' : '')
      }
      data-scene={scene}
      data-appearance={resolvedAppearance}
    >
      {issue && !demo && (
        <div className="notice" role="alert">
          {issue}
        </div>
      )}
      {demo && (
        <div className="notice">
          Sample data <span>· Changes are temporary</span>
          <a href="#today">
            Start my day <ArrowRight size={15} />
          </a>
        </div>
      )}
      {undoSnapshot?.after === db && (
        <div className="notice" role="status">
          Quick log saved.
          <button
            type="button"
            className="link"
            style={{ color: 'inherit', textDecoration: 'underline' }}
            onClick={() => {
              save(undoSnapshot.before)
              setUndoSnapshot(null)
            }}
          >
            <RotateCcw size={13} /> Undo
          </button>
          <button
            type="button"
            className="link"
            style={{ color: 'inherit' }}
            onClick={() => setUndoSnapshot(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {page === 'home' && (
        <Landing
          scene={scene}
          select={select}
          returning={returning}
          paused={quiet || pauseDecorations}
          onTogglePause={() =>
            save((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                pauseDecorations: !prev.profile.pauseDecorations,
              },
            }))
          }
          onStartTour={() => {
            location.hash = '#demo/today'
            setTourStep(0)
          }}
        />
      )}

      {dashboard && (
        <header className="topbar wrap dashnav">
          <Brand />
          <nav>
            {pages.map(([path, label, I]) => (
              <a
                key={path}
                href={link(path)}
                aria-current={page === path ? 'page' : undefined}
              >
                <I />
                {label}
              </a>
            ))}
          </nav>
          <div className="navtools">
            {focusActiveOutside && (
              <a
                href={link('focus')}
                className="btn outline focus-pill"
                aria-label="Resume focus session"
              >
                {focusState.status === 'running' ? (
                  <Pause size={14} />
                ) : (
                  <Play size={14} />
                )}
                <span>
                  {pad(Math.floor(focusSecs / 60))}:{pad(focusSecs % 60)}
                </span>
              </a>
            )}
            {page === 'today' && (
              <button
                type="button"
                className="btn solid quick"
                aria-label="Quick log"
                title="Quick log (Ctrl / Cmd + K)"
                onClick={() => openQuick(true)}
              >
                <Plus />
                <span>Quick log</span>
              </button>
            )}
            <button
              type="button"
              className="btn outline"
              onClick={() => edit(true)}
            >
              <SlidersHorizontal />
              Customize
            </button>
          </div>
        </header>
      )}

      {page === 'today' && (
        <Today
          key={String(demo)}
          scene={scene}
          db={db}
          now={now}
          link={link}
          patch={patch}
          settings={() => edit(true)}
          onUpdateDb={save}
          onStartFocus={prepareFocus}
          focusState={focusState}
          onToggleFocus={toggleFocusRun}
        />
      )}

      {page === 'insights' && (
        <Insights
          link={link}
          scene={scene}
          key={String(demo) + initial + key}
          db={db}
          now={now}
          initial={initial}
          onUpdateDb={save}
        />
      )}

      {page === 'focus' && (
        <Focus
          key={String(demo)}
          demo={demo}
          scene={scene}
          select={select}
          link={link}
          minutes={dayFor(db, key).focus}
          focusState={focusState}
          onStartPause={toggleFocusRun}
          onReset={() => setFocusState((s) => resetFocus(s, s.length, s.phase))}
          onChangeMode={(mode) =>
            setFocusState((s) => ({
              ...resetFocus(s, s.length, 'work'),
              mode,
            }))
          }
          onSetLength={(n) => setFocusState((s) => resetFocus(s, n, s.phase))}
          onSetTask={(task) => setFocusState((s) => ({ ...s, task }))}
          onToggleCycles={() =>
            setFocusState((s) => ({ ...s, cycles: !s.cycles }))
          }
          onSwitchPhase={(phase) =>
            setFocusState((s) =>
              startFocus(
                resetFocus(s, phase === 'break' ? s.breakLength : 25, phase),
                Date.now(),
              ),
            )
          }
          onAddParked={(text) =>
            setFocusState((s) => ({
              ...s,
              parked: [...s.parked, { id: uid(), text }],
            }))
          }
          onRemoveParked={(id) =>
            setFocusState((s) => ({
              ...s,
              parked: s.parked.filter((x) => x.id !== id),
            }))
          }
          onParkedToTask={(p) => {
            save((prev) => ({
              ...prev,
              tasks: [
                ...(prev.tasks || []),
                {
                  id: uid(),
                  title: p.text,
                  estimate: 15,
                  priority: 'medium',
                  due: key,
                  energy: 'medium',
                  context: 'desk',
                  project: '',
                  subtasks: [],
                  done: false,
                  archived: false,
                  createdAt: key,
                },
              ],
            }))
            setFocusState((s) => ({
              ...s,
              parked: s.parked.filter((x) => x.id !== p.id),
            }))
          }}
          onParkedToJournal={(p) => {
            const d = dayFor(db, key)
            const note = [d.note, p.text].filter(Boolean).join('\n')
            if (note.length > 2400) {
              alert(
                'The journal has a 2,400 character limit. Your thought is still parked.',
              )
              return
            }
            patch({ note })
            setFocusState((s) => ({
              ...s,
              parked: s.parked.filter((x) => x.id !== p.id),
            }))
          }}
          onLogStopwatch={() => {
            const mins = Math.floor(focusState.elapsed / 60)
            if (mins > 0) {
              patch({ focus: (dayFor(db, key).focus || 0) + mins })
              setFocusState((s) => resetFocus(s, s.length, 'work'))
            }
          }}
          paused={quiet || pauseDecorations}
          onTogglePause={() =>
            save((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                pauseDecorations: !prev.profile.pauseDecorations,
              },
            }))
          }
        />
      )}

      {(dashboard || page === 'focus') && <Footer />}

      {askForName && (
        <Welcome
          scene={scene}
          onContinue={(name) => {
            setMine((prev) => ({
              ...prev,
              profile: { ...prev.profile, name, namePromptDone: true },
            }))
          }}
        />
      )}

      {quick && (
        <QuickLog
          link={link}
          db={db}
          now={now}
          onApplyEntries={applyQuickEntries}
          onPrepareFocus={prepareFocus}
          onOpenCustomize={() => edit(true)}
          onFindWidget={(widget) => {
            setWidgetTarget(widget)
            location.hash = link('today')
          }}
          onJumpDate={(k) => {
            location.hash = link('insights') + '/' + k
          }}
          close={() => openQuick(false)}
        />
      )}

      {editing && (
        <Customize
          db={db}
          demo={demo}
          findWidget={widgetTarget}
          save={save}
          close={() => {
            setManualSceneOverride(false)
            setWidgetTarget('')
            edit(false)
          }}
          onStartTour={() => {
            location.hash = '#demo/today'
            setTourStep(0)
          }}
        />
      )}

      {tourStep >= 0 && tourStep < tourSteps.length && (
        <Dialog
          title={`Guided tour (${tourStep + 1}/${tourSteps.length})`}
          close={() => setTourStep(-1)}
        >
          <h3>{tourSteps[tourStep].title}</h3>
          <p className="muted">{tourSteps[tourStep].body}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="link"
              onClick={() => setTourStep(-1)}
            >
              Skip tour
            </button>
            <button
              type="button"
              className="btn solid"
              onClick={() =>
                setTourStep((s) => (s + 1 < tourSteps.length ? s + 1 : -1))
              }
            >
              {tourStep + 1 < tourSteps.length ? 'Next' : 'Finish'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
