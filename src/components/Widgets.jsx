import { useState, useMemo } from 'react'
import {
  Plus,
  Minus,
  X,
  Footprints,
  Moon,
  Sun,
  Clock3,
  Wallet,
  Droplet,
  ListChecks,
  NotebookPen,
  CakeSlice,
  Pencil,
  ArrowUpRight,
  Timer,
  Trash2,
  RotateCcw,
  PiggyBank,
  Sliders,
  Sunrise,
  MoonStar,
  Feather,
  Star,
  Mail,
  Play,
  Pause,
} from 'lucide-react'
import { Dialog, IconButton, Landscape } from './Common'
import {
  CATEGORIES,
  CURRENCIES,
  dateKey,
  dayFor,
  isHabitScheduledOn,
  lifeStats,
  money,
  streakInfo,
  timeStats,
  total,
  uid,
} from '../model'
import { Trend } from './Insights'
import { WeekInBloom } from './WeekInBloom'
import {
  CheckInWidget,
  EveningReviewDialog,
  LighterDayDialog,
  MorningCheckInDialog,
  TwentyMinuteFit,
} from './CheckIn'
import { RoutinesWidget, TasksTimelineWidget } from './Planner'

const mask = (text, masked) => (masked ? '••••••' : text)

function Habits({ day, db, now, patch }) {
  const [editing, setEditing] = useState(null)
  const [streakView, setStreakView] = useState(null)
  const todayKey = dateKey(now)
  const lighter = day.lighterMode?.active
  const smallerMap = day.lighterMode?.smallerHabits || {}
  const activeHabits = day.habits.filter((h) => !h.archived)
  const done = activeHabits.filter((h) => h.done).length

  function save(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const label = f.get('label').trim()
    if (!label) return
    const paused = f.get('paused') === 'on'
    const weekdays = [0, 1, 2, 3, 4, 5, 6].filter(
      (d) => f.get('wd_' + d) === 'on',
    )
    patch({
      habits: editing.id
        ? day.habits.map((h) =>
            h.id === editing.id
              ? {
                  ...h,
                  label,
                  paused,
                  weekdays: weekdays.length ? weekdays : undefined,
                }
              : h,
          )
        : [
            ...day.habits,
            {
              id: uid(),
              label,
              done: false,
              paused,
              weekdays: weekdays.length ? weekdays : undefined,
            },
          ],
    })
    setEditing(null)
  }

  return (
    <article className="card habits">
      <div className="row">
        <h3>
          <ListChecks /> Habits{' '}
          <small className="tag">
            {done}/{activeHabits.length}
          </small>
        </h3>
        <IconButton label="Add habit" onClick={() => setEditing({})}>
          <Plus />
        </IconButton>
      </div>
      {!activeHabits.length && <p>Start with one small habit.</p>}
      <div className="habitlist">
        {activeHabits.map((h) => {
          const scheduled = isHabitScheduledOn(h, todayKey)
          const label = lighter && smallerMap[h.id] ? smallerMap[h.id] : h.label
          const sInfo = streakInfo(db, now, h.id)
          return (
            <div className="row line" key={h.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={h.done}
                onClick={() =>
                  patch({
                    habits: day.habits.map((x) =>
                      x.id === h.id
                        ? { ...x, done: !x.done, skipped: false }
                        : x,
                    ),
                  })
                }
              >
                <i className={h.done ? 'checked' : ''}>
                  {h.done && (
                    <svg
                      className="check-draw"
                      viewBox="0 0 16 16"
                      width="15"
                      height="15"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8.5l3.2 3.2L13 4.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </i>
                <span>
                  {label}
                  {!scheduled && (
                    <small className="muted">
                      {' '}
                      · {h.paused ? 'paused' : 'rest day'}
                    </small>
                  )}
                  {h.skipped && <small className="muted"> · skipped</small>}
                </span>
              </button>
              <div className="controls">
                {sInfo.count > 0 && (
                  <button
                    type="button"
                    className="tag"
                    title={sInfo.reason}
                    onClick={() => setStreakView({ habit: h, info: sInfo })}
                  >
                    {sInfo.count}d
                  </button>
                )}
                <IconButton
                  label={'Edit ' + h.label}
                  onClick={() => setEditing(h)}
                >
                  <Pencil />
                </IconButton>
              </div>
            </div>
          )
        })}
      </div>
      {activeHabits.length === done && done > 0 && (
        <small className="success">All done for today.</small>
      )}
      {streakView && (
        <Dialog
          title={`${streakView.habit.label} streak`}
          close={() => setStreakView(null)}
        >
          <p>{streakView.info.reason}</p>
        </Dialog>
      )}
      {editing && (
        <Dialog
          title={editing.id ? 'Edit habit' : 'Add habit'}
          close={() => setEditing(null)}
        >
          <form onSubmit={save}>
            <label>
              Habit name
              <input
                autoFocus
                required
                pattern=".*\S.*"
                name="label"
                maxLength={1000}
                defaultValue={editing.label || ''}
                placeholder="Read for 10 minutes"
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="paused"
                defaultChecked={Boolean(editing.paused)}
              />
              Pause habit (preserves streak)
            </label>
            <div>
              <small className="muted">
                Active days (leave all unchecked for every day)
              </small>
              <div className="row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                  (d, idx) => (
                    <label className="check" key={d}>
                      <input
                        type="checkbox"
                        name={'wd_' + idx}
                        defaultChecked={
                          editing.weekdays?.includes(idx) || false
                        }
                      />
                      {d}
                    </label>
                  ),
                )}
              </div>
            </div>
            <div className="row">
              {editing.id && (
                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        'Remove this habit from today onward? Past records remain in Insights.',
                      )
                    ) {
                      patch({
                        habits: day.habits.filter((h) => h.id !== editing.id),
                      })
                      setEditing(null)
                    }
                  }}
                >
                  <Trash2 size={16} /> Remove
                </button>
              )}
              <button className="btn solid">Save habit</button>
            </div>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function Water({ day, profile, patch }) {
  const n = day.water
  const g = profile.waterGoal
  const glassMl = profile.glassMl || 250
  const logs = day.waterLogs || []

  function changeWater(nextCount, delta) {
    const clamped = Math.max(0, Math.min(1000, nextCount))
    const nextLogs =
      delta > 0
        ? [
            ...logs,
            {
              id: uid(),
              delta,
              ml: delta * glassMl,
              ts: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          ]
        : logs.slice(0, Math.max(0, logs.length - 1))
    patch({ water: clamped, waterLogs: nextLogs })
  }

  const totalMl = n * glassMl

  return (
    <article className="card water">
      <div className="row">
        <h3>
          <Droplet />
          Water
        </h3>
        <div className="controls">
          {logs.length > 0 && (
            <IconButton
              label="Undo last glass"
              onClick={() => changeWater(n - 1, -1)}
            >
              <RotateCcw size={15} />
            </IconButton>
          )}
          <IconButton
            label="Remove glass"
            disabled={!n}
            onClick={() => changeWater(n - 1, -1)}
          >
            <Minus />
          </IconButton>
          <IconButton
            label="Add glass"
            disabled={n >= 1000}
            onClick={() => changeWater(n + 1, 1)}
          >
            <Plus />
          </IconButton>
        </div>
      </div>
      <div className="stat">
        {n} <small>/ {g} glasses</small>
        {profile.showMl && <small className="muted"> · {totalMl} ml</small>}
      </div>
      <div className="drops">
        {Array.from({ length: g }, (_, i) => (
          <button
            type="button"
            key={i}
            aria-label={i + 1 + ' glasses'}
            aria-pressed={i < n}
            onClick={() => {
              const target = n === i + 1 ? i : i + 1
              changeWater(target, target - n)
            }}
          >
            <Droplet strokeWidth={1.45} />
          </button>
        ))}
      </div>
      <small>
        {n >= g ? 'Goal reached' : g - n + ' more to reach your goal'}
        {logs.length > 0 && ` · Last at ${logs.at(-1).ts}`}
      </small>
      <div
        aria-hidden="true"
        className="waves"
        style={{ height: 16 + Math.min(1, n / g) * 22 + '%' }}
      >
        <svg viewBox="0 0 420 100" preserveAspectRatio="none">
          <path d="M0 22Q55 54 119 27T254 24T420 21V100H0Z" fill="#94cdec" />
          <path d="M0 49Q59 2 148 42T331 42T420 39V100H0Z" fill="#61b1de" />
          <path d="M0 67Q76 97 169 66T350 60T420 58V100H0Z" fill="#4099cf" />
        </svg>
      </div>
    </article>
  )
}

function Sleep({ day, profile, patch }) {
  const [bedDialog, setBedDialog] = useState(false)
  const [bed, setBed] = useState(day.sleepRange?.bed || '23:00')
  const [wake, setWake] = useState(day.sleepRange?.wake || '06:30')
  const current = day.sleep ?? 0

  const calcHours = useMemo(() => {
    const [bh, bm] = bed.split(':').map(Number)
    const [wh, wm] = wake.split(':').map(Number)
    let diff = wh * 60 + wm - (bh * 60 + bm)
    if (diff < 0) diff += 24 * 60
    return Math.round((diff / 60) * 2) / 2
  }, [bed, wake])

  return (
    <article className="card sleep">
      <div className="row">
        <h3>
          <Moon />
          Sleep
        </h3>
        <div className="controls">
          <button
            type="button"
            className="link"
            style={{ fontSize: 12 }}
            onClick={() => setBedDialog(true)}
          >
            Bedtime
          </button>
          {day.sleep !== null && (
            <IconButton
              label="Clear sleep"
              onClick={() => patch({ sleep: null, sleepRange: null })}
            >
              <X />
            </IconButton>
          )}
        </div>
      </div>
      <div className="stat">
        {day.sleep === null ? '—' : current}{' '}
        <small>/ {profile.sleepGoal} hours</small>
      </div>
      <input
        aria-label="Hours slept"
        type="range"
        min="0"
        max="24"
        step="0.5"
        value={current}
        onChange={(e) =>
          patch({ sleep: Number(e.target.value), sleepRange: null })
        }
      />
      <div className="row ticks">
        <small>0h</small>
        <small>12h</small>
        <small>24h</small>
      </div>
      {day.sleep === null ? (
        <button
          type="button"
          className="link"
          onClick={() => patch({ sleep: 0 })}
        >
          Log zero hours
        </button>
      ) : (
        <small>
          {current >= profile.sleepGoal
            ? 'Sleep goal reached'
            : profile.sleepGoal - current + ' h below your goal'}
          {day.sleepRange && ` (${day.sleepRange.bed}–${day.sleepRange.wake})`}
        </small>
      )}
      {bedDialog && (
        <Dialog title="Bedtime & wake time" close={() => setBedDialog(false)}>
          <p className="muted">
            Calculates overnight sleep duration in half-hour steps without
            double counting.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              patch({ sleep: calcHours, sleepRange: { bed, wake } })
              setBedDialog(false)
            }}
          >
            <div className="fieldpair">
              <label>
                Bedtime
                <input
                  type="time"
                  value={bed}
                  onChange={(e) => setBed(e.target.value)}
                  required
                />
              </label>
              <label>
                Wake time
                <input
                  type="time"
                  value={wake}
                  onChange={(e) => setWake(e.target.value)}
                  required
                />
              </label>
            </div>
            <p role="status">
              Calculated duration: <strong>{calcHours} hours</strong>
            </p>
            <button className="btn solid">Save sleep ({calcHours}h)</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function Steps({ day, profile, patch }) {
  const [open, set] = useState(false)
  const [mode, setMode] = useState('set') // 'set' | 'add'
  const goal = profile.stepGoal,
    n = day.steps
  const value = Math.round((100 * (n || 0)) / goal)
  return (
    <article className="card steps">
      <div className="row">
        <h3>
          <Footprints />
          Steps
        </h3>
        <IconButton label="Log steps" onClick={() => set(true)}>
          <Pencil />
        </IconButton>
      </div>
      <div className="stat">
        {n === null ? '—' : n.toLocaleString('en-IN')}{' '}
        <small>/ {goal.toLocaleString('en-IN')}</small>
      </div>
      <progress
        aria-label="Step goal"
        value={Math.min(n || 0, goal)}
        max={goal}
      />
      <div className="row">
        <small>
          {n === null
            ? 'Log your first steps'
            : n >= goal
              ? 'Goal reached'
              : (goal - n).toLocaleString('en-IN') + ' steps to go'}
        </small>
        <b>{value}%</b>
      </div>
      {open && (
        <Dialog title="Log steps" close={() => set(false)}>
          <div className="pills" style={{ marginBottom: 10 }}>
            <button
              type="button"
              aria-pressed={mode === 'set'}
              onClick={() => setMode('set')}
            >
              Set total
            </button>
            <button
              type="button"
              aria-pressed={mode === 'add'}
              onClick={() => setMode('add')}
            >
              Add steps (+)
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const raw = e.target.elements.steps.value
              if (raw === '' && mode === 'set') {
                patch({ steps: null })
              } else {
                const numVal = Number(raw)
                const next = mode === 'add' ? (n || 0) + numVal : numVal
                patch({ steps: Math.min(10000000, Math.max(0, next)) })
              }
              set(false)
            }}
          >
            <label>
              {mode === 'add'
                ? `Add to current (${(n || 0).toLocaleString('en-IN')})`
                : 'Total steps today (replaces current total)'}
              <input
                autoFocus
                key={mode}
                name="steps"
                type="number"
                step="1"
                min="0"
                max="10000000"
                defaultValue={mode === 'add' ? 500 : (n ?? '')}
              />
            </label>
            <button className="btn solid">Save steps</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function Spending({ day, profile, patch }) {
  const [edit, set] = useState(null)
  const masked = profile.presentationMode
  const currencies = [
    profile.currency,
    ...CURRENCIES.filter((c) => c !== profile.currency && total(day, c) > 0),
  ]
  function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const expense = {
      id: edit.id || uid(),
      desc: f.get('desc').trim(),
      cat: f.get('cat'),
      cents: Math.round(Number(f.get('amount')) * 100),
      currency: f.get('currency'),
    }
    if (!expense.desc || expense.cents < 1) return
    patch({
      expenses: edit.id
        ? day.expenses.map((x) => (x.id === edit.id ? expense : x))
        : [...day.expenses, expense],
    })
    set(null)
  }
  return (
    <article className="card spending">
      <div className="row">
        <h3>
          <Wallet />
          Spending
        </h3>
        <IconButton label="Add expense" onClick={() => set({})}>
          <Plus />
        </IconButton>
      </div>
      {currencies.map((c) => (
        <div className="stat" key={c}>
          {masked ? '••••' : money(total(day, c), c)} <small>{c}</small>
        </div>
      ))}
      {!day.expenses.length && (
        <button type="button" className="link" onClick={() => set({})}>
          Log your first expense <ArrowUpRight size={16} />
        </button>
      )}
      {day.expenses.map((e) => (
        <button
          type="button"
          className="row line expense"
          key={e.id}
          onClick={() => set(e)}
        >
          <span>
            <i className={'dot ' + e.cat} />
            {mask(e.desc, masked)}
          </span>
          <b>{masked ? '••••' : money(e.cents, e.currency)}</b>
        </button>
      ))}
      {edit && (
        <Dialog
          title={edit.id ? 'Edit expense' : 'Add expense'}
          close={() => set(null)}
        >
          <form onSubmit={submit}>
            <label>
              Description
              <input
                name="desc"
                autoFocus
                required
                pattern=".*\S.*"
                maxLength="2000"
                placeholder="Coffee"
                defaultValue={edit.desc || ''}
              />
            </label>
            <div className="fieldpair">
              <label>
                Amount
                <input
                  name="amount"
                  type="number"
                  required
                  min="0.01"
                  max="10000000000"
                  step="0.01"
                  placeholder="0.00"
                  defaultValue={edit.cents ? edit.cents / 100 : ''}
                />
              </label>
              <label>
                Currency
                <select
                  name="currency"
                  defaultValue={edit.currency || profile.currency}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Category
              <select name="cat" defaultValue={edit.cat || 'food'}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c[0].toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              {edit.id && (
                <button
                  className="danger"
                  type="button"
                  onClick={() => {
                    if (confirm('Delete this expense?')) {
                      patch({
                        expenses: day.expenses.filter((e) => e.id !== edit.id),
                      })
                      set(null)
                    }
                  }}
                >
                  <Trash2 size={16} /> Delete
                </button>
              )}
              <button className="btn solid">Save expense</button>
            </div>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function Time({ now, day, link, focusState, onToggleFocus }) {
  const t = timeStats(now)
  const activeFocus =
    focusState &&
    (focusState.status === 'running' || focusState.status === 'paused')
  const pad = (n) => String(n).padStart(2, '0')
  const secs =
    focusState?.mode === 'stopwatch'
      ? focusState.elapsed
      : focusState?.remaining || 0

  return (
    <article className="card time">
      <div className="row">
        <h3>
          <Clock3 />
          Time
        </h3>
        <small>
          Day {t.index} of {t.length}
        </small>
      </div>
      {['day', 'month', 'year'].map((key) => (
        <div className="progress-line" key={key}>
          <div className="row">
            <span>{key}</span>
            <b>{t[key].toFixed(1)}%</b>
          </div>
          <progress aria-label={key} value={t[key]} max={100} />
        </div>
      ))}
      <div className="row" style={{ marginTop: 4 }}>
        <a className="link" href={link('focus')}>
          <Timer size={16} />
          {day.focus} focus minutes <ArrowUpRight size={15} />
        </a>
        {activeFocus && (
          <button
            type="button"
            className="tag"
            onClick={onToggleFocus}
            aria-label={
              focusState.status === 'running' ? 'Pause focus' : 'Resume focus'
            }
          >
            {focusState.status === 'running' ? (
              <Pause size={12} />
            ) : (
              <Play size={12} />
            )}
            {pad(Math.floor(secs / 60))}:{pad(secs % 60)}
          </button>
        )}
      </div>
    </article>
  )
}

function Life({ db, profile, now, settings, onUpdateMilestones }) {
  const [milestonesOpen, setMilestonesOpen] = useState(false)
  const [weeksOpen, setWeeksOpen] = useState(false)
  const stats = lifeStats(profile.birthday, now, profile.refYears || 80)
  const masked = profile.presentationMode
  const milestones = db.milestones || []
  const todayKey = dateKey(now)

  return (
    <article className="card life">
      <div className="row">
        <h3>
          <CakeSlice />
          Life stats
        </h3>
        <div className="controls">
          {stats && (
            <button
              type="button"
              className="link"
              style={{ fontSize: 12 }}
              onClick={() => setWeeksOpen(true)}
            >
              Grid
            </button>
          )}
          <IconButton
            label="Milestones & birthday"
            onClick={() => setMilestonesOpen(true)}
          >
            <Pencil />
          </IconButton>
        </div>
      </div>
      {stats ? (
        <>
          <div className="lifegrid">
            {[
              ['Years', masked ? '••' : stats.age],
              ['Days', masked ? '••••' : stats.days.toLocaleString('en-IN')],
              ['Weeks', masked ? '••••' : stats.weeks.toLocaleString('en-IN')],
              [
                'Birthday',
                masked ? '••' : stats.next ? stats.next + 'd' : 'Today',
              ],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          {profile.show80YearRef !== false && (
            <>
              <progress
                aria-label="Life reference"
                max={100}
                value={stats.pct}
              />
              <small>
                {masked ? '••' : stats.pct.toFixed(1)}% of an{' '}
                {profile.refYears || 80}-year illustrative reference
              </small>
            </>
          )}
        </>
      ) : (
        <>
          <p>See your days, weeks, milestones and next birthday at a glance.</p>
          <button type="button" className="link" onClick={settings}>
            Add a birthday <ArrowUpRight size={16} />
          </button>
        </>
      )}

      {milestones.slice(0, 2).map((m) => {
        const diff = Math.round(
          (new Date(m.date + 'T12:00:00') - new Date(todayKey + 'T12:00:00')) /
            86400000,
        )
        return (
          <div className="row line" key={m.id} style={{ fontSize: 13 }}>
            <span>{m.title}</span>
            <b>
              {diff === 0
                ? 'Today'
                : diff > 0
                  ? `in ${diff}d`
                  : `${Math.abs(diff)}d ago`}
            </b>
          </div>
        )
      })}

      {milestonesOpen && (
        <Dialog
          title="Milestones & countdowns"
          close={() => setMilestonesOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const title = f.get('title').trim()
              const date = f.get('date')
              if (!title || !date) return
              onUpdateMilestones([
                ...milestones,
                { id: uid(), title, date, kind: 'countdown' },
              ])
              e.target.reset()
            }}
          >
            <div className="fieldpair">
              <label>
                Milestone
                <input name="title" required placeholder="Graduation / Trip" />
              </label>
              <label>
                Date
                <input
                  name="date"
                  type="date"
                  required
                  defaultValue={todayKey}
                />
              </label>
            </div>
            <button className="btn solid">Add milestone</button>
          </form>
          <div className="habitlist" style={{ marginTop: 12 }}>
            {milestones.map((m) => (
              <div className="row line" key={m.id}>
                <span>
                  {m.title} · <small className="muted">{m.date}</small>
                </span>
                <IconButton
                  label={`Delete ${m.title}`}
                  onClick={() =>
                    onUpdateMilestones(milestones.filter((x) => x.id !== m.id))
                  }
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="link"
            onClick={() => {
              setMilestonesOpen(false)
              settings()
            }}
          >
            Edit birthday & reference timeline
          </button>
        </Dialog>
      )}

      {weeksOpen && stats && (
        <Dialog
          title="Years grid (illustrative)"
          close={() => setWeeksOpen(false)}
        >
          <p className="muted">
            Each square represents one year of a configurable{' '}
            {profile.refYears || 80}-year reference.
          </p>
          <div className="years-grid" aria-label="Years lived grid">
            {Array.from({ length: profile.refYears || 80 }, (_, idx) => (
              <span
                key={idx}
                className={'yr-cell ' + (idx < stats.age ? 'lived' : '')}
                title={`Year ${idx + 1}`}
              />
            ))}
          </div>
        </Dialog>
      )}
    </article>
  )
}

function Journal({ db, day, now, patch, onUpdateDayKey, onAddLetter }) {
  const [extraOpen, setExtraOpen] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [tagDraft, setTagDraft] = useState(null)
  const masked = profileMasked(db)
  const meta = day.journalMeta || {}
  const todayKey = dateKey(now)

  // "On this day" memory from earlier month/year (never manufactured)
  const onThisDay = useMemo(() => {
    const mmdd = todayKey.slice(5)
    return Object.entries(db.days || {})
      .filter(
        ([k, d]) =>
          k < todayKey &&
          k.slice(5) === mmdd &&
          (d.note || '').trim() &&
          !d.journalMeta?.hideOnThisDay,
      )
      .sort()
      .at(-1)
  }, [db.days, todayKey])

  // Due future letters
  const dueLetters = (db.futureLetters || []).filter(
    (l) => !l.opened && l.deliverOn <= todayKey,
  )

  return (
    <article className="card journal">
      <div className="row">
        <h3>
          <NotebookPen />
          Journal
        </h3>
        <div className="controls">
          <IconButton
            label={meta.favorite ? 'Unfavorite entry' : 'Favorite entry'}
            onClick={() =>
              patch({ journalMeta: { ...meta, favorite: !meta.favorite } })
            }
          >
            <Star size={15} fill={meta.favorite ? 'currentColor' : 'none'} />
          </IconButton>
          <button
            type="button"
            className="link"
            style={{ fontSize: 12 }}
            onClick={() => setExtraOpen(!extraOpen)}
          >
            {extraOpen ? 'Simple' : 'Sections'}
          </button>
          <button
            type="button"
            className="link"
            style={{ fontSize: 12 }}
            aria-label="Write a future letter"
            onClick={() => setLetterOpen(true)}
          >
            <Mail size={13} />
          </button>
          <small>{day.note.length}/2400</small>
        </div>
      </div>

      {dueLetters.map((l) => (
        <div key={l.id} className="memory-banner">
          <small>
            <strong>Letter from {l.createdAt}:</strong> {mask(l.title, masked)}
          </small>
          <p style={{ fontSize: 13 }}>{mask(l.body, masked)}</p>
        </div>
      ))}

      {onThisDay && (
        <div className="memory-banner">
          <div className="row">
            <small>
              <strong>On this day ({onThisDay[0]}):</strong>
            </small>
            <button
              type="button"
              className="link"
              style={{ fontSize: 11 }}
              onClick={() =>
                onUpdateDayKey(onThisDay[0], {
                  journalMeta: {
                    ...(onThisDay[1].journalMeta || {}),
                    hideOnThisDay: true,
                  },
                })
              }
            >
              Hide
            </button>
          </div>
          <p style={{ fontSize: 13 }}>{mask(onThisDay[1].note, masked)}</p>
        </div>
      )}

      <textarea
        maxLength={2400}
        aria-label="Journal entry"
        value={masked ? 'Presentation mode is on — journal hidden.' : day.note}
        readOnly={masked}
        placeholder="What’s worth remembering about today?"
        onChange={(e) => patch({ note: e.target.value })}
      />

      {extraOpen && !masked && (
        <div className="journal-sections">
          <input
            aria-label="Today’s highlight"
            placeholder="Highlight of today"
            value={meta.highlight || ''}
            onChange={(e) =>
              patch({ journalMeta: { ...meta, highlight: e.target.value } })
            }
          />
          <input
            aria-label="Lesson learned"
            placeholder="One lesson"
            value={meta.lesson || ''}
            onChange={(e) =>
              patch({ journalMeta: { ...meta, lesson: e.target.value } })
            }
          />
          <input
            aria-label="Tags (comma separated)"
            placeholder="Tags: morning, calm"
            value={tagDraft ?? (meta.tags || []).join(', ')}
            onBlur={() => setTagDraft(null)}
            onChange={(e) => {
              setTagDraft(e.target.value)
              patch({
                journalMeta: {
                  ...meta,
                  tags: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                },
              })
            }}
          />
        </div>
      )}

      {letterOpen && (
        <Dialog
          title="Letter to a future date"
          close={() => setLetterOpen(false)}
        >
          <p className="muted">
            Revealed on or after the chosen date when you open Daynity. Note:
            this is a display preference — the text remains in local browser
            storage and JSON backups.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              onAddLetter({
                id: uid(),
                deliverOn: f.get('deliverOn'),
                title: f.get('title').trim(),
                body: f.get('body').trim(),
                createdAt: todayKey,
                opened: false,
              })
              setLetterOpen(false)
            }}
          >
            <label>
              Deliver on date
              <input name="deliverOn" type="date" min={todayKey} required />
            </label>
            <label>
              Subject
              <input name="title" required placeholder="A note to future me" />
            </label>
            <label>
              Message
              <textarea
                name="body"
                rows={4}
                required
                placeholder="Write freely..."
              />
            </label>
            <button className="btn solid">Seal letter locally</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function profileMasked(db) {
  return Boolean(db?.profile?.presentationMode)
}

function SavingsBudgetsWidget({ db, now, day, patch, onUpdateDb }) {
  const [openModal, setOpenModal] = useState(null) // 'budget' | 'goal' | 'recurring'
  const currency = db.profile.currency
  const masked = profileMasked(db)
  const monthPrefix = dateKey(now).slice(0, 7)

  const monthSpend = Object.entries(db.days || {})
    .filter(([k]) => k.startsWith(monthPrefix))
    .reduce((sum, [, d]) => sum + total(d, currency), 0)

  const monthlyCap = db.budgets?.monthly?.[currency] || 0
  const alertPct = db.budgets?.alertPct || 80
  const usedPct = monthlyCap ? Math.round((monthSpend * 100) / monthlyCap) : 0
  const todayKey = dateKey(now)

  const dueRecurring = (db.recurring || []).filter(
    (r) => !(r.confirmedDates || []).includes(todayKey),
  )

  function confirmRecurring(r) {
    if ((r.confirmedDates || []).includes(todayKey)) return
    patch({
      expenses: [
        ...day.expenses,
        {
          id: uid(),
          desc: r.desc,
          cents: r.cents,
          currency: r.currency,
          cat: r.cat,
        },
      ],
    })
    onUpdateDb((prev) => ({
      ...prev,
      recurring: (prev.recurring || []).map((x) =>
        x.id === r.id
          ? { ...x, confirmedDates: [...(x.confirmedDates || []), todayKey] }
          : x,
      ),
    }))
  }

  return (
    <article className="card savings-card">
      <div className="row">
        <h3>
          <PiggyBank /> Savings & Budgets
        </h3>
        <div className="controls">
          <button
            type="button"
            className="link"
            onClick={() => setOpenModal('budget')}
          >
            Budget
          </button>
          <button
            type="button"
            className="link"
            onClick={() => setOpenModal('goal')}
          >
            + Goal
          </button>
        </div>
      </div>

      {monthlyCap > 0 ? (
        <div className="progress-line">
          <div className="row">
            <span>Monthly ({currency})</span>
            <b>
              {masked ? '••••' : money(monthSpend, currency)} /{' '}
              {masked ? '••••' : money(monthlyCap, currency)}
            </b>
          </div>
          <progress
            aria-label="Monthly spending"
            value={Math.min(monthSpend, monthlyCap)}
            max={monthlyCap}
          />
          {usedPct >= alertPct && (
            <small style={{ color: '#b45309' }}>
              {usedPct}% of monthly budget used
            </small>
          )}
        </div>
      ) : (
        <small className="muted">No monthly budget set for {currency}.</small>
      )}

      {dueRecurring.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <small className="muted">Planned recurring</small>
          {dueRecurring.map((r) => (
            <div className="row line" key={r.id}>
              <span style={{ fontSize: 13 }}>
                {r.desc} · {masked ? '••••' : money(r.cents, r.currency)}
              </span>
              <button
                type="button"
                className="tag"
                onClick={() => confirmRecurring(r)}
              >
                Confirm
              </button>
            </div>
          ))}
        </div>
      )}

      {(db.savings || []).map((g) => {
        const saved = (g.contributions || []).reduce((s, c) => s + c.cents, 0)
        return (
          <div className="progress-line" key={g.id} style={{ marginTop: 8 }}>
            <div className="row">
              <span>{g.name}</span>
              <b>
                {masked ? '••••' : money(saved, g.currency)} /{' '}
                {masked ? '••••' : money(g.targetCents, g.currency)}
              </b>
            </div>
            <progress
              aria-label={g.name}
              value={Math.min(saved, g.targetCents)}
              max={g.targetCents}
            />
            <div className="row">
              <button
                type="button"
                className="link"
                style={{ fontSize: 12 }}
                onClick={() =>
                  onUpdateDb((prev) => ({
                    ...prev,
                    savings: prev.savings.map((x) =>
                      x.id === g.id
                        ? {
                            ...x,
                            contributions: [
                              ...(x.contributions || []),
                              {
                                id: uid(),
                                date: todayKey,
                                cents: 50000,
                                note: 'Manual',
                              },
                            ],
                          }
                        : x,
                    ),
                  }))
                }
              >
                + Add {money(50000, g.currency)}
              </button>
              {g.contributions?.length > 0 && (
                <button
                  type="button"
                  className="link"
                  style={{ fontSize: 12 }}
                  onClick={() =>
                    onUpdateDb((prev) => ({
                      ...prev,
                      savings: prev.savings.map((x) =>
                        x.id === g.id
                          ? {
                              ...x,
                              contributions: x.contributions.slice(0, -1),
                            }
                          : x,
                      ),
                    }))
                  }
                >
                  Undo last
                </button>
              )}
            </div>
          </div>
        )
      })}

      {openModal === 'budget' && (
        <Dialog
          title={`Monthly budget (${currency})`}
          close={() => setOpenModal(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const val = Math.round(Number(e.target.elements.cap.value) * 100)
              onUpdateDb((prev) => ({
                ...prev,
                budgets: {
                  ...prev.budgets,
                  monthly: { ...prev.budgets?.monthly, [currency]: val },
                },
              }))
              setOpenModal(null)
            }}
          >
            <label>
              Monthly budget amount ({currency})
              <input
                name="cap"
                type="number"
                min="1"
                step="1"
                defaultValue={monthlyCap ? monthlyCap / 100 : 15000}
                autoFocus
                required
              />
            </label>
            <button className="btn solid">Save budget</button>
          </form>
        </Dialog>
      )}

      {openModal === 'goal' && (
        <Dialog title="New savings goal" close={() => setOpenModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              onUpdateDb((prev) => ({
                ...prev,
                savings: [
                  ...(prev.savings || []),
                  {
                    id: uid(),
                    name: f.get('name').trim(),
                    targetCents: Math.round(Number(f.get('target')) * 100),
                    currency,
                    contributions: [],
                  },
                ],
              }))
              setOpenModal(null)
            }}
          >
            <label>
              Goal name
              <input
                name="name"
                required
                autoFocus
                placeholder="Emergency fund"
              />
            </label>
            <label>
              Target ({currency})
              <input
                name="target"
                type="number"
                max="10000000000"
                min="1"
                required
                placeholder="25000"
              />
            </label>
            <button className="btn solid">Create goal</button>
          </form>
        </Dialog>
      )}
    </article>
  )
}

function CustomTrackersWidget({ db, day, patch, settings }) {
  const trackers = db.customTrackers || []
  const vals = day.customValues || {}
  const setVal = (id, v) => patch({ customValues: { ...vals, [id]: v } })

  return (
    <article className="card custom-trackers-card">
      <div className="row">
        <h3>
          <Sliders /> Custom trackers
        </h3>
        <button type="button" className="link" onClick={settings}>
          Manage
        </button>
      </div>
      {!trackers.length && (
        <p className="muted" style={{ fontSize: 14 }}>
          Create custom checkbox, count, duration, rating or number trackers in
          Customize → Widgets.
        </p>
      )}
      <div className="habitlist">
        {trackers.map((t) => {
          const cur = vals[t.id]
          return (
            <div className="row line" key={t.id}>
              <span>
                <i
                  className="dot"
                  style={{ background: t.color || 'var(--accent)' }}
                />
                {t.name} {t.unit && <small className="muted">({t.unit})</small>}
              </span>
              {t.type === 'checkbox' ? (
                <input
                  type="checkbox"
                  aria-label={t.name}
                  checked={Boolean(cur)}
                  onChange={(e) => setVal(t.id, e.target.checked)}
                />
              ) : t.type === 'count' ? (
                <div className="controls">
                  <IconButton
                    label={`Decrease ${t.name}`}
                    onClick={() =>
                      setVal(t.id, Math.max(0, (Number(cur) || 0) - 1))
                    }
                  >
                    <Minus size={14} />
                  </IconButton>
                  <b>{Number(cur) || 0}</b>
                  <IconButton
                    label={`Increase ${t.name}`}
                    onClick={() => setVal(t.id, (Number(cur) || 0) + 1)}
                  >
                    <Plus size={14} />
                  </IconButton>
                </div>
              ) : (
                <input
                  type="number"
                  aria-label={t.name}
                  style={{ width: 84 }}
                  value={cur ?? ''}
                  onChange={(e) =>
                    setVal(
                      t.id,
                      e.target.value === ''
                        ? ''
                        : t.type === 'rating'
                          ? Math.min(
                              5,
                              Math.max(1, Math.round(Number(e.target.value))),
                            )
                          : t.type === 'duration'
                            ? Math.max(0, Number(e.target.value))
                            : Number(e.target.value),
                    )
                  }
                />
              )}
            </div>
          )
        })}
      </div>
    </article>
  )
}

const widgets = {
  Habits,
  'Weekly trend': Trend,
  Water,
  Sleep,
  Steps,
  Spending,
  Time,
  'Life stats': Life,
  Journal,
  'Week in bloom': WeekInBloom,
  '20-minute fit': TwentyMinuteFit,
  'Tasks & Timeline': TasksTimelineWidget,
  Routines: RoutinesWidget,
  'Check-in': CheckInWidget,
  'Savings & Budgets': SavingsBudgetsWidget,
  'Custom trackers': CustomTrackersWidget,
}

export function Today({
  scene,
  db,
  now,
  link,
  patch,
  settings,
  onUpdateDb,
  onStartFocus,
  focusState,
  onToggleFocus,
}) {
  const [morningOpen, setMorningOpen] = useState(false)
  const [eveningOpen, setEveningOpen] = useState(false)
  const [lighterOpen, setLighterOpen] = useState(false)

  const key = dateKey(now),
    day = dayFor(db, key),
    profile = db.profile
  const masked = profile.presentationMode

  const greeting =
    now.getHours() < 12
      ? 'Good morning'
      : now.getHours() < 17
        ? 'Good afternoon'
        : 'Good evening'
  const visible = profile.order.filter((w) => !profile.hidden.includes(w))

  // Check for most recent unacknowledged Note to tomorrow from a past day
  const pendingTomorrowNote = useMemo(() => {
    const pastKeys = Object.keys(db.days || {})
      .filter(
        (k) =>
          k < key &&
          (db.days[k]?.noteToTomorrow || '').trim() &&
          !db.days[k]?.noteAcked,
      )
      .sort()
    const last = pastKeys.at(-1)
    return last ? { key: last, text: db.days[last].noteToTomorrow } : null
  }, [db.days, key])

  const updateDayKey = (targetKey, values) =>
    onUpdateDb((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [targetKey]: { ...dayFor(prev, targetKey), ...values },
      },
    }))

  return (
    <main className="wrap today">
      <section className="banner">
        <Landscape
          scene={scene}
          paused={profile.quiet || profile.pauseDecorations}
        />
        <div className="row">
          <span className="date">
            <Sun size={17} />
            {now.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
          <time>
            {now.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: !profile.clock24,
            })}
          </time>
        </div>
        <h1>
          {greeting}
          {profile.name && (
            <>
              , <em>{masked ? 'Friend' : profile.name}</em>
            </>
          )}
          .
        </h1>
        {profile.phrase && <p>{profile.phrase}</p>}

        {pendingTomorrowNote && (
          <div className="tomorrow-note" role="status">
            <span>
              <strong>Note from {pendingTomorrowNote.key}:</strong>{' '}
              {mask(pendingTomorrowNote.text, masked)}
            </span>
            <button
              type="button"
              className="btn outline"
              style={{ minHeight: 32, padding: '0 10px', fontSize: 12 }}
              onClick={() =>
                updateDayKey(pendingTomorrowNote.key, { noteAcked: true })
              }
            >
              Acknowledge
            </button>
          </div>
        )}

        <div className="banner-actions">
          <button
            type="button"
            className="glass-pill"
            onClick={() => setMorningOpen(true)}
          >
            <Sunrise size={14} /> Morning check-in
          </button>
          <button
            type="button"
            className="glass-pill"
            onClick={() => setEveningOpen(true)}
          >
            <MoonStar size={14} /> Evening review
          </button>
          <button
            type="button"
            className="glass-pill"
            onClick={() => setLighterOpen(true)}
          >
            <Feather size={14} />{' '}
            {day.lighterMode?.active ? 'Lighter day active' : 'Take it easy'}
          </button>
        </div>
      </section>

      <section
        className={
          'widgets ' + (profile.density === 'spacious' ? 'spacious' : '')
        }
        key={key}
      >
        {visible.map((w) => {
          const Widget = widgets[w]
          if (!Widget) return null
          return (
            <Widget
              key={w}
              day={day}
              scene={scene}
              db={db}
              now={now}
              link={link}
              patch={patch}
              profile={profile}
              settings={settings}
              focusState={focusState}
              onToggleFocus={onToggleFocus}
              onStartFocus={onStartFocus}
              onUpdateDb={onUpdateDb}
              onUpdateDayKey={updateDayKey}
              onUpdateTasks={(tasks) =>
                onUpdateDb((prev) => ({ ...prev, tasks }))
              }
              onUpdateRoutines={(routines) =>
                onUpdateDb((prev) => ({ ...prev, routines }))
              }
              onUpdateMilestones={(milestones) =>
                onUpdateDb((prev) => ({ ...prev, milestones }))
              }
              onAddLetter={(letter) =>
                onUpdateDb((prev) => ({
                  ...prev,
                  futureLetters: [...(prev.futureLetters || []), letter],
                }))
              }
              onToggleDecor={() =>
                onUpdateDb((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    hideBloomDecorations: !prev.profile.hideBloomDecorations,
                  },
                }))
              }
              onOpenMorning={() => setMorningOpen(true)}
              onOpenEvening={() => setEveningOpen(true)}
              onOpenLighter={() => setLighterOpen(true)}
              compact
            />
          )
        })}
        {!visible.length && (
          <button type="button" className="btn outline" onClick={settings}>
            Choose widgets
          </button>
        )}
      </section>

      {morningOpen && (
        <MorningCheckInDialog
          db={db}
          day={day}
          patch={patch}
          onUpdateTasks={(tasks) => onUpdateDb((prev) => ({ ...prev, tasks }))}
          close={() => setMorningOpen(false)}
        />
      )}
      {eveningOpen && (
        <EveningReviewDialog
          db={db}
          day={day}
          now={now}
          patch={patch}
          onUpdateTasks={(tasks) => onUpdateDb((prev) => ({ ...prev, tasks }))}
          close={() => setEveningOpen(false)}
        />
      )}
      {lighterOpen && (
        <LighterDayDialog
          db={db}
          day={day}
          patch={patch}
          close={() => setLighterOpen(false)}
        />
      )}
    </main>
  )
}
