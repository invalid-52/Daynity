import { useState, useMemo } from 'react'
import {
  CheckSquare,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Play,
  AlertTriangle,
  ListOrdered,
  GraduationCap,
} from 'lucide-react'
import { Dialog, IconButton } from './Common'
import { dateKey, shift, uid } from '../model'

const STUDENT_TEMPLATE = {
  id: 'tpl-student',
  name: 'Exam revision block',
  days: [1, 2, 3, 4, 5],
  steps: [
    {
      id: 'st1',
      title: 'Review syllabus & weak topics',
      smallerTitle: 'Pick 1 topic to skim',
      targetType: 'duration',
      targetValue: 10,
    },
    {
      id: 'st2',
      title: 'Active recall practice set',
      smallerTitle: '5 flashcards',
      targetType: 'duration',
      targetValue: 25,
    },
    {
      id: 'st3',
      title: 'Log exam review interval',
      smallerTitle: 'Quick checkmark',
      targetType: 'yesno',
      targetValue: 1,
    },
  ],
}

function toMins(hhmm) {
  const [h, m] = String(hhmm || '09:00')
    .split(':')
    .map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function TasksTimelineWidget({
  db,
  now,
  onUpdateTasks,
  onUpdateDayKey,
  onStartFocus,
}) {
  const [tab, setTab] = useState('inbox') // 'inbox' | 'timeline'
  const [planDate, setPlanDate] = useState(dateKey(now))
  const [addingTask, setAddingTask] = useState(false)
  const [addingBlock, setAddingBlock] = useState(false)
  const [quickTitle, setQuickTitle] = useState('')

  const todayKey = dateKey(now)
  const tomorrowKey = dateKey(shift(now, 1))
  const openTasks = (db.tasks || []).filter((t) => !t.done && !t.archived)
  const doneTasks = (db.tasks || []).filter((t) => t.done && !t.archived)

  const timeline = db.days[planDate]?.timeline || []
  const dayStartM = toMins(db.profile.dayStart || '07:00')
  const dayEndM = toMins(db.profile.dayEnd || '22:00')
  const availableMinutes = Math.max(0, dayEndM - dayStartM)

  const { allocatedMinutes, overlaps } = useMemo(() => {
    let alloc = 0
    const ov = new Set()
    const sorted = timeline
      .map((item) => ({
        ...item,
        s: toMins(item.start),
        e: toMins(item.end),
      }))
      .sort((a, b) => a.s - b.s)

    let latestEnd = null
    for (let i = 0; i < sorted.length; i++) {
      alloc += Math.max(0, sorted[i].e - sorted[i].s)
      if (latestEnd && sorted[i].s < latestEnd.e) {
        ov.add(sorted[i].id)
        ov.add(latestEnd.id)
      }
      if (!latestEnd || sorted[i].e > latestEnd.e) latestEnd = sorted[i]
    }
    return { allocatedMinutes: alloc, overlaps: ov }
  }, [timeline])

  function addSimpleTask(e) {
    e.preventDefault()
    if (!quickTitle.trim()) return
    onUpdateTasks([
      ...(db.tasks || []),
      {
        id: uid(),
        title: quickTitle.trim(),
        estimate: 20,
        priority: 'medium',
        due: todayKey,
        energy: 'medium',
        context: 'desk',
        project: '',
        subtasks: [],
        done: false,
        archived: false,
        createdAt: todayKey,
      },
    ])
    setQuickTitle('')
  }

  function moveTimeline(i, by) {
    const next = [...timeline]
    next.splice(i + by, 0, ...next.splice(i, 1))
    onUpdateDayKey(planDate, { timeline: next })
  }

  return (
    <article className="card planner-card">
      <div className="row">
        <h3>
          <CheckSquare /> Tasks & Timeline
        </h3>
        <div className="pills">
          <button
            type="button"
            aria-pressed={tab === 'inbox'}
            onClick={() => setTab('inbox')}
          >
            Inbox ({openTasks.length})
          </button>
          <button
            type="button"
            aria-pressed={tab === 'timeline'}
            onClick={() => setTab('timeline')}
          >
            Timeline
          </button>
        </div>
      </div>

      {tab === 'inbox' ? (
        <>
          <form className="row" onSubmit={addSimpleTask} style={{ gap: 6 }}>
            <input
              aria-label="Quick add task"
              placeholder="Add a task..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
            />
            <IconButton label="Add task" type="submit">
              <Plus />
            </IconButton>
            <button
              type="button"
              className="link"
              onClick={() => setAddingTask(true)}
            >
              Details
            </button>
          </form>

          <div className="habitlist">
            {openTasks.map((t) => (
              <div className="row line" key={t.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={t.done}
                  onClick={() =>
                    onUpdateTasks(
                      db.tasks.map((x) =>
                        x.id === t.id ? { ...x, done: !x.done } : x,
                      ),
                    )
                  }
                >
                  <i />
                  <span>
                    {t.title}{' '}
                    <small className="muted">
                      · {t.estimate}m · {t.priority}
                    </small>
                  </span>
                </button>
                <div className="controls">
                  <IconButton
                    label={`Focus on ${t.title}`}
                    onClick={() => onStartFocus(t.estimate || 25, t.title)}
                  >
                    <Play size={14} />
                  </IconButton>
                  <IconButton
                    label={`Delete ${t.title}`}
                    onClick={() =>
                      onUpdateTasks(db.tasks.filter((x) => x.id !== t.id))
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
            ))}
            {doneTasks.slice(0, 3).map((t) => (
              <div className="row line" key={t.id} style={{ opacity: 0.65 }}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={true}
                  onClick={() =>
                    onUpdateTasks(
                      db.tasks.map((x) =>
                        x.id === t.id ? { ...x, done: false } : x,
                      ),
                    )
                  }
                >
                  <i />
                  <span style={{ textDecoration: 'line-through' }}>
                    {t.title}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            <div className="pills">
              <button
                type="button"
                aria-pressed={planDate === todayKey}
                onClick={() => setPlanDate(todayKey)}
              >
                Today
              </button>
              <button
                type="button"
                aria-pressed={planDate === tomorrowKey}
                onClick={() => setPlanDate(tomorrowKey)}
              >
                Tomorrow
              </button>
            </div>
            <input
              type="date"
              aria-label="Timeline date"
              value={planDate}
              onChange={(e) => e.target.value && setPlanDate(e.target.value)}
            />
            <IconButton
              label="Add timeline block"
              onClick={() => setAddingBlock(true)}
            >
              <Plus />
            </IconButton>
          </div>

          <small className="muted">
            {allocatedMinutes}m allocated of {availableMinutes}m available
            {allocatedMinutes > availableMinutes && (
              <span style={{ color: '#c0392b', marginLeft: 6 }}>
                <AlertTriangle size={13} /> Schedule exceeds day hours
              </span>
            )}
          </small>

          <div className="habitlist">
            {!timeline.length && (
              <p className="muted" style={{ fontSize: 13 }}>
                No blocks scheduled for {planDate}.
              </p>
            )}
            {timeline.map((item, i) => (
              <div
                className={
                  'row line ' + (overlaps.has(item.id) ? 'overlap-warn' : '')
                }
                key={item.id}
              >
                <span style={{ fontSize: 13 }}>
                  <b>
                    {item.start}–{item.end}
                  </b>{' '}
                  {item.title} <small className="tag">{item.kind}</small>
                  {overlaps.has(item.id) && (
                    <small style={{ color: '#c0392b' }}> · Overlap</small>
                  )}
                </span>
                <div className="controls">
                  <IconButton
                    label={`Move ${item.title} up`}
                    disabled={i === 0}
                    onClick={() => moveTimeline(i, -1)}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    label={`Move ${item.title} down`}
                    disabled={i === timeline.length - 1}
                    onClick={() => moveTimeline(i, 1)}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <IconButton
                    label={`Remove ${item.title}`}
                    onClick={() =>
                      onUpdateDayKey(planDate, {
                        timeline: timeline.filter((x) => x.id !== item.id),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {addingTask && (
        <Dialog title="Add task" close={() => setAddingTask(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const title = f.get('title').trim()
              if (!title) return
              onUpdateTasks([
                ...(db.tasks || []),
                {
                  id: uid(),
                  title,
                  estimate: Number(f.get('estimate')) || 20,
                  priority: f.get('priority'),
                  due: f.get('due') || todayKey,
                  energy: f.get('energy'),
                  context: f.get('context'),
                  project: f.get('project').trim(),
                  subtasks: [],
                  done: false,
                  archived: false,
                  createdAt: todayKey,
                },
              ])
              setAddingTask(false)
            }}
          >
            <label>
              Task title
              <input
                name="title"
                required
                autoFocus
                placeholder="Revise arrays"
              />
            </label>
            <div className="fieldpair">
              <label>
                Estimate (min)
                <input
                  name="estimate"
                  type="number"
                  min="1"
                  max="480"
                  defaultValue="25"
                />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue="medium">
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
            </div>
            <div className="fieldpair">
              <label>
                Due date
                <input name="due" type="date" defaultValue={todayKey} />
              </label>
              <label>
                Energy
                <select name="energy" defaultValue="medium">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>
            <div className="fieldpair">
              <label>
                Context
                <select name="context" defaultValue="desk">
                  <option value="desk">Desk</option>
                  <option value="outside">Outside</option>
                  <option value="away">Away from home</option>
                </select>
              </label>
              <label>
                Project (optional)
                <input name="project" placeholder="Study" />
              </label>
            </div>
            <button className="btn solid">Save task</button>
          </form>
        </Dialog>
      )}

      {addingBlock && (
        <Dialog title="Add timeline block" close={() => setAddingBlock(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const start = f.get('start')
              const end = f.get('end')
              if (toMins(end) <= toMins(start)) {
                alert('Choose an end time after the start.')
                return
              }
              onUpdateDayKey(planDate, {
                timeline: [
                  ...timeline,
                  {
                    id: uid(),
                    title: f.get('title').trim(),
                    start,
                    end,
                    kind: f.get('kind'),
                    done: false,
                  },
                ],
              })
              setAddingBlock(false)
            }}
          >
            <label>
              Title
              <input
                name="title"
                required
                autoFocus
                placeholder="Lecture / Deep work"
              />
            </label>
            <div className="fieldpair">
              <label>
                Start
                <input name="start" type="time" required defaultValue="09:00" />
              </label>
              <label>
                End
                <input name="end" type="time" required defaultValue="10:00" />
              </label>
            </div>
            <label>
              Type
              <select name="kind" defaultValue="fixed">
                <option value="fixed">Fixed commitment</option>
                <option value="flex">Flexible task</option>
                <option value="break">Intentional break</option>
              </select>
            </label>
            <button className="btn solid">Add to timeline</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

export function RoutinesWidget({
  db,
  day,
  patch,
  onUpdateRoutines,
  onStartFocus,
}) {
  const [adding, setAdding] = useState(false)
  const routines = db.routines || []
  const lighter = day.lighterMode?.active
  const checks = day.routineChecks || {}

  function toggleStep(rId, sId) {
    const cur = checks[rId] || []
    const next = cur.includes(sId)
      ? cur.filter((x) => x !== sId)
      : [...cur, sId]
    patch({ routineChecks: { ...checks, [rId]: next } })
  }

  return (
    <article className="card routines-card">
      <div className="row">
        <h3>
          <ListOrdered /> Routines
        </h3>
        <div className="controls">
          {!routines.some((r) => r.id === STUDENT_TEMPLATE.id) && (
            <button
              type="button"
              className="link"
              onClick={() => onUpdateRoutines([...routines, STUDENT_TEMPLATE])}
            >
              <GraduationCap size={14} /> Student template
            </button>
          )}
          <IconButton label="Add routine" onClick={() => setAdding(true)}>
            <Plus />
          </IconButton>
        </div>
      </div>

      {!routines.length && (
        <p className="muted" style={{ fontSize: 14 }}>
          Create an ordered routine or try the Student revision template.
        </p>
      )}

      {routines.map((r) => {
        const doneList = checks[r.id] || []
        return (
          <div key={r.id} className="routine-block">
            <div className="row">
              <strong>{r.name}</strong>
              <small className="tag">
                {doneList.length}/{r.steps.length}
              </small>
            </div>
            <div className="habitlist">
              {r.steps.map((s) => {
                const isDone = doneList.includes(s.id)
                const label =
                  lighter && s.smallerTitle ? s.smallerTitle : s.title
                return (
                  <div className="row line" key={s.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isDone}
                      onClick={() => toggleStep(r.id, s.id)}
                    >
                      <i />
                      <span
                        style={{
                          textDecoration: isDone ? 'line-through' : 'none',
                        }}
                      >
                        {label}
                      </span>
                    </button>
                    {s.targetType === 'duration' && (
                      <IconButton
                        label={`Start ${s.targetValue}m timer for ${s.title}`}
                        onClick={() => onStartFocus(s.targetValue, s.title)}
                      >
                        <Play size={14} />
                      </IconButton>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {adding && (
        <Dialog title="New routine" close={() => setAdding(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const name = f.get('name').trim()
              const stepsRaw = f
                .get('steps')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
              if (!name || !stepsRaw.length) return
              onUpdateRoutines([
                ...routines,
                {
                  id: uid(),
                  name,
                  days: [0, 1, 2, 3, 4, 5, 6],
                  steps: stepsRaw.map((t) => ({
                    id: uid(),
                    title: t,
                    smallerTitle: '',
                    targetType: 'yesno',
                    targetValue: 1,
                  })),
                },
              ])
              setAdding(false)
            }}
          >
            <label>
              Routine name
              <input
                name="name"
                required
                autoFocus
                placeholder="Evening wind-down"
              />
            </label>
            <label>
              Ordered steps (one per line)
              <textarea
                name="steps"
                rows={4}
                required
                placeholder={
                  'Clear desk\nSet out tomorrow’s notebook\nRead 5 pages'
                }
              />
            </label>
            <button className="btn solid">Save routine</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}
