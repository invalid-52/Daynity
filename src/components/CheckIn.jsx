import { useState, useMemo } from 'react'
import {
  Sunrise,
  MoonStar,
  Clock,
  Feather,
  Play,
  Scissors,
  Check,
  Smile,
} from 'lucide-react'
import { Dialog } from './Common'
import { dateKey, shift, uid } from '../model'

export function TwentyMinuteFit({ db, now, onStartFocus, onUpdateTasks }) {
  const [minutes, setMinutes] = useState(20)
  const [energy, setEnergy] = useState('low')
  const [context, setContext] = useState('any')
  const [skipCount, setSkipCount] = useState(0)
  const [editingEst, setEditingEst] = useState(null)
  const [breakingDown, setBreakingDown] = useState(null)
  const [stepTitle, setStepTitle] = useState('')

  const todayKey = dateKey(now)
  const candidates = useMemo(() => {
    const prioScore = { high: 30, medium: 20, low: 10 }
    return (db.tasks || [])
      .filter((t) => !t.done && !t.archived && (t.estimate || 20) <= minutes)
      .filter((t) => context === 'any' || t.context === context)
      .map((t) => {
        let score = prioScore[t.priority] || 15
        if (t.due === todayKey) score += 25
        else if (t.due && t.due < todayKey) score += 30
        if (t.energy === energy) score += 15
        else if (energy === 'low' && t.energy === 'high') score -= 12

        const reasons = []
        if (t.priority === 'high') reasons.push('high priority')
        if (t.due === todayKey) reasons.push('due today')
        else if (t.due && t.due < todayKey) reasons.push('overdue')
        if (t.energy === energy) reasons.push(`matches ${energy} energy`)
        reasons.push(`fits ${minutes} min`)
        return { task: t, score, reason: reasons.join(' · ') }
      })
      .sort((a, b) => b.score - a.score)
  }, [db.tasks, minutes, energy, context, todayKey])

  const picked = candidates.length
    ? candidates[skipCount % candidates.length]
    : null

  const largerTasks = (db.tasks || []).filter(
    (t) => !t.done && !t.archived && (t.estimate || 20) > minutes,
  )

  return (
    <article className="card fit-card">
      <div className="row">
        <h3>
          <Clock /> I have {minutes} minutes
        </h3>
      </div>

      <div className="fit-filters">
        <label>
          Minutes
          <select
            value={minutes}
            onChange={(e) => {
              setMinutes(Number(e.target.value))
              setSkipCount(0)
            }}
          >
            {[5, 10, 15, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Energy
          <select
            value={energy}
            onChange={(e) => {
              setEnergy(e.target.value)
              setSkipCount(0)
            }}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          Context
          <select
            value={context}
            onChange={(e) => {
              setContext(e.target.value)
              setSkipCount(0)
            }}
          >
            <option value="any">Anywhere</option>
            <option value="desk">Desk</option>
            <option value="outside">Outside</option>
            <option value="away">Away from home</option>
          </select>
        </label>
      </div>

      {picked ? (
        <div className="fit-result">
          <strong>
            {picked.task.title} · {picked.task.estimate} min
          </strong>
          <small className="muted">{picked.reason}</small>
          <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn solid"
              style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
              onClick={() =>
                onStartFocus(picked.task.estimate || minutes, picked.task.title)
              }
            >
              <Play size={14} /> Start focus
            </button>
            {candidates.length > 1 && (
              <button
                type="button"
                className="btn outline"
                style={{ minHeight: 38, padding: '0 12px', fontSize: 13 }}
                onClick={() => setSkipCount((c) => c + 1)}
              >
                Choose another
              </button>
            )}
            <button
              type="button"
              className="link"
              onClick={() => setEditingEst(picked.task)}
            >
              Edit estimate
            </button>
          </div>
        </div>
      ) : (
        <div className="fit-empty">
          <p className="muted" style={{ fontSize: 14 }}>
            No unfinished task fits {minutes} min
            {context !== 'any' ? ` (${context})` : ''}.
          </p>
          {largerTasks.length > 0 && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setBreakingDown(largerTasks[0])
                setStepTitle(`First ${minutes}m of: ${largerTasks[0].title}`)
              }}
            >
              <Scissors size={14} /> Break down "{largerTasks[0].title}" into a
              smaller step
            </button>
          )}
        </div>
      )}

      {editingEst && (
        <Dialog title="Edit estimate" close={() => setEditingEst(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const est = Number(e.target.elements.est.value)
              if (est >= 1 && est <= 480) {
                onUpdateTasks(
                  db.tasks.map((t) =>
                    t.id === editingEst.id ? { ...t, estimate: est } : t,
                  ),
                )
              }
              setEditingEst(null)
            }}
          >
            <label>
              Estimated minutes for "{editingEst.title}"
              <input
                name="est"
                type="number"
                min="1"
                max="480"
                defaultValue={editingEst.estimate}
                autoFocus
                required
              />
            </label>
            <button className="btn solid">Save estimate</button>
          </form>
        </Dialog>
      )}

      {breakingDown && (
        <Dialog title="Create smaller step" close={() => setBreakingDown(null)}>
          <p className="muted">
            Original task: {breakingDown.title} ({breakingDown.estimate}m). Add
            a smaller step that fits your {minutes}-minute window.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!stepTitle.trim()) return
              onUpdateTasks([
                ...db.tasks,
                {
                  id: uid(),
                  title: stepTitle.trim(),
                  estimate: minutes,
                  priority: breakingDown.priority,
                  due: todayKey,
                  energy,
                  context: breakingDown.context,
                  project: breakingDown.project,
                  subtasks: [],
                  done: false,
                  archived: false,
                  createdAt: todayKey,
                },
              ])
              setBreakingDown(null)
            }}
          >
            <label>
              Smaller step title
              <input
                value={stepTitle}
                onChange={(e) => setStepTitle(e.target.value)}
                autoFocus
                required
              />
            </label>
            <button className="btn solid">Add {minutes}m step</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

export function CheckInWidget({
  day,
  patch,
  onOpenMorning,
  onOpenEvening,
  onOpenLighter,
}) {
  const moodLabels = ['Calm', 'Steady', 'Tired', 'Focused', 'Stretched']
  const currentMood = day.mood || { label: '', energy: 'medium', note: '' }

  return (
    <article className="card checkin-card">
      <div className="row">
        <h3>
          <Smile /> Check-in
        </h3>
        <button type="button" className="link" onClick={onOpenLighter}>
          <Feather size={14} />{' '}
          {day.lighterMode?.active ? 'Lighter day on' : 'Take it easy'}
        </button>
      </div>

      {day.intention && (
        <p style={{ fontSize: 14 }}>
          <strong>Intention:</strong> {day.intention}
        </p>
      )}

      <div className="pills" style={{ flexWrap: 'wrap' }}>
        {moodLabels.map((lbl) => (
          <button
            key={lbl}
            type="button"
            aria-pressed={currentMood.label === lbl}
            onClick={() =>
              patch({
                mood: {
                  ...currentMood,
                  label: currentMood.label === lbl ? '' : lbl,
                },
              })
            }
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="row" style={{ gap: 8 }}>
        <button
          type="button"
          className="btn outline"
          style={{ minHeight: 38, padding: '0 12px', fontSize: 13, flex: 1 }}
          onClick={onOpenMorning}
        >
          <Sunrise size={15} /> Morning
        </button>
        <button
          type="button"
          className="btn outline"
          style={{ minHeight: 38, padding: '0 12px', fontSize: 13, flex: 1 }}
          onClick={onOpenEvening}
        >
          <MoonStar size={15} /> Evening
        </button>
      </div>
    </article>
  )
}

export function MorningCheckInDialog({ db, day, patch, close }) {
  const [intention, setIntention] = useState(day.intention || '')
  const [energy, setEnergy] = useState(day.morningEnergy || 'medium')
  const [priorities, setPriorities] = useState(day.priorities || [])
  const openTasks = (db.tasks || []).filter((t) => !t.done && !t.archived)

  function togglePrio(id) {
    if (priorities.includes(id)) {
      setPriorities(priorities.filter((x) => x !== id))
    } else if (priorities.length < 3) {
      setPriorities([...priorities, id])
    }
  }

  return (
    <Dialog title="Morning check-in" close={close}>
      <p className="muted">
        Set one intention and up to three priorities for today.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          patch({
            intention: intention.trim(),
            morningEnergy: energy,
            priorities,
          })
          close()
        }}
      >
        <label>
          Today’s intention
          <input
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder="Move slowly and finish one important thing"
            maxLength={140}
            autoFocus
          />
        </label>
        <label>
          Morning energy
          <select value={energy} onChange={(e) => setEnergy(e.target.value)}>
            <option value="low">Low — keep things gentle</option>
            <option value="medium">Medium — steady pace</option>
            <option value="high">High — ready for deep work</option>
          </select>
        </label>
        {openTasks.length > 0 && (
          <div>
            <small className="muted">
              Choose up to 3 priorities ({priorities.length}/3)
            </small>
            <div className="habitlist" style={{ marginTop: 6 }}>
              {openTasks.slice(0, 8).map((t) => (
                <label className="check" key={t.id}>
                  <input
                    type="checkbox"
                    checked={priorities.includes(t.id)}
                    onChange={() => togglePrio(t.id)}
                  />
                  <span>{t.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        <div className="row">
          <button type="button" className="link" onClick={close}>
            Skip for now
          </button>
          <button className="btn solid">Save morning plan</button>
        </div>
      </form>
    </Dialog>
  )
}

export function EveningReviewDialog({
  db,
  day,
  now,
  patch,
  onUpdateTasks,
  close,
}) {
  const [reflection, setReflection] = useState(day.eveningReflection || '')
  const [noteToTomorrow, setNoteToTomorrow] = useState(day.noteToTomorrow || '')
  const [actions, setActions] = useState({})
  const tomorrowKey = dateKey(shift(now, 1))
  const unfinished = (db.tasks || []).filter((t) => !t.done && !t.archived)

  function setTaskAction(id, act) {
    setActions((prev) => ({ ...prev, [id]: act }))
  }

  function submit(e) {
    e.preventDefault()
    patch({
      eveningReflection: reflection.trim(),
      eveningDone: true,
      noteToTomorrow: noteToTomorrow.trim(),
      noteAcked: false,
    })
    if (Object.keys(actions).length) {
      onUpdateTasks(
        (db.tasks || []).map((t) => {
          const act = actions[t.id]
          if (!act || act === 'keep') return t
          if (act === 'done') return { ...t, done: true }
          if (act === 'tomorrow') return { ...t, due: tomorrowKey }
          if (act === 'archive') return { ...t, archived: true }
          return t
        }),
      )
    }
    close()
  }

  const habitsDone = day.habits.filter((h) => h.done).length

  return (
    <Dialog title="Evening review" close={close}>
      <div className="review-summary-box">
        <span>
          <strong>
            {habitsDone}/{day.habits.length}
          </strong>{' '}
          habits
        </span>
        <span>
          <strong>{day.water}</strong> water
        </span>
        <span>
          <strong>{day.focus || 0}m</strong> focus
        </span>
        <span>
          <strong>{day.steps ?? '—'}</strong> steps
        </span>
      </div>
      <form onSubmit={submit}>
        <label>
          What made today easier?
          <input
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="A short walk after lunch..."
            maxLength={240}
            autoFocus
          />
        </label>
        <label>
          Note to tomorrow (appears beneath tomorrow’s greeting until
          acknowledged)
          <input
            value={noteToTomorrow}
            onChange={(e) => setNoteToTomorrow(e.target.value)}
            placeholder="Start with the 10-minute review"
            maxLength={180}
          />
        </label>
        {unfinished.length > 0 && (
          <div>
            <small className="muted">
              Unfinished tasks — preview tomorrow:
            </small>
            <div className="habitlist" style={{ marginTop: 6 }}>
              {unfinished.slice(0, 6).map((t) => (
                <div className="row line" key={t.id}>
                  <span style={{ fontSize: 14 }}>{t.title}</span>
                  <select
                    aria-label={`Action for ${t.title}`}
                    value={actions[t.id] || 'keep'}
                    onChange={(e) => setTaskAction(t.id, e.target.value)}
                  >
                    <option value="keep">Keep</option>
                    <option value="done">Mark done</option>
                    <option value="tomorrow">Move to tomorrow</option>
                    <option value="archive">Release / archive</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
        <button className="btn solid">
          <Check size={16} /> Close today
        </button>
      </form>
    </Dialog>
  )
}

export function LighterDayDialog({ db, day, patch, close }) {
  const [essentialTaskId, setEssentialTaskId] = useState(
    day.lighterMode?.essentialTaskId || '',
  )
  const [smallerHabits, setSmallerHabits] = useState(
    day.lighterMode?.smallerHabits || {},
  )
  const openTasks = (db.tasks || []).filter((t) => !t.done && !t.archived)

  return (
    <Dialog title="Take it easy today" close={close}>
      <p className="muted">
        Choose one essential task and gentler versions of your habits for today
        only. Your normal layout and targets automatically return tomorrow.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          patch({
            lighterMode: {
              active: true,
              essentialTaskId,
              smallerHabits,
            },
          })
          close()
        }}
      >
        <label>
          One essential task
          <select
            value={essentialTaskId}
            onChange={(e) => setEssentialTaskId(e.target.value)}
          >
            <option value="">None — rest is enough</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>

        <div>
          <small className="muted">Smaller habit versions for today</small>
          {day.habits.map((h) => (
            <label key={h.id} style={{ marginTop: 8 }}>
              {h.label}
              <input
                value={smallerHabits[h.id] || ''}
                onChange={(e) =>
                  setSmallerHabits((prev) => ({
                    ...prev,
                    [h.id]: e.target.value,
                  }))
                }
                placeholder={`Gentler version of "${h.label}" (e.g. 2 pages)`}
              />
            </label>
          ))}
        </div>

        <div className="row">
          {day.lighterMode?.active && (
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                patch({ lighterMode: null })
                close()
              }}
            >
              Restore normal day
            </button>
          )}
          <button className="btn solid">Confirm lighter day</button>
        </div>
      </form>
    </Dialog>
  )
}
