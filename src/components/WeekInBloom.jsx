import { useState } from 'react'
import { Sparkles, Download, Eye, EyeOff, ArrowUpRight } from 'lucide-react'
import { Dialog, IconButton } from './Common'
import { SCENES, dateKey } from '../model'
import { weekInBloomPoints } from '../insightsEngine'

const POSITIONS = {
  meadow: [
    [16, 80],
    [28, 76],
    [40, 82],
    [52, 74],
    [64, 79],
    [76, 70],
    [86, 65],
  ],
  coast: [
    [15, 76],
    [27, 72],
    [39, 77],
    [51, 71],
    [63, 75],
    [75, 70],
    [87, 74],
  ],
  alpine: [
    [14, 24],
    [26, 18],
    [39, 27],
    [51, 16],
    [64, 25],
    [76, 19],
    [87, 28],
  ],
}

export function WeekInBloom({
  db,
  now,
  link,
  onToggleDecor,
  scene = db.profile.scene,
  compact = false,
}) {
  const [selectedKey, setSelectedKey] = useState(dateKey(now))
  const [postcardOpen, setPostcardOpen] = useState(false)
  const [includeHabits, setIncludeHabits] = useState(true)
  const [includeFocus, setIncludeFocus] = useState(true)
  const [includeSleep, setIncludeSleep] = useState(false)

  const hideDecor = db.profile.hideBloomDecorations
  const points = weekInBloomPoints(db, now)
  const coords = POSITIONS[scene] || POSITIONS.meadow
  const selectedPoint =
    points.find((p) => p.key === selectedKey) || points[points.length - 1]

  const totalHabitsDone = points.reduce(
    (s, p) => s + (p.day?.habits?.filter((h) => h.done).length || 0),
    0,
  )
  const totalFocus = points.reduce((s, p) => s + (p.day?.focus || 0), 0)
  const sleepDays = points.filter(
    (p) => p.day?.sleep !== null && p.day?.sleep !== undefined,
  )
  const avgSleep = sleepDays.length
    ? (
        sleepDays.reduce((s, p) => s + p.day.sleep, 0) / sleepDays.length
      ).toFixed(1)
    : null

  function downloadPostcard() {
    const startLabel = points[0].date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })
    const endLabel = points[6].date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    const lines = [
      includeHabits ? `${totalHabitsDone} habits completed` : null,
      includeFocus ? `${totalFocus} focus minutes` : null,
      includeSleep && avgSleep ? `${avgSleep}h avg sleep` : null,
    ].filter(Boolean)

    const bg =
      scene === 'alpine' ? '#101830' : scene === 'coast' ? '#FFF6ED' : '#F7F8F2'
    const ink =
      scene === 'alpine' ? '#F6F6FF' : scene === 'coast' ? '#482F27' : '#173C2E'
    const accent =
      scene === 'alpine' ? '#C3CAFF' : scene === 'coast' ? '#994222' : '#346945'

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440">
      <rect width="800" height="440" rx="24" fill="${bg}"/>
      <text x="48" y="64" font-family="Georgia, serif" font-size="34" fill="${ink}">Week in bloom</text>
      <text x="48" y="96" font-family="sans-serif" font-size="15" fill="${accent}">${startLabel} – ${endLabel} · ${SCENES.find((s) => s.id === scene)?.name}</text>
      ${points
        .map((p, i) => {
          const x = 90 + i * 102
          const y = 210 + (i % 2 === 0 ? -12 : 12)
          const r = p.recorded ? 16 : 9
          const fill = p.recorded ? accent : 'none'
          const stroke = accent
          return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
            <text x="${x}" y="${y + 42}" text-anchor="middle" font-family="sans-serif" font-size="13" fill="${ink}">${p.date.toLocaleDateString('en-GB', { weekday: 'short' })}</text>`
        })
        .join('')}
      <text x="48" y="336" font-family="sans-serif" font-size="18" fill="${ink}">${lines.join('  ·  ') || 'Seven days on the calendar'}</text>
      <text x="48" y="396" font-family="sans-serif" font-size="12" letter-spacing="2" fill="${accent}">DAYNITY · MADE BY RHLIVERSE</text>
    </svg>`

    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `Daynity-Week-${points[6].key}.svg`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  return (
    <article className={'card bloom-card ' + (compact ? '' : 'full')}>
      <div className="row">
        <h3>
          <Sparkles /> Week in bloom
        </h3>
        <div className="controls">
          {onToggleDecor && (
            <IconButton
              label={
                hideDecor
                  ? 'Show decorative landscape details'
                  : 'Hide decorative landscape details'
              }
              onClick={onToggleDecor}
            >
              {hideDecor ? <Eye /> : <EyeOff />}
            </IconButton>
          )}
          <button
            type="button"
            className="btn outline"
            style={{ minHeight: 34, padding: '0 12px', fontSize: 13 }}
            onClick={() => setPostcardOpen(true)}
          >
            <Download size={14} /> Postcard
          </button>
        </div>
      </div>

      {!hideDecor && (
        <div className="bloom-canvas">
          <img
            src={SCENES.find((s) => s.id === scene)?.src}
            alt=""
            loading="lazy"
          />
          <svg
            className="bloom-overlay"
            viewBox="0 0 400 100"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            {points.map((p, i) => {
              const [px, py] = coords[i]
              const cx = px * 4
              const cy = py
              const isSel = p.key === selectedKey
              return (
                <g key={p.key}>
                  {p.hasFocus && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSel ? 9 : 7}
                      fill="rgba(255, 224, 130, 0.45)"
                    />
                  )}
                  {p.recorded ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSel ? 5.5 : 4}
                      fill={isSel ? '#ffffff' : '#ffd166'}
                      stroke="#173c2e"
                      strokeWidth="1"
                    />
                  ) : (
                    <rect
                      x={cx - 3.5}
                      y={cy - 3.5}
                      width="7"
                      height="7"
                      rx="1.2"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                  )}
                </g>
              )
            })}
          </svg>
        </div>
      )}

      <div className="bloom-legend" aria-label="Legend">
        <span>
          <i className="leg-dot unrecorded" /> Unrecorded
        </span>
        <span>
          <i className="leg-dot recorded" /> Recorded
        </span>
        <span>
          <i className="leg-dot selected" /> Selected
        </span>
      </div>

      <div
        className="bloom-days"
        role="group"
        aria-label="Seven-day landscape points"
      >
        {points.map((p) => {
          const isSel = p.key === selectedKey
          return (
            <button
              key={p.key}
              type="button"

              aria-pressed={isSel}
              className={'bloom-day-btn ' + (isSel ? 'active' : '')}
              onClick={() => setSelectedKey(p.key)}
            >
              <span>
                {p.date.toLocaleDateString('en-GB', { weekday: 'short' })}
              </span>
              <small>
                {p.recorded
                  ? `${p.day.habits.filter((h) => h.done).length}h · ${p.day.focus || 0}m`
                  : 'Empty'}
              </small>
            </button>
          )
        })}
      </div>

      <div className="row" style={{ marginTop: 8 }}>
        <small className="muted">
          {selectedPoint.date.toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          })}
          :{' '}
          {selectedPoint.recorded
            ? `${selectedPoint.day.habits.filter((h) => h.done).length} habits, ${selectedPoint.day.water} water, ${selectedPoint.day.focus || 0}m focus`
            : 'No entries recorded'}
        </small>
        <a className="link" href={link('insights') + '/' + selectedPoint.key}>
          Open day <ArrowUpRight size={14} />
        </a>
      </div>

      {postcardOpen && (
        <Dialog
          title="Weekly postcard preview"
          close={() => setPostcardOpen(false)}
        >
          <p className="muted">
            Exports locally as an SVG postcard. Names, birth dates, journal
            text, task titles and spending are excluded by default.
          </p>
          <div className="postcard-preview">
            <strong>Week in bloom</strong>
            <small>
              {points[0].date.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
              })}{' '}
              –{' '}
              {points[6].date.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              · {SCENES.find((s) => s.id === scene)?.name}
            </small>
            <div
              className="row"
              style={{
                marginTop: 10,
                justifyContent: 'flex-start',
                flexWrap: 'wrap',
              }}
            >
              {includeHabits && (
                <span className="tag">{totalHabitsDone} habits</span>
              )}
              {includeFocus && <span className="tag">{totalFocus}m focus</span>}
              {includeSleep && avgSleep && (
                <span className="tag">{avgSleep}h avg sleep</span>
              )}
            </div>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={includeHabits}
              onChange={(e) => setIncludeHabits(e.target.checked)}
            />
            Include completed habit count
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={includeFocus}
              onChange={(e) => setIncludeFocus(e.target.checked)}
            />
            Include focus minutes
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={includeSleep}
              onChange={(e) => setIncludeSleep(e.target.checked)}
            />
            Include average sleep
          </label>
          <button
            type="button"
            className="btn solid"
            onClick={downloadPostcard}
          >
            <Download size={16} /> Download postcard
          </button>
        </Dialog>
      )}
    </article>
  )
}
