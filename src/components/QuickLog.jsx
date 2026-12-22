import { useState, useMemo } from 'react'
import { Search, Plus, ArrowUpRight, Check } from 'lucide-react'
import { Dialog } from './Common'
import { parseEntries } from '../quick'
import { WIDGETS } from '../model'

export function QuickLog({
  db,
  now,
  onApplyEntries,
  onPrepareFocus,
  onOpenCustomize,
  onJumpDate,
  onFindWidget,
  link,
  close,
}) {
  const [mode, setMode] = useState('log') // 'log' | 'search'
  const [raw, setRaw] = useState('')
  const [query, setQuery] = useState('')
  const [searchJournal, setSearchJournal] = useState(false)
  const [selectedIds, setSelectedIds] = useState(null)
  const [ambiguousChoices, setAmbiguousChoices] = useState({})

  const parsed = useMemo(
    () => parseEntries(raw, db, now, selectedIds),
    [raw, db, now, selectedIds],
  )
  const validItems = parsed.filter((x) => x.valid)

  const isSelected = (idx) =>
    selectedIds === null ? true : selectedIds.includes(idx)

  function toggleIdx(idx) {
    const base =
      selectedIds === null ? parsed.map((_, i) => i) : [...selectedIds]
    setSelectedIds(
      base.includes(idx) ? base.filter((x) => x !== idx) : [...base, idx],
    )
  }

  function handleSubmit(e) {
    e.preventDefault()
    const chosen = parsed
      .map((item, idx) => ({ item, idx }))
      .filter(({ item, idx }) => item.valid && isSelected(idx))
      .map(({ item, idx }) => {
        if (item.kind === 'habit-ambiguous') {
          const picked = ambiguousChoices[idx] || item.candidates[0]?.id
          return {
            ...item,
            kind: 'habit',
            habitId: picked,
          }
        }
        return item
      })

    if (!chosen.length) return
    const focusCmd = chosen.find((c) => c.kind === 'focus')
    const mutations = chosen.filter((c) => c.kind !== 'focus')
    if (mutations.length) onApplyEntries(mutations)
    if (focusCmd) {
      onPrepareFocus(focusCmd.minutes, focusCmd.task)
    }
    close()
  }

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    const actions = [
      {
        type: 'Action',
        label: 'Open Today',
        run: () => (location.hash = link('today')),
      },
      {
        type: 'Action',
        label: 'Open Insights',
        run: () => (location.hash = link('insights')),
      },
      {
        type: 'Action',
        label: 'Open Focus timer',
        run: () => (location.hash = link('focus')),
      },
      {
        type: 'Action',
        label: 'Customize dashboard & mood',
        run: () => onOpenCustomize(),
      },
    ]
    const widgets = WIDGETS.map((w) => ({
      type: 'Widget',
      label: w,
      run: () => onFindWidget(w),
    }))
    const tasks = (db.tasks || [])
      .filter((t) => !t.archived)
      .map((t) => ({
        type: 'Task',
        label: t.title + (t.due ? ' · ' + t.due : ''),
        run: () => onFindWidget('Tasks & Timeline'),
      }))
    const dates = Object.keys(db.days || {})
      .sort()
      .reverse()
      .slice(0, 60)
      .map((k) => ({
        type: 'Date',
        label: k,
        run: () => onJumpDate(k),
      }))
    const journalHits = searchJournal
      ? Object.entries(db.days || {})
          .filter(([, d]) => (d.note || '').trim())
          .map(([k, d]) => ({
            type: 'Journal',
            label: `${k}: ${d.note.slice(0, 60)}`,
            run: () => onJumpDate(k),
          }))
      : []

    const all = [...actions, ...widgets, ...tasks, ...dates, ...journalHits]
    if (!q) return all.slice(0, 10)
    return all
      .filter((item) => item.label.toLowerCase().includes(q))
      .slice(0, 14)
  }, [
    query,
    db,
    searchJournal,
    onOpenCustomize,
    onJumpDate,
    onFindWidget,
    link,
  ])

  return (
    <Dialog title="Quick log & Command palette" close={close}>
      <div className="pills" style={{ marginBottom: 12 }}>
        <button
          type="button"
          aria-pressed={mode === 'log'}
          onClick={() => setMode('log')}
        >
          <Plus size={15} /> Quick log
        </button>
        <button
          type="button"
          aria-pressed={mode === 'search'}
          onClick={() => setMode('search')}
        >
          <Search size={15} /> Search
        </button>
      </div>

      {mode === 'log' ? (
        <>
          <p>
            Type one or more lines, or join commands with <code>+</code>.
            Preview changes before saving.
          </p>
          <form onSubmit={handleSubmit}>
            <label>
              Entries
              <textarea
                rows={3}
                placeholder={
                  'water 1 + note Finished chapter 3\nsteps +500\nspent ₹150 on lunch #food yesterday'
                }
                value={raw}
                onChange={(e) => {
                  setAmbiguousChoices({})
                  setRaw(e.target.value)
                  setSelectedIds(null)
                }}
                maxLength={1200}
                autoFocus
              />
            </label>
            <div className="examples">
              {[
                'water 2',
                'steps +500',
                'slept 7h 30m',
                'spent ₹150 on lunch #food yesterday',
                'task revise arrays 25m tomorrow',
                'focus 25m on reading',
                'water 1 + note Finished chapter 3',
              ].map((text) => (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds(null)
                    setAmbiguousChoices({})
                    setRaw(text)
                  }}
                  key={text}
                >
                  {text}
                </button>
              ))}
            </div>

            {parsed.length > 0 && (
              <div className="preview-list" role="status" aria-live="polite">
                {parsed.map((item, idx) => (
                  <div
                    key={idx}
                    className={'preview-row ' + (item.valid ? 'ok' : 'err')}
                  >
                    {item.valid ? (
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={isSelected(idx)}
                          onChange={() => toggleIdx(idx)}
                        />
                        <span>{item.label}</span>
                      </label>
                    ) : (
                      <span>{item.error}</span>
                    )}
                    {item.kind === 'habit-ambiguous' && (
                      <select
                        aria-label="Choose matching habit"
                        value={ambiguousChoices[idx] || item.candidates[0]?.id}
                        onChange={(e) =>
                          setAmbiguousChoices((prev) => ({
                            ...prev,
                            [idx]: e.target.value,
                          }))
                        }
                      >
                        {item.candidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!parsed.length && (
              <p role="status" className="muted">
                Your preview will appear here. Supports water, steps, sleep,
                spent, note, task, focus and done.
              </p>
            )}

            <button
              disabled={
                !validItems.some((_, i) => {
                  const origIdx = parsed.indexOf(validItems[i])
                  return isSelected(origIdx)
                })
              }
              className="btn solid"
            >
              <Check size={16} /> Save{' '}
              {validItems.length > 1 ? 'selected entries' : 'entry'}
            </button>
          </form>
        </>
      ) : (
        <div className="palette-search">
          <label>
            Find actions, widgets, tasks or dates
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search..."
            />
          </label>
          <label className="check" style={{ marginTop: 8 }}>
            <input
              type="checkbox"
              checked={searchJournal}
              onChange={(e) => setSearchJournal(e.target.checked)}
            />
            Include private journal text in search
          </label>
          <div className="search-results">
            {searchResults.map((r, i) => (
              <button
                type="button"
                key={i}
                className="row line"
                onClick={() => {
                  close()
                  r.run()
                }}
              >
                <span>
                  <small className="tag">{r.type}</small>{' '}
                  {db.profile.presentationMode && r.type === 'Journal'
                    ? `${r.label.split(':')[0]}: ••••••`
                    : r.label}
                </span>
                <ArrowUpRight size={15} />
              </button>
            ))}
            {!searchResults.length && (
              <p className="muted">No matching items found.</p>
            )}
          </div>
        </div>
      )}
    </Dialog>
  )
}
