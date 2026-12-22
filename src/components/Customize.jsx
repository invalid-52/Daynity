import { useState, useMemo } from 'react'
import {
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  Trash2,
  Plus,
} from 'lucide-react'
import { Dialog, IconButton, Picker } from './Common'
import {
  CURRENCIES,
  DEFAULT_PROFILE,
  SCENES,
  WIDGETS,
  WIDGET_INFO,
  csvCell,
  dateKey,
  mergeBackups,
  uid,
  validate,
  upgradeV1toV2,
} from '../model'
import {
  NAMED_LAYOUTS,
  applyMoodProposals,
  parseMoodPrompt,
  fixedScene,
  sceneForNow,
} from '../personalize'

export function Customize({
  db,
  now,
  save,
  close,
  demo,
  onStartTour,
  findWidget,
}) {
  const [tab, setTab] = useState(findWidget ? 'Widgets' : 'Mood')
  const [p, set] = useState(db.profile)
  const [error, warn] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  // Mood / Describe my dashboard state
  const [moodText, setMoodText] = useState(db.profile.moodPrompt || '')
  const [disabledProps, setDisabledProps] = useState({})
  const [undoProfile, setUndoProfile] = useState(null)

  // Widget library search & custom tracker builder
  const [widgetQuery, setWidgetQuery] = useState(findWidget || '')
  const [trackerName, setTrackerName] = useState('')
  const [trackerType, setTrackerType] = useState('count')
  const [trackerUnit, setTrackerUnit] = useState('')

  // Data tab CSV & restore preview
  const [restorePreview, setRestorePreview] = useState(null)
  const [csvPreviewOpen, setCsvPreviewOpen] = useState(false)

  const scene = sceneForNow(p, now)
  const change = (patch) => set((old) => ({ ...old, ...patch }))

  const moodAnalysis = useMemo(
    () => parseMoodPrompt(moodText, p),
    [moodText, p],
  )
  const activeProposals = moodAnalysis.proposals.map((prop) => ({
    ...prop,
    enabled: disabledProps[prop.id] !== false,
  }))
  const previewProfile = useMemo(
    () => applyMoodProposals(p, activeProposals),
    [p, activeProposals],
  )

  function applyMood() {
    setUndoProfile(p)
    set({ ...previewProfile, moodPrompt: moodText })
    setStatusMsg('Preview applied. Click Save changes to keep it.')
  }

  function applyNamedLayout(name) {
    const tpl = NAMED_LAYOUTS[name]
    if (!tpl) return
    setUndoProfile(p)
    const rest = WIDGETS.filter((w) => !tpl.topWidgets.includes(w))
    change({
      ...fixedScene(p, tpl.scene),
      order: [...tpl.topWidgets, ...rest],
      hidden: tpl.hidden,
      density: tpl.density,
      textScale: tpl.textScale,
      activeLayout: name,
    })
    setStatusMsg(`Loaded "${name}" layout. Click Save changes to keep it.`)
  }

  function move(i, by) {
    const order = [...p.order]
    order.splice(i + by, 0, ...order.splice(i, 1))
    change({ order })
  }

  function submit(e) {
    e.preventDefault()
    const profile = {
      ...p,
      name: p.name.trim(),
      namePromptDone: true,
      phrase: p.phrase.trim(),
    }
    if (
      !validate({ ...db, profile }) ||
      (profile.birthday && profile.birthday > dateKey(new Date()))
    ) {
      warn('Check your birthday and goals under Personal.')
      setTab('Personal')
      return
    }
    save({ ...db, profile })
    close()
  }

  function downloadJson() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }),
    )
    a.download = 'Daynity-' + dateKey(new Date()) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  function buildCsvRows() {
    const rows = [['Date', 'Description', 'Category', 'Amount', 'Currency']]
    for (const [k, d] of Object.entries(db.days || {}).sort()) {
      for (const e of d.expenses || []) {
        rows.push([k, e.desc, e.cat, (e.cents / 100).toFixed(2), e.currency])
      }
    }
    return rows
  }

  function downloadCsv() {
    const rows = buildCsvRows()
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    )
    a.download = 'Daynity-Expenses-' + dateKey(new Date()) + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  async function handleFileSelect(e) {
    const file = e.target.files[0]
    e.target.value = ''
    setRestorePreview(null)
    if (!file) return
    try {
      if (file.size > 10000000) throw Error()
      const data = JSON.parse(await file.text())
      if (!validate(data)) throw Error()
      setRestorePreview({
        data: upgradeV1toV2(data),
        daysCount: Object.keys(data.days || {}).length,
      })
      warn('')
    } catch {
      warn(
        'Choose a valid Daynity JSON backup under 10 MB. Your current data is unchanged.',
      )
    }
  }

  const number = (title, k, max, step = 1) => (
    <label>
      {title}
      <input
        type="number"
        min="1"
        max={max}
        required
        step={step}
        value={p[k]}
        onChange={(e) =>
          change({ [k]: e.target.value === '' ? '' : Number(e.target.value) })
        }
      />
    </label>
  )

  const filteredWidgets = p.order.filter(
    (w) =>
      w.toLowerCase().includes(widgetQuery.toLowerCase()) ||
      (WIDGET_INFO[w] || '').toLowerCase().includes(widgetQuery.toLowerCase()),
  )

  return (
    <Dialog title="Customize" close={close} wide>
      <div className="pills" style={{ flexWrap: 'wrap' }}>
        {['Mood', 'Personal', 'Widgets', 'Data'].map((t) => (
          <button
            type="button"
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              setTab(t)
              warn('')
            }}
          >
            {t === 'Mood' ? 'Set the mood' : t}
          </button>
        ))}
      </div>

      <form onSubmit={submit}>
        {tab === 'Mood' && (
          <div className="mood-tab">
            <label>
              Describe my dashboard (Set the mood)
              <input
                value={moodText}
                onChange={(e) => {
                  setMoodText(e.target.value)
                  setDisabledProps({})
                }}
                placeholder="e.g. calm, green, slow morning · or · quiet night, deep focus"
              />
            </label>
            <div className="examples">
              {[
                'calm, green, slow morning',
                'warm, energetic, move',
                'quiet night, deep focus',
                'Minimal, hide money, keep my journal',
              ].map((sample) => (
                <button
                  type="button"
                  key={sample}
                  onClick={() => {
                    setMoodText(sample)
                    setDisabledProps({})
                  }}
                >
                  {sample}
                </button>
              ))}
            </div>

            {moodText.trim() && (
              <div className="mood-preview-box">
                <div className="row">
                  <strong>
                    <Sparkles size={14} /> Proposed changes (deterministic local
                    rules)
                  </strong>
                  <small className="tag">
                    {
                      SCENES.find(
                        (s) => s.id === sceneForNow(previewProfile, now),
                      )?.name
                    }
                  </small>
                </div>

                {moodAnalysis.proposals.length > 0 ? (
                  <div className="habitlist" style={{ marginTop: 6 }}>
                    {activeProposals.map((prop) => (
                      <label className="check" key={prop.id}>
                        <input
                          type="checkbox"
                          checked={prop.enabled}
                          onChange={(e) =>
                            setDisabledProps((prev) => ({
                              ...prev,
                              [prop.id]: e.target.checked,
                            }))
                          }
                        />
                        <span>{prop.label}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div style={{ marginTop: 6 }}>
                    <p className="muted" style={{ fontSize: 13 }}>
                      {moodAnalysis.notes[0]}
                    </p>
                    <div className="pills" style={{ marginTop: 6 }}>
                      {SCENES.map((s) => (
                        <button
                          type="button"
                          key={s.id}
                          aria-pressed={scene === s.id}
                          onClick={() => change(fixedScene(p, s.id))}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {moodAnalysis.unknownWords.length > 0 && (
                  <small
                    className="muted"
                    style={{ display: 'block', marginTop: 6 }}
                  >
                    Unrecognized words kept neutral:{' '}
                    {moodAnalysis.unknownWords.join(', ')}
                  </small>
                )}

                <div className="row" style={{ marginTop: 10 }}>
                  {moodAnalysis.proposals.length > 0 && (
                    <button
                      type="button"
                      className="btn outline"
                      style={{ minHeight: 36, padding: '0 14px', fontSize: 13 }}
                      onClick={applyMood}
                    >
                      Apply preview
                    </button>
                  )}
                  {undoProfile && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        set(undoProfile)
                        setUndoProfile(null)
                        setStatusMsg('Undid last preset.')
                      }}
                    >
                      <RotateCcw size={13} /> Undo last preset
                    </button>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <small className="muted">Named layouts (presentation only)</small>
              <div className="pills" style={{ marginTop: 6, flexWrap: 'wrap' }}>
                {Object.keys(NAMED_LAYOUTS).map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={p.activeLayout === name}
                    onClick={() => applyNamedLayout(name)}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setUndoProfile(p)
                    set({
                      ...DEFAULT_PROFILE,
                      name: p.name,
                      phrase: p.phrase,
                      birthday: p.birthday,
                    })
                    setStatusMsg('Reset layout to defaults.')
                  }}
                >
                  Reset defaults
                </button>
              </div>
            </div>

            <label className="check" style={{ marginTop: 10 }}>
              <input
                type="checkbox"
                checked={Boolean(p.scheduleScenes?.enabled)}
                onChange={(e) =>
                  change({
                    scene,
                    scheduleScenes: {
                      ...(p.scheduleScenes || DEFAULT_PROFILE.scheduleScenes),
                      enabled: e.target.checked,
                    },
                  })
                }
              />
              Auto-switch scene by local time
            </label>
            <small className="muted">
              Choosing a scene turns off automatic switching.
            </small>
          </div>
        )}

        {tab === 'Personal' && (
          <>
            <label>
              First name
              <input
                value={p.name}
                placeholder="Your name"
                maxLength={32}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label>
              In your own words (daily reminder)
              <input
                value={p.phrase}
                placeholder="Your daily reminder"
                maxLength={96}
                onChange={(e) => change({ phrase: e.target.value })}
              />
            </label>
            <Picker scene={scene} select={(id) => change(fixedScene(p, id))} />
            <div className="fieldpair">
              <label>
                Birthday (optional)
                <input
                  type="date"
                  value={p.birthday}
                  min="1000-01-01"
                  max={dateKey(new Date())}
                  onChange={(e) => change({ birthday: e.target.value })}
                />
              </label>
              <label>
                New expenses
                <select
                  value={p.currency}
                  onChange={(e) => change({ currency: e.target.value })}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="fieldpair goals">
              {number('Glasses', 'waterGoal', 16)}
              {number('Sleep (h)', 'sleepGoal', 24, 0.5)}
              {number('Steps', 'stepGoal', 1000000)}
            </div>
            <div className="fieldpair">
              <label>
                Glass size (ml)
                <input
                  type="number"
                  min="50"
                  max="1000"
                  step="10"
                  value={p.glassMl || 250}
                  onChange={(e) =>
                    change({ glassMl: Number(e.target.value) || 250 })
                  }
                />
              </label>
              <label>
                Appearance
                <select
                  value={p.appearance || 'scene'}
                  onChange={(e) => change({ appearance: e.target.value })}
                >
                  <option value="scene">Follow scene</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </label>
            </div>
            <div className="fieldpair">
              <label>
                Text scale
                <select
                  value={p.textScale || 'normal'}
                  onChange={(e) => change({ textScale: e.target.value })}
                >
                  <option value="normal">Standard</option>
                  <option value="large">Larger</option>
                </select>
              </label>
              <label>
                Start of week
                <select
                  value={p.weekStart ?? 1}
                  onChange={(e) =>
                    change({ weekStart: Number(e.target.value) })
                  }
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                </select>
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(p.showMl)}
                onChange={(e) => change({ showMl: e.target.checked })}
              />
              Show water volume in ml
            </label>
            <label>
              Clock format
              <select
                value={p.clock24 == null ? 'auto' : p.clock24 ? '24' : '12'}
                onChange={(e) =>
                  change({
                    clock24:
                      e.target.value === 'auto'
                        ? null
                        : e.target.value === '24',
                  })
                }
              >
                <option value="auto">Browser default</option>
                <option value="12">12-hour</option>
                <option value="24">24-hour</option>
              </select>
            </label>
            <small className="muted">
              Using your device’s time zone (
              {Intl.DateTimeFormat().resolvedOptions().timeZone}).
            </small>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(p.openTodayDirectly)}
                onChange={(e) =>
                  change({ openTodayDirectly: e.target.checked })
                }
              />
              Open Today directly on future visits
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(p.presentationMode)}
                onChange={(e) => change({ presentationMode: e.target.checked })}
              />
              Presentation mode (visually masks names, amounts & notes on
              screen)
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={p.quiet}
                onChange={(e) => change({ quiet: e.target.checked })}
              />
              Reduce motion
            </label>
          </>
        )}

        {tab === 'Widgets' && (
          <div>
            <label>
              Search widget library
              <input
                value={widgetQuery}
                onChange={(e) => setWidgetQuery(e.target.value)}
                placeholder="Filter widgets..."
              />
            </label>
            <div
              className="habitlist"
              style={{ marginTop: 8, maxHeight: 260, overflowY: 'auto' }}
            >
              {filteredWidgets.map((w) => {
                const i = p.order.indexOf(w)
                return (
                  <div className="row line" key={w}>
                    <label className="check" style={{ flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={!p.hidden.includes(w)}
                        onChange={(e) =>
                          change({
                            hidden: e.target.checked
                              ? p.hidden.filter((v) => w !== v)
                              : [...p.hidden, w],
                          })
                        }
                      />
                      <span>
                        <strong>{w}</strong>
                        <br />
                        <small className="muted">{WIDGET_INFO[w]}</small>
                      </span>
                    </label>
                    <div className="controls">
                      <IconButton
                        disabled={i === 0}
                        label={'Move ' + w + ' up'}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp />
                      </IconButton>
                      <IconButton
                        disabled={i === p.order.length - 1}
                        label={'Move ' + w + ' down'}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown />
                      </IconButton>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mood-preview-box" style={{ marginTop: 12 }}>
              <strong>Custom tracker builder</strong>
              <div className="fieldpair" style={{ marginTop: 6 }}>
                <input
                  aria-label="Tracker name"
                  placeholder="Tracker name (e.g. Tea cups)"
                  value={trackerName}
                  onChange={(e) => setTrackerName(e.target.value)}
                />
                <select
                  aria-label="Tracker type"
                  value={trackerType}
                  onChange={(e) => setTrackerType(e.target.value)}
                >
                  <option value="count">Count</option>
                  <option value="checkbox">Checkbox</option>
                  <option value="number">Number</option>
                  <option value="duration">Duration (min)</option>
                  <option value="rating">Rating (1–5)</option>
                </select>
              </div>
              <div className="row" style={{ marginTop: 6 }}>
                <input
                  aria-label="Tracker unit"
                  placeholder="Unit (optional)"
                  value={trackerUnit}
                  onChange={(e) => setTrackerUnit(e.target.value)}
                />
                <button
                  type="button"
                  className="btn outline"
                  style={{ minHeight: 36, padding: '0 12px', fontSize: 13 }}
                  onClick={() => {
                    const name = trackerName.trim()
                    if (!name) return
                    if (
                      (db.customTrackers || []).some(
                        (t) => t.name.toLowerCase() === name.toLowerCase(),
                      )
                    ) {
                      warn('A custom tracker with that name already exists.')
                      return
                    }
                    save({
                      ...db,
                      customTrackers: [
                        ...(db.customTrackers || []),
                        {
                          id: uid(),
                          name,
                          type: trackerType,
                          unit: trackerUnit.trim(),
                          color: '#346945',
                          cadence: 'daily',
                        },
                      ],
                    })
                    change({
                      hidden: p.hidden.filter((x) => x !== 'Custom trackers'),
                    })
                    setTrackerName('')
                    setTrackerUnit('')
                    setStatusMsg(`Added custom tracker "${name}".`)
                  }}
                >
                  <Plus size={14} /> Add tracker
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'Data' && (
          <>
            <p>
              {demo
                ? 'Sample mode. Changes are temporary and separate from your own dashboard.'
                : 'Your data lives in this browser profile. Keep a backup before clearing storage or moving to another device. JSON and CSV exports contain your entries in plain text.'}
            </p>
            {!demo && (
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <button
                    className="btn outline"
                    type="button"
                    onClick={downloadJson}
                  >
                    <Download /> Download JSON backup
                  </button>
                  <button
                    className="btn outline"
                    type="button"
                    onClick={() => setCsvPreviewOpen(!csvPreviewOpen)}
                  >
                    <Download /> Export Expenses CSV
                  </button>
                </div>

                {csvPreviewOpen && (
                  <div className="mood-preview-box">
                    <small className="muted">
                      Columns: Date, Description, Category, Amount, Currency (
                      {buildCsvRows().length - 1} rows). Formula prefixes are
                      escaped automatically.
                    </small>
                    <div className="row" style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn solid"
                        style={{
                          minHeight: 36,
                          padding: '0 14px',
                          fontSize: 13,
                        }}
                        onClick={downloadCsv}
                      >
                        Confirm CSV download
                      </button>
                    </div>
                  </div>
                )}

                <label className="restore">
                  <span>
                    <Upload size={18} /> Restore from a JSON backup
                  </span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileSelect}
                  />
                </label>

                {restorePreview && (
                  <div className="mood-preview-box">
                    <strong>
                      Backup ready ({restorePreview.daysCount} days)
                    </strong>
                    <p className="muted" style={{ fontSize: 13 }}>
                      Choose Merge to combine by ID without losing existing
                      days, or Replace to overwrite after confirmation.
                    </p>
                    <div
                      className="row"
                      style={{ flexWrap: 'wrap', marginTop: 8 }}
                    >
                      <button
                        type="button"
                        className="btn outline"
                        style={{
                          minHeight: 36,
                          padding: '0 12px',
                          fontSize: 13,
                        }}
                        onClick={() => {
                          save(mergeBackups(db, restorePreview.data))
                          setRestorePreview(null)
                          close()
                        }}
                      >
                        Merge into current
                      </button>
                      <button
                        type="button"
                        className="btn solid"
                        style={{
                          minHeight: 36,
                          padding: '0 12px',
                          fontSize: 13,
                        }}
                        onClick={() => {
                          if (
                            !confirm(
                              'Replace your entire dashboard with this backup? This cannot be undone.',
                            )
                          )
                            return
                          save(restorePreview.data)
                          setRestorePreview(null)
                          close()
                        }}
                      >
                        Replace all
                      </button>
                      <button
                        type="button"
                        className="link"
                        onClick={() => setRestorePreview(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {onStartTour && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      close()
                      onStartTour()
                    }}
                  >
                    Replay guided tour (isolated sample)
                  </button>
                )}

                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (
                      confirm(
                        'Clear all tasks and routines? Daily habit/health/spending snapshots remain.',
                      )
                    ) {
                      save({ ...db, tasks: [], routines: [] })
                      setStatusMsg('Cleared tasks and routines.')
                    }
                  }}
                >
                  <Trash2 size={15} /> Clear tasks & routines
                </button>
              </div>
            )}
          </>
        )}

        {tab !== 'Data' && (
          <div className="row" style={{ marginTop: 12 }}>
            <button type="button" className="btn outline" onClick={close}>
              Cancel
            </button>
            <button className="btn solid" type="submit">
              Save changes
            </button>
          </div>
        )}
        {statusMsg && <p role="status">{statusMsg}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </Dialog>
  )
}
