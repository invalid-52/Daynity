import { useState, useMemo } from 'react'
import {
  TrendingUp,
  ArrowUpRight,
  Check,
  CalendarDays,
  NotebookPen,
  Flame,
  ChevronLeft,
  ChevronRight,
  Table,
  BarChart2,
  FlaskConical,
  Pencil,
  RotateCcw,
  Pin,
  EyeOff,
} from 'lucide-react'
import { Dialog, IconButton } from './Common'
import {
  dateKey,
  validDate,
  lastDays,
  rangeDays,
  measure,
  streakInfo,
  money,
  CURRENCIES,
  CATEGORIES,
  total,
  shift,
  dayFor,
  uid,
} from '../model'
import { buildWeeklyReview, evaluateExperiment } from '../insightsEngine'
import { WeekInBloom } from './WeekInBloom'

const baseMetrics = {
  steps: 'Steps',
  habits: 'Habits',
  sleep: 'Sleep',
  water: 'Water',
  spending: 'Spending',
  focus: 'Focus',
}

function valueText(v, metric, currency) {
  if (v === null || v === undefined) return 'No entry'
  if (metric === 'spending') return money(v, currency)
  if (metric.startsWith('custom:')) return String(v)
  return (
    Number(v.toFixed(1)).toLocaleString('en-IN') +
    ({ steps: '', habits: '%', water: ' glasses', sleep: ' h', focus: ' min' }[
      metric
    ] || '')
  )
}

const short = (date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export function Trend({ db, now, link, large = false, choose, selected }) {
  const [span, setSpan] = useState(7)
  const [customStart, setCustomStart] = useState(() => dateKey(shift(now, -13)))
  const [customEnd, setCustomEnd] = useState(() => dateKey(now))
  const [metric, setMetric] = useState('steps')
  const [hover, setHover] = useState(null)
  const [tableView, setTableView] = useState(false)

  const currency = db.profile.currency
  const masked = db.profile.presentationMode

  const metrics = useMemo(() => {
    const m = { ...baseMetrics }
    for (const ct of db.customTrackers || []) {
      m['custom:' + ct.id] = ct.name
    }
    return m
  }, [db.customTrackers])

  const points = useMemo(() => {
    const raw =
      span === 'custom'
        ? rangeDays(db, customStart, customEnd)
        : lastDays(db, now, span)
    return raw.map((d) => ({
      ...d,
      v: measure(d.day, metric, currency),
    }))
  }, [db, now, span, customStart, customEnd, metric, currency])

  const data = points.filter((p) => p.v !== null)
  const peak = Math.max(1, ...data.map((p) => p.v))
  const average = data.length
    ? data.reduce((sum, p) => sum + p.v, 0) / data.length
    : null
  const current = points.find((p) => p.key === hover)
  const active = large ? selected : dateKey(now)
  const summary = current ? short(current.date) : 'Daily average'
  const value = current ? current.v : average

  const displayVal = (v) =>
    masked && metric === 'spending' ? '••••' : valueText(v, metric, currency)

  return (
    <article className={'card trend ' + (large ? 'full' : '')}>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <h3>
          <TrendingUp />
          {large ? 'Daily trends' : 'Weekly trend'}
        </h3>
        {large ? (
          <div className="controls" style={{ flexWrap: 'wrap' }}>
            <div className="pills">
              {[7, 30, 90, 365, 'custom'].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={span === n}
                  onClick={() => {
                    setSpan(n)
                    choose(dateKey(now))
                  }}
                >
                  {n === 365 ? '1y' : n === 'custom' ? 'Custom' : `${n}d`}
                </button>
              ))}
            </div>
            <IconButton
              label={tableView ? 'Show chart view' : 'Show accessible table'}
              onClick={() => setTableView(!tableView)}
            >
              {tableView ? <BarChart2 size={16} /> : <Table size={16} />}
            </IconButton>
          </div>
        ) : (
          <a
            className="icon"
            aria-label="Explore insights"
            href={link('insights')}
          >
            <ArrowUpRight />
          </a>
        )}
      </div>

      {large && span === 'custom' && (
        <div
          className="row"
          style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}
        >
          <input
            type="date"
            aria-label="Range start"
            value={customStart}
            max={customEnd}
            onChange={(e) => e.target.value && setCustomStart(e.target.value)}
          />
          <span>to</span>
          <input
            type="date"
            aria-label="Range end"
            value={customEnd}
            min={customStart}
            onChange={(e) => e.target.value && setCustomEnd(e.target.value)}
          />
        </div>
      )}

      {span === 'custom' &&
        (customStart > customEnd ||
          dateKey(shift(new Date(customStart + 'T12:00:00'), 399)) <
            customEnd) && (
          <small role="alert">
            Choose an ordered range of up to 400 days. Longer ranges show the
            first 400 days.
          </small>
        )}
      <div className="row metric">
        <div>
          <small>{summary}</small>
          <div className="stat">{displayVal(value)}</div>
        </div>
        <select
          aria-label="Chart metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
        >
          {Object.entries(metrics).map(([v, k]) => (
            <option key={v} value={v}>
              {k}
            </option>
          ))}
        </select>
      </div>

      {tableView && large ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>{metrics[metric]}</th>
              </tr>
            </thead>
            <tbody>
              {points
                .slice()
                .reverse()

                .map((p) => (
                  <tr
                    key={p.key}
                    className={p.key === active ? 'active-row' : ''}
                  >
                    <td>
                      <button
                        type="button"
                        className="link"
                        onClick={() => choose(p.key)}
                      >
                        {p.key}
                      </button>
                    </td>
                    <td>{displayVal(p.v)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={'chart n' + (points.length <= 7 ? 7 : 30)}
          ref={(el) => {
            if (el && el.dataset.range !== String(points.length)) {
              el.dataset.range = String(points.length)
              el.scrollLeft = el.scrollWidth
            }
          }}
          onMouseLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
        >
          {points.map(({ key, v, date }, i, arr) => {
            const label = short(date) + ' · ' + displayVal(v)
            const bar = (
              <>
                <span className="track">
                  <i
                    style={{
                      height:
                        v === null ? '0' : Math.max(3, (v * 100) / peak) + '%',
                    }}
                  />
                </span>
                <small>
                  {arr.length <= 7
                    ? date.toLocaleDateString('en-GB', { weekday: 'short' })
                    : i % 5 === 0 || i === arr.length - 1
                      ? date.getDate()
                      : ''}
                </small>
              </>
            )
            const props = {
              className: 'column ' + (key === active ? 'active' : ''),
              onFocus: () => setHover(key),
              onMouseEnter: () => setHover(key),
              'aria-label': label,
              title: label,
            }
            return large ? (
              <button
                type="button"
                key={key}
                {...props}
                aria-pressed={active === key}
                onClick={() => {
                  choose(key)
                  setHover(key)
                }}
              >
                {bar}
              </button>
            ) : (
              <a key={key} {...props} href={link('insights') + '/' + key}>
                {bar}
              </a>
            )
          })}
        </div>
      )}

      {large && (
        <small className="muted">
          {data.length} of {points.length} days recorded · Select a bar or use
          date controls above.
          {metric === 'spending' ? ' ' + currency + ' only.' : ''}
        </small>
      )}
    </article>
  )
}

export function Insights({ db, now, initial, onUpdateDb, link, scene }) {
  const todayKey = dateKey(now)
  const [selected, choose] = useState(() =>
    validDate(initial) ? initial : todayKey,
  )
  const [reviewMode, setReviewMode] = useState('rolling')
  const [pinText, setPinText] = useState(db.pinnedChange?.text || '')
  const [editDayOpen, setEditDayOpen] = useState(false)
  const [lastUndo, setLastUndo] = useState(null)
  const [expOpen, setExpOpen] = useState(false)
  const [heatMetric, setHeatMetric] = useState('habits')

  const d = db.days[selected]
  const today = dayFor(db, todayKey)
  const currency = db.profile.currency
  const masked = db.profile.presentationMode
  const breakdown = CURRENCIES.filter((c) => d && total(d, c) > 0)

  const review = useMemo(
    () => buildWeeklyReview(db, now, reviewMode),
    [db, now, reviewMode],
  )

  const visibleObservations = review.observations.filter(
    (o) => !(db.hiddenObservations || []).includes(o.id),
  )

  // Calendar heatmap: last 35 days (5 weeks)
  const heatmapDays = useMemo(() => lastDays(db, now, 35), [db, now])
  const heatPeak = Math.max(
    1,
    ...heatmapDays.map((x) => measure(x.day, heatMetric, currency) || 0),
  )

  function stepSelected(delta) {
    const cur = new Date(selected + 'T12:00:00')
    choose(dateKey(shift(cur, delta)))
  }

  return (
    <main className="wrap insights">
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <h1>
          Your <em>insights.</em>
        </h1>
        <div className="controls" style={{ flexWrap: 'wrap' }}>
          <IconButton label="Previous day" onClick={() => stepSelected(-1)}>
            <ChevronLeft />
          </IconButton>
          <input
            type="date"
            aria-label="Pick a date"
            value={selected}
            max={todayKey}
            onChange={(e) => e.target.value && choose(e.target.value)}
          />
          <IconButton
            label="Next day"
            disabled={selected >= todayKey}
            onClick={() => stepSelected(1)}
          >
            <ChevronRight />
          </IconButton>
        </div>
      </div>

      <Trend {...{ db, now, selected, choose }} large />

      <WeekInBloom
        db={db}
        now={now}
        link={link}
        scene={scene}
        onToggleDecor={() =>
          onUpdateDb?.((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              hideBloomDecorations: !prev.profile.hideBloomDecorations,
            },
          }))
        }
      />

      <article className="card full">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <h3>
            <CalendarDays /> Period review
          </h3>
          <div className="pills">
            {[
              ['rolling', 'Last 7d vs prior 7d'],
              ['calendar-week', 'This week'],
              ['calendar-month', 'This month'],
            ].map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={reviewMode === id}
                onClick={() => setReviewMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {review.isPartial && (
          <small className="muted">
            Partial period ({review.current.daysCount} days elapsed so far).
          </small>
        )}

        <div className="review-grid">
          <div>
            <small>Logged days</small>
            <b>
              {review.current.loggedDays}/{review.current.daysCount}
            </b>
            {review.canCompare && (
              <small className="muted">prior: {review.prior.loggedDays}</small>
            )}
          </div>
          <div>
            <small>Habits completed</small>
            <b>
              {review.current.habitDone}/{review.current.habitTotal}
            </b>
            {review.canCompare && (
              <small className="muted">
                prior: {review.prior.habitDone}/{review.prior.habitTotal}
              </small>
            )}
          </div>
          <div>
            <small>Avg recorded sleep</small>
            <b>
              {review.current.avgSleep !== null
                ? `${review.current.avgSleep.toFixed(1)}h (${review.current.sleepDays}d)`
                : 'No entries'}
            </b>
          </div>
          <div>
            <small>Focus minutes</small>
            <b>{review.current.focusMinutes}m</b>
            {review.canCompare && (
              <small className="muted">
                prior: {review.prior.focusMinutes}m
              </small>
            )}
          </div>
          <div>
            <small>Spending ({currency})</small>
            <b>
              {masked
                ? '••••'
                : money(review.current.primarySpending, currency)}
            </b>
          </div>
        </div>

        {!review.canCompare && (
          <small className="muted">
            Comparison with the prior period will appear once both periods have
            at least 2 logged days.
          </small>
        )}

        {visibleObservations.length > 0 && (
          <div className="obs-list">
            {visibleObservations.map((o) => (
              <div className="row line" key={o.id}>
                <div>
                  <p style={{ fontSize: 14 }}>{o.text}</p>
                  <small className="muted">{o.calc}</small>
                </div>
                {onUpdateDb && (
                  <IconButton
                    label="Hide observation"
                    onClick={() =>
                      onUpdateDb((prev) => ({
                        ...prev,
                        hiddenObservations: [
                          ...(prev.hiddenObservations || []),
                          o.id,
                        ],
                      }))
                    }
                  >
                    <EyeOff size={14} />
                  </IconButton>
                )}
              </div>
            ))}
          </div>
        )}

        {onUpdateDb && (
          <form
            className="row"
            style={{ marginTop: 10 }}
            onSubmit={(e) => {
              e.preventDefault()
              onUpdateDb((prev) => ({
                ...prev,
                pinnedChange: { text: pinText.trim(), date: todayKey },
              }))
            }}
          >
            <input
              aria-label="One change to try next week"
              placeholder="Pin one change to try next week..."
              value={pinText}
              onChange={(e) => setPinText(e.target.value)}
            />
            <button
              type="submit"
              className="btn outline"
              style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
            >
              <Pin size={14} /> Pin
            </button>
          </form>
        )}
      </article>

      <div className="insight-cols">
        <article className="card">
          <div className="row">
            <h3>
              <CalendarDays />
              {new Date(selected + 'T12:00:00').toLocaleDateString('en-GB', {
                dateStyle: 'full',
              })}
            </h3>
            {onUpdateDb && (
              <div className="controls">
                {lastUndo &&
                  lastUndo.key === selected &&
                  lastUndo.after === d && (
                    <IconButton
                      label="Undo last day edit"
                      onClick={() => {
                        onUpdateDb((prev) => {
                          const days = { ...prev.days }
                          if (lastUndo.prev) days[selected] = lastUndo.prev
                          else delete days[selected]
                          return { ...prev, days }
                        })
                        setLastUndo(null)
                      }}
                    >
                      <RotateCcw size={15} />
                    </IconButton>
                  )}
                <IconButton
                  label="Edit this day’s record"
                  onClick={() => setEditDayOpen(true)}
                >
                  <Pencil size={15} />
                </IconButton>
              </div>
            )}
          </div>
          {!d ? (
            <p className="muted">No entries on this day.</p>
          ) : (
            <>
              <div className="summary">
                {Object.keys(baseMetrics)
                  .filter((k) => k !== 'spending')
                  .map((k) => (
                    <div key={k}>
                      <small>{baseMetrics[k]}</small>
                      <b>{valueText(measure(d, k), k)}</b>
                    </div>
                  ))}
              </div>
              {d.habits.map((h) => (
                <p key={h.id} className="history-item">
                  {h.done ? <Check size={16} /> : <span>○</span>}
                  {h.label}
                </p>
              ))}
              <h4>Spending</h4>
              {!breakdown.length && <small>No expenses logged.</small>}
              {breakdown.map((c) => (
                <div key={c}>
                  <strong>{masked ? '••••' : money(total(d, c), c)}</strong>
                  {CATEGORIES.map((cat) => {
                    const cost = d.expenses
                      .filter((e) => e.cat === cat && e.currency === c)
                      .reduce((a, e) => a + e.cents, 0)
                    return (
                      cost > 0 && (
                        <div className="cost" key={cat}>
                          <span>{cat}</span>
                          <progress
                            aria-label={cat}
                            value={cost}
                            max={total(d, c)}
                          />
                          <b>{masked ? '••••' : money(cost, c)}</b>
                        </div>
                      )
                    )
                  })}
                </div>
              ))}
              <h4>
                <NotebookPen size={17} /> Journal
              </h4>
              <p className="note">
                {masked ? '••••••' : d.note || 'No entry yet.'}
              </p>
            </>
          )}
        </article>

        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <article className="card">
            <div className="row">
              <h3>
                <Flame /> 5-week heatmap
              </h3>
              <select
                aria-label="Heatmap metric"
                value={heatMetric}
                onChange={(e) => setHeatMetric(e.target.value)}
              >
                {Object.entries(baseMetrics).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div
              className="heatmap-grid"
              role="group"
              aria-label="35-day heatmap"
            >
              {heatmapDays.map((item) => {
                const v = measure(item.day, heatMetric, currency)
                const lvl =
                  v === null
                    ? 'miss'
                    : v === 0
                      ? 'zero'
                      : v / heatPeak > 0.6
                        ? 'high'
                        : 'low'
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`heat-cell ${lvl} ${item.key === selected ? 'sel' : ''}`}
                    title={`${item.key}: ${masked && heatMetric === 'spending' ? '••••' : valueText(v, heatMetric, currency)}`}
                    aria-label={`${item.key}: ${masked && heatMetric === 'spending' ? '••••' : valueText(v, heatMetric, currency)}`}
                    onClick={() => choose(item.key)}
                  />
                )
              })}
            </div>
            <div className="bloom-legend" style={{ marginTop: 8 }}>
              <span>
                <i className="heat-swatch miss" /> Missing
              </span>
              <span>
                <i className="heat-swatch zero" /> Zero
              </span>
              <span>
                <i className="heat-swatch low" /> Low
              </span>
              <span>
                <i className="heat-swatch high" /> High
              </span>
            </div>
          </article>

          <article className="card">
            <h3>
              <Flame />
              Habit streaks
            </h3>
            <p className="muted">
              Consecutive days through today or yesterday.
            </p>
            {!today.habits.length && (
              <small>Add a habit on Today to begin.</small>
            )}
            {today.habits.map((h) => {
              const info = streakInfo(db, now, h.id)
              return (
                <div key={h.id} className="row line" title={info.reason}>
                  <span>{h.label}</span>
                  <b>{info.count}d</b>
                </div>
              )
            })}
          </article>

          <article className="card">
            <div className="row">
              <h3>
                <FlaskConical /> Personal experiments
              </h3>
              {onUpdateDb && (
                <button
                  type="button"
                  className="link"
                  onClick={() => setExpOpen(true)}
                >
                  + New
                </button>
              )}
            </div>
            {!(db.experiments || []).length && (
              <p className="muted" style={{ fontSize: 13 }}>
                Compare a baseline period with a trial period on your own data.
              </p>
            )}
            {(db.experiments || []).map((exp) => {
              const res = evaluateExperiment(db, exp)
              return (
                <div key={exp.id} className="exp-box">
                  <strong>{exp.title}</strong>
                  <small className="muted">
                    Outcome: {baseMetrics[exp.outcome] || exp.outcome} · Min{' '}
                    {res.minDays} valid days/group
                  </small>
                  {res.sufficient ? (
                    <p style={{ fontSize: 13, marginTop: 4 }}>
                      Baseline ({res.baseCount}d):{' '}
                      <b>{res.baseAvg.toFixed(1)}</b> vs Trial ({res.trialCount}
                      d): <b>{res.trialAvg.toFixed(1)}</b>
                    </p>
                  ) : (
                    <small className="muted">
                      Insufficient valid days (baseline {res.baseCount}/
                      {res.minDays}, trial {res.trialCount}/{res.minDays}).
                    </small>
                  )}
                </div>
              )
            })}
          </article>
        </div>
      </div>

      {editDayOpen && onUpdateDb && (
        <Dialog
          title={`Edit record · ${selected}`}
          close={() => setEditDayOpen(false)}
        >
          <p className="muted">
            Correcting a past record updates your saved snapshot for {selected}.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const prevDay = dayFor(db, selected)

              const nextWater = Number(f.get('water'))
              const nextSteps =
                f.get('steps') === '' ? null : Number(f.get('steps'))
              const nextSleep =
                f.get('sleep') === '' ? null : Number(f.get('sleep'))
              const corrected = {
                ...prevDay,
                water: nextWater,
                waterLogs: nextWater === prevDay.water ? prevDay.waterLogs : [],
                steps: nextSteps,
                sleep: nextSleep,
                sleepRange:
                  nextSleep === prevDay.sleep ? prevDay.sleepRange : null,
                note: f.get('note'),
              }
              setLastUndo({ key: selected, prev: d, after: corrected })
              onUpdateDb((prev) => ({
                ...prev,
                days: { ...prev.days, [selected]: corrected },
              }))
              setEditDayOpen(false)
            }}
          >
            <div className="fieldpair goals">
              <label>
                Water
                <input
                  name="water"
                  type="number"
                  min="0"
                  max="1000"
                  defaultValue={d?.water ?? 0}
                />
              </label>
              <label>
                Sleep (h)
                <input
                  name="sleep"
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  defaultValue={d?.sleep ?? ''}
                />
              </label>
              <label>
                Steps
                <input
                  name="steps"
                  type="number"
                  min="0"
                  max="10000000"
                  defaultValue={d?.steps ?? ''}
                />
              </label>
            </div>
            <label>
              Journal note
              <textarea
                maxLength={2400}
                name="note"
                rows={3}
                defaultValue={d?.note || ''}
              />
            </label>
            <button className="btn solid">Save correction</button>
          </form>
        </Dialog>
      )}

      {expOpen && onUpdateDb && (
        <Dialog title="New personal experiment" close={() => setExpOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              onUpdateDb((prev) => ({
                ...prev,
                experiments: [
                  ...(prev.experiments || []),
                  {
                    id: uid(),
                    title: f.get('title').trim(),
                    outcome: f.get('outcome'),
                    baselineStart: f.get('bStart'),
                    baselineEnd: f.get('bEnd'),
                    trialStart: f.get('tStart'),
                    trialEnd: f.get('tEnd'),
                    minDays: Number(f.get('minDays')) || 3,
                  },
                ],
              }))
              setExpOpen(false)
            }}
          >
            <label>
              Question / hypothesis
              <input
                name="title"
                required
                placeholder="Does evening planning raise focus minutes?"
              />
            </label>
            <label>
              Outcome metric
              <select name="outcome" defaultValue="focus">
                {Object.entries(baseMetrics).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </label>
            <div className="fieldpair">
              <label>
                Baseline start
                <input
                  name="bStart"
                  type="date"
                  required
                  defaultValue={dateKey(shift(now, -14))}
                />
              </label>
              <label>
                Baseline end
                <input
                  name="bEnd"
                  type="date"
                  required
                  defaultValue={dateKey(shift(now, -8))}
                />
              </label>
            </div>
            <div className="fieldpair">
              <label>
                Trial start
                <input
                  name="tStart"
                  type="date"
                  required
                  defaultValue={dateKey(shift(now, -7))}
                />
              </label>
              <label>
                Trial end
                <input
                  name="tEnd"
                  type="date"
                  required
                  defaultValue={todayKey}
                />
              </label>
            </div>
            <label>
              Minimum valid days per group
              <input
                name="minDays"
                type="number"
                min="2"
                max="30"
                defaultValue="3"
              />
            </label>
            <button className="btn solid">Create experiment</button>
          </form>
        </Dialog>
      )}
    </main>
  )
}
