export const STORAGE = 'daynity-v1'
export const LEGACY_STORAGE = 'mld-v1'
export const SCENES = [
  { id: 'meadow', src: './scenes/meadow.webp', name: 'Morning Meadow' },
  { id: 'coast', src: './scenes/coast.webp', name: 'Golden Coast' },
  { id: 'alpine', src: './scenes/alpine.webp', name: 'Alpine Night' },
]
export const CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'TRY']
export const CATEGORIES = [
  'food',
  'transport',
  'health',
  'shopping',
  'entertainment',
  'other',
]
export const CORE_WIDGETS = [
  'Habits',
  'Weekly trend',
  'Water',
  'Sleep',
  'Steps',
  'Spending',
  'Time',
  'Life stats',
  'Journal',
]
export const EXTRA_WIDGETS = [
  'Week in bloom',
  '20-minute fit',
  'Tasks & Timeline',
  'Routines',
  'Check-in',
  'Savings & Budgets',
  'Custom trackers',
]
export const WIDGETS = [...CORE_WIDGETS, ...EXTRA_WIDGETS]

export const WIDGET_INFO = {
  Habits: 'Daily habits with schedules, pauses, lighter targets and streaks.',
  'Weekly trend': '7-day interactive bar chart across your tracked metrics.',
  Water: 'One-tap glasses with configurable serving size and ml totals.',
  Sleep: 'Log hours slept or calculate from bedtime and wake time.',
  Steps: 'Track daily steps with absolute or incremental entry.',
  Spending: 'Log expenses in multiple currencies with category dots.',
  Time: 'Local day, month, year progress and completed focus minutes.',
  'Life stats': 'Age, days, weeks, milestones and optional 80-year reference.',
  Journal: 'Daily note with highlight, lesson, tags and future letters.',
  'Week in bloom':
    'Seven-day illustrated landscape record and postcard export.',
  '20-minute fit':
    'Find unfinished tasks that match your current time and energy.',
  'Tasks & Timeline':
    'Inbox tasks, day schedule, overlaps and morning priorities.',
  Routines: 'Ordered routines with a student template and daily checks.',
  'Check-in': 'Private mood, energy, morning intention and evening reflection.',
  'Savings & Budgets': 'Monthly budgets and savings goals.',
  'Custom trackers':
    'Your own checkbox, count, duration, rating or number trackers.',
}

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8)

export const dateKey = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

export const localDate = (key) => new Date(key + 'T12:00:00')

export function calendarLabel(date, options) {
  return date.toLocaleDateString(globalThis.navigator?.language, {
    calendar: 'gregory',
    ...options,
  })
}

export function localTime(date, clock24) {
  return date.toLocaleTimeString(globalThis.navigator?.language, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: clock24 == null ? undefined : clock24 ? 'h23' : 'h12',
  })
}

export function greetingFor(now) {
  const hour = now.getHours()
  if (hour < 6 || hour >= 22) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// Treat the selected day as the wake date. Subtract local instants so a
// daylight-saving change during the night counts toward actual elapsed time.
export function sleepHours(now, bed, wake) {
  if (!bed || !wake) return null
  const startDay = bed > wake ? shift(now, -1) : now
  const start = new Date(dateKey(startDay) + 'T' + bed)
  const end = new Date(dateKey(now) + 'T' + wake)
  const hours = (end - start) / 3600000
  if (!(hours >= 0 && hours <= 24)) return null
  // A spring-forward gap can silently normalize a nonexistent local time.
  if (
    start.toTimeString().slice(0, 5) !== bed ||
    end.toTimeString().slice(0, 5) !== wake
  )
    return null
  return Math.round(hours * 2) / 2
}

export function shift(date, days) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    12,
  )
}

export const daysBetween = (a, b) =>
  Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000,
  )

export function timeStats(now) {
  const y = now.getFullYear(),
    m = now.getMonth(),
    d = now.getDate()
  const ratio = (a, b) => (100 * (now - a)) / (b - a)
  return {
    day: ratio(new Date(y, m, d), new Date(y, m, d + 1)),
    month: ratio(new Date(y, m, 1), new Date(y, m + 1, 1)),
    year: ratio(new Date(y, 0, 1), new Date(y + 1, 0, 1)),
    index: daysBetween(new Date(y, 0, 1), now) + 1,
    length: daysBetween(new Date(y, 0, 1), new Date(y + 1, 0, 1)),
  }
}

export function lifeStats(birth, now, refYears = 80) {
  if (!birth || !validDate(birth) || birth > dateKey(now)) return null
  const bd = localDate(birth),
    y = now.getFullYear()
  const birthday = (year) =>
    new Date(
      year,
      bd.getMonth(),
      Math.min(bd.getDate(), new Date(year, bd.getMonth() + 1, 0).getDate()),
      12,
    )
  const diff = daysBetween(now, birthday(y)),
    days = daysBetween(bd, now)
  const span = Math.max(1, Number(refYears) || 80)
  return {
    age: y - bd.getFullYear() - (diff > 0 ? 1 : 0),
    days,
    weeks: Math.floor(days / 7),
    next: diff < 0 ? daysBetween(now, birthday(y + 1)) : diff,
    pct: Math.min(
      100,
      (days / daysBetween(bd, birthday(bd.getFullYear() + span))) * 100,
    ),
  }
}

export const money = (cents, currency) =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)

export const total = (day, currency) =>
  (day?.expenses || [])
    .filter((e) => e.currency === currency)
    .reduce((a, e) => a + e.cents, 0)

export function csvCell(v) {
  let s = String(v ?? '')
  if (/^\s*[=+\-@\t\r\n]/.test(s)) s = "'" + s
  if (/[",\n\r]/.test(s)) s = '"' + s.replaceAll('"', '""') + '"'
  return s
}

export const blankDay = (habits = []) => ({
  habits: habits.map((h) => ({
    ...h,
    done: false,
    skipped: false,
  })),
  water: 0,
  waterLogs: [],
  steps: null,
  sleep: null,
  sleepRange: null,
  expenses: [],
  note: '',
  focus: 0,
  mood: null,
  intention: '',
  priorities: [],
  morningEnergy: '',
  eveningReflection: '',
  eveningDone: false,
  noteToTomorrow: '',
  noteAcked: false,
  lighterMode: null,
  journalMeta: {
    highlight: '',
    lesson: '',
    firstStep: '',
    tags: [],
    favorite: false,
    hideOnThisDay: false,
  },
  timeline: [],
  customValues: {},
  routineChecks: {},
})

export const DEFAULT_PROFILE = {
  name: '',
  namePromptDone: false,
  phrase: 'One thing at a time.',
  birthday: '',
  scene: 'meadow',
  currency: 'INR',
  stepGoal: 10000,
  waterGoal: 8,
  sleepGoal: 8,
  glassMl: 250,
  showMl: false,
  order: [...WIDGETS],
  hidden: [...EXTRA_WIDGETS],
  quiet: false,
  appearance: 'scene',
  textScale: 'normal',
  density: 'comfortable',
  clock24: null,
  weekStart: 1,
  dateFormat: 'auto',
  openTodayDirectly: false,
  pauseDecorations: false,
  presentationMode: false,
  hideBloomDecorations: false,
  show80YearRef: true,
  refYears: 80,
  dayStart: '07:00',
  dayEnd: '22:00',
  scheduleScenes: {
    enabled: true,
    morning: '06:00',
    afternoon: '12:00',
    night: '20:00',
  },
  layouts: {},
  activeLayout: '',
  moodPrompt: '',
  reminders: { enabled: false, quietStart: '22:00', quietEnd: '07:00' },
  tourSeen: false,
}

export function fresh() {
  return {
    version: 2,
    profile: {
      ...DEFAULT_PROFILE,
      order: [...WIDGETS],
      hidden: [...EXTRA_WIDGETS],
    },
    days: {},
    tasks: [],
    routines: [],
    budgets: { monthly: {}, categories: {}, alertPct: 80 },
    recurring: [],
    savings: [],
    milestones: [],
    futureLetters: [],
    customTrackers: [],
    experiments: [],
    pinnedChange: null,
    hiddenObservations: [],
  }
}

export function isHabitScheduledOn(habit, key) {
  if (!habit || habit.archived) return false
  if (habit.paused) return false
  const wd = localDate(key).getDay()
  if (Array.isArray(habit.weekdays) && habit.weekdays.length) {
    return habit.weekdays.includes(wd)
  }
  return true
}

export function dayFor(db, key) {
  if (db.days[key]) {
    const d = db.days[key]
    return {
      ...blankDay(),
      ...d,
      journalMeta: { ...blankDay().journalMeta, ...(d.journalMeta || {}) },
    }
  }
  const prior = Object.keys(db.days)
    .filter((k) => k < key)
    .sort()
    .at(-1)
  const inheritedHabits = prior
    ? (db.days[prior].habits || []).filter((h) => !h.archived)
    : ['Exercise', 'Read', 'Meditate'].map((label, i) => ({
        id: String(i + 1),
        label,
      }))
  return blankDay(inheritedHabits)
}

export function updateDay(db, key, patch) {
  return {
    ...db,
    days: { ...db.days, [key]: { ...dayFor(db, key), ...patch } },
  }
}

export function lastDays(db, now, n) {
  return Array.from({ length: n }, (_, i) => {
    const date = shift(now, i + 1 - n),
      key = dateKey(date)
    return { date, key, day: db.days[key] }
  })
}

export function rangeDays(db, startKey, endKey) {
  const start = localDate(startKey),
    end = localDate(endKey)
  if (!validDate(startKey) || !validDate(endKey) || startKey > endKey) return []
  const count = Math.min(400, daysBetween(start, end) + 1)
  return Array.from({ length: count }, (_, i) => {
    const date = shift(start, i),
      key = dateKey(date)
    return { date, key, day: db.days[key] }
  })
}

export function streakInfo(db, today, id) {
  let n = 0
  let skipped = 0
  const check = (d) => {
    const k = dateKey(d)
    const day = db.days[k]
    if (!day) return 'miss'
    const h = day.habits.find((x) => x.id === id)
    if (!h) return 'miss'
    if (h.done) return 'done'
    if (h.skipped || h.paused || !isHabitScheduledOn(h, k)) return 'skip'
    return 'miss'
  }
  let d = check(today) === 'done' ? today : shift(today, -1)
  for (let guard = 0; guard < 1000; guard++) {
    const status = check(d)
    if (status === 'done') {
      n++
      d = shift(d, -1)
    } else if (status === 'skip' && n > 0) {
      skipped++
      d = shift(d, -1)
    } else break
  }
  return {
    count: n,
    skipped,
    reason:
      n === 0
        ? 'No active consecutive streak through today or yesterday.'
        : skipped > 0
          ? `${n} completed day${n === 1 ? '' : 's'} (${skipped} planned rest/unscheduled day${skipped === 1 ? '' : 's'} preserved).`
          : `${n} consecutive completed day${n === 1 ? '' : 's'} through today or yesterday.`,
  }
}

export function streak(db, today, id) {
  return streakInfo(db, today, id).count
}

export function measure(day, metric, currency) {
  if (!day) return null
  if (metric === 'habits')
    return day.habits?.length
      ? Math.round(
          (100 * day.habits.filter((h) => h.done).length) / day.habits.length,
        )
      : null
  if (metric === 'spending') return total(day, currency)
  if (metric.startsWith('custom:')) {
    const id = metric.slice(7)
    const v = day.customValues?.[id]
    if (v === undefined || v === null || v === '') return null
    return typeof v === 'boolean' ? (v ? 1 : 0) : Number(v)
  }
  return day[metric] ?? null
}

export function validDate(key) {
  return (
    typeof key === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(key) &&
    dateKey(localDate(key)) === key
  )
}

const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi
const integer = (v, lo, hi) => Number.isInteger(v) && num(v, lo, hi)
const str = (v, n) => typeof v === 'string' && v.length <= n
const validList = (items, fn) =>
  Array.isArray(items) &&
  items.every(fn) &&
  new Set(items.map((x) => x.id)).size === items.length

export function upgradeV1toV2(db) {
  if (!db || db.version === 2) return db
  const base = fresh()
  const order = [...(db.profile?.order || CORE_WIDGETS)]
  for (const w of WIDGETS) if (!order.includes(w)) order.push(w)
  const hidden = [...(db.profile?.hidden || [])]
  for (const w of EXTRA_WIDGETS)
    if (!db.profile?.order?.includes(w) && !hidden.includes(w)) hidden.push(w)
  return {
    ...base,
    profile: {
      ...base.profile,
      scheduleScenes: { ...base.profile.scheduleScenes, enabled: false },
      ...db.profile,
      order,
      hidden,
    },
    days: Object.fromEntries(
      Object.entries(db.days || {}).map(([k, d]) => [
        k,
        { ...blankDay(), ...d },
      ]),
    ),
  }
}

// Reject malformed nested collections before a restore can replace local records.
const text = (x) => typeof x === 'string'
const record = (x) => x && typeof x === 'object' && !Array.isArray(x)
const list = (xs, test) =>
  xs === undefined ||
  validList(
    xs,
    (x) =>
      record(x) &&
      text(x.id) &&
      !Object.hasOwn(Object.prototype, x.id) &&
      test(x),
  )
const optionalText = (x) => x == null || text(x)
function validExtras(db) {
  const p = db.profile
  return (
    (p.namePromptDone === undefined || typeof p.namePromptDone === 'boolean') &&
    (p.clock24 == null || typeof p.clock24 === 'boolean') &&
    optionalText(p.moodPrompt) &&
    [p.dayStart, p.dayEnd].every(optionalText) &&
    (p.glassMl == null || num(p.glassMl, 1, 10000)) &&
    list(
      db.tasks,
      (t) => text(t.title) && optionalText(t.due) && optionalText(t.project),
    ) &&
    list(
      db.routines,
      (r) =>
        text(r.name) &&
        Array.isArray(r.steps) &&
        list(r.steps, (s) => text(s.title) && optionalText(s.smallerTitle)),
    ) &&
    list(
      db.customTrackers,
      (t) => text(t.name) && optionalText(t.unit) && optionalText(t.color),
    ) &&
    list(db.milestones, (m) => text(m.title) && validDate(m.date)) &&
    list(
      db.futureLetters,
      (l) => text(l.title) && text(l.body) && validDate(l.deliverOn),
    ) &&
    list(
      db.experiments,
      (x) =>
        text(x.title) &&
        text(x.outcome) &&
        [x.baselineStart, x.baselineEnd, x.trialStart, x.trialEnd].every(
          validDate,
        ),
    ) &&
    list(
      db.recurring,
      (r) =>
        text(r.desc) &&
        CURRENCIES.includes(r.currency) &&
        CATEGORIES.includes(r.cat) &&
        integer(r.cents, 1, 1e12) &&
        (!r.confirmedDates || Array.isArray(r.confirmedDates)),
    ) &&
    list(
      db.savings,
      (g) =>
        text(g.name) &&
        CURRENCIES.includes(g.currency) &&
        integer(g.targetCents, 1, Number.MAX_SAFE_INTEGER) &&
        list(g.contributions, (c) => Number.isFinite(c.cents)),
    ) &&
    (!db.hiddenObservations || Array.isArray(db.hiddenObservations)) &&
    (!db.pinnedChange || text(db.pinnedChange.text))
  )
}
function validDayExtras(d) {
  return (
    list(d.timeline, (b) => text(b.start) && text(b.end) && text(b.title)) &&
    (!d.waterLogs ||
      (Array.isArray(d.waterLogs) &&
        d.waterLogs.every((l) => l && text(l.ts)))) &&
    (!d.priorities || Array.isArray(d.priorities)) &&
    (!d.routineChecks ||
      (record(d.routineChecks) &&
        Object.values(d.routineChecks).every(Array.isArray))) &&
    (!d.journalMeta?.tags ||
      (Array.isArray(d.journalMeta.tags) && d.journalMeta.tags.every(text))) &&
    (!d.sleepRange || (text(d.sleepRange.bed) && text(d.sleepRange.wake))) &&
    [
      d.mood?.label,
      d.mood?.energy,
      d.intention,
      d.eveningReflection,
      d.noteToTomorrow,
      d.journalMeta?.lesson,
      d.journalMeta?.highlight,
    ].every(optionalText)
  )
}

export function validate(db) {
  if (
    !db ||
    (db.version !== 1 && db.version !== 2) ||
    !db.profile ||
    !db.days ||
    typeof db.days !== 'object' ||
    Array.isArray(db.days)
  )
    return false
  const p = db.profile
  const allowedWidgets = db.version === 1 ? CORE_WIDGETS : WIDGETS
  if (
    !validExtras(db) ||
    !str(p.name, 32) ||
    !str(p.phrase, 96) ||
    !(p.birthday === '' || validDate(p.birthday)) ||
    !SCENES.some((s) => s.id === p.scene) ||
    !CURRENCIES.includes(p.currency) ||
    !integer(p.waterGoal, 1, 16) ||
    !integer(p.stepGoal, 1, 1000000) ||
    !num(p.sleepGoal, 1, 24) ||
    !Array.isArray(p.order) ||
    p.order.length !== allowedWidgets.length ||
    !allowedWidgets.every((w) => p.order.includes(w)) ||
    !Array.isArray(p.hidden) ||
    !p.hidden.every((w) => allowedWidgets.includes(w)) ||
    typeof p.quiet !== 'boolean'
  )
    return false
  return Object.entries(db.days).every(
    ([k, d]) =>
      validDate(k) &&
      d &&
      validDayExtras(d) &&
      integer(d.water, 0, 1000) &&
      (d.sleep === null || num(d.sleep, 0, 24)) &&
      (d.steps === null || integer(d.steps, 0, 10000000)) &&
      str(d.note, 2400) &&
      integer(d.focus, 0, 100000) &&
      validList(
        d.habits,
        (h) =>
          h &&
          str(h.id, 100) &&
          str(h.label, 1000) &&
          typeof h.done === 'boolean',
      ) &&
      validList(
        d.expenses,
        (e) =>
          e &&
          str(e.id, 100) &&
          str(e.desc, 2000) &&
          integer(e.cents, 1, 1e12) &&
          CATEGORIES.includes(e.cat) &&
          CURRENCIES.includes(e.currency),
      ),
  )
}

export function migrate(old) {
  const date = validDate(old.lastDay)
    ? localDate(old.lastDay)
    : new Date(old.lastDay)
  if (
    Number.isNaN(date.getTime()) ||
    !Array.isArray(old.habits) ||
    !Array.isArray(old.expenses)
  )
    throw Error('Unknown legacy record')
  const db = fresh()
  db.profile.birthday = old.birthday || ''
  db.profile.currency = 'TRY'
  const metric = (v) => (v === '' || v == null ? null : Number(v))
  db.days[dateKey(date)] = {
    ...blankDay(),
    steps: metric(old.steps),
    sleep: metric(old.sleep),
    water: old.water || 0,
    habits: old.habits.map((h) => ({
      ...h,
      id: String(h.id),
      skipped: false,
    })),
    expenses: old.expenses.map((e) => ({
      id: String(e.id),
      desc: e.desc,
      cat: e.cat,
      cents: Math.round(Number(e.amount) * 100),
      currency: 'TRY',
    })),
  }
  if (!validate(db)) throw Error('Check the original data before importing.')
  return db
}

export function mergeBackups(current, incoming) {
  const inc = upgradeV1toV2(incoming)
  const cur = upgradeV1toV2(current)
  const days = { ...cur.days }
  for (const [k, d] of Object.entries(inc.days)) {
    if (!days[k]) days[k] = d
    else {
      const mergedHabits = [...days[k].habits]
      for (const h of d.habits) {
        if (!mergedHabits.some((x) => x.id === h.id)) mergedHabits.push(h)
      }
      const mergedExpenses = [...days[k].expenses]
      for (const e of d.expenses) {
        if (!mergedExpenses.some((x) => x.id === e.id)) mergedExpenses.push(e)
      }
      days[k] = {
        ...days[k],
        ...d,
        habits: mergedHabits,
        expenses: mergedExpenses,
        steps: d.steps ?? days[k].steps,
        sleep: d.sleep ?? days[k].sleep,
        timeline: [
          ...(days[k].timeline || []),
          ...(d.timeline || []).filter(
            (b) => !(days[k].timeline || []).some((x) => x.id === b.id),
          ),
        ],
        customValues: { ...d.customValues, ...days[k].customValues },
        water: Math.max(days[k].water || 0, d.water || 0),
        focus: Math.max(days[k].focus || 0, d.focus || 0),
        note: days[k].note || d.note,
      }
    }
  }
  const mergeById = (a = [], b = []) => {
    const map = new Map(a.map((x) => [x.id, x]))
    for (const item of b) if (!map.has(item.id)) map.set(item.id, item)
    return [...map.values()]
  }
  return {
    ...cur,
    budgets: {
      ...inc.budgets,
      ...cur.budgets,
      monthly: { ...inc.budgets?.monthly, ...cur.budgets?.monthly },
      categories: { ...inc.budgets?.categories, ...cur.budgets?.categories },
    },
    days,
    tasks: mergeById(cur.tasks, inc.tasks),
    routines: mergeById(cur.routines, inc.routines),
    recurring: mergeById(cur.recurring, inc.recurring),
    savings: mergeById(cur.savings, inc.savings),
    milestones: mergeById(cur.milestones, inc.milestones),
    futureLetters: mergeById(cur.futureLetters, inc.futureLetters),
    customTrackers: mergeById(cur.customTrackers, inc.customTrackers),
    experiments: mergeById(cur.experiments, inc.experiments),
  }
}

export function load() {
  try {
    const raw = localStorage.getItem(STORAGE)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!validate(parsed)) throw Error('Invalid file')
      return {
        db: upgradeV1toV2(parsed),
        migratedFrom: parsed.version === 1 ? 'v1' : null,
      }
    }
    const old = localStorage.getItem(LEGACY_STORAGE)
    return {
      db: old ? migrate(JSON.parse(old)) : fresh(),
      migratedFrom: old ? 'mld-v1' : null,
    }
  } catch {
    return { db: fresh(), blocked: true }
  }
}

export function example(now, scene, scheduleScenes) {
  const db = fresh()
  Object.assign(db.profile, {
    name: 'Mira',
    phrase: 'Make space for the good stuff.',
    birthday: '2003-06-24',
    scene,
    scheduleScenes: scheduleScenes || {
      ...DEFAULT_PROFILE.scheduleScenes,
      enabled: false,
    },
    order: [...WIDGETS],
    hidden: ['Savings & Budgets', 'Custom trackers'],
  })
  const labels = [
    'Morning walk',
    'Read 10 pages',
    'Stretch for 5 minutes',
    'Write in my journal',
  ]
  const notes = [
    'A slow morning walk before the city woke up.',
    'Kept the phone out of reach until lunch.',
    'Long walk after rain. Felt lighter.',
    'Finished chapter three with tea.',
  ]
  for (let i = 34; i >= 0; i--) {
    const d = shift(now, -i),
      k = dateKey(d),
      miss = i === 13 || i === 24
    const today = i === 0
    db.days[k] = {
      ...blankDay(),
      habits: labels.map((label, j) => ({
        id: String(j + 1),
        label,
        done: today ? j < 2 : !miss && (j === 0 || (i + j) % 3 !== 0),
        skipped: false,
      })),
      water: today ? 5 : miss ? 2 : 5 + (i % 4),
      steps: today ? 6420 : miss ? null : 4800 + ((i * 1700) % 6200),
      sleep: today ? 7.5 : miss ? null : 6.5 + (i % 5) * 0.5,
      focus: today ? 25 : miss ? 0 : (i % 3) * 25,
      mood: today
        ? { label: 'Calm', energy: 'medium', note: 'Steady morning.' }
        : miss
          ? null
          : {
              label: i % 2 ? 'Focused' : 'Rested',
              energy: i % 2 ? 'high' : 'medium',
              note: '',
            },
      expenses: today
        ? [
            {
              id: '1',
              desc: 'Coffee & toast',
              cat: 'food',
              cents: 18000,
              currency: 'INR',
            },
            {
              id: '2',
              desc: 'Metro ride',
              cat: 'transport',
              cents: 4500,
              currency: 'INR',
            },
            {
              id: '3',
              desc: 'Sketchbook',
              cat: 'shopping',
              cents: 26000,
              currency: 'INR',
            },
          ]
        : i % 4 === 0
          ? [
              {
                id: String(i),
                desc: 'Groceries',
                cat: 'food',
                cents: 32000,
                currency: 'INR',
              },
            ]
          : [],
      note: today
        ? notes[0]
        : miss
          ? ''
          : i % 2 === 0
            ? notes[i % notes.length]
            : '',
      intention: today ? 'Finish the studio layout calmly' : '',
      priorities: today ? ['t1', 't2'] : [],
      journalMeta: {
        highlight: today ? 'Early walk before emails' : '',
        lesson: today ? 'Short blocks beat marathon sessions' : '',
        firstStep: 'Review notes for 15 minutes',
        tags: today ? ['morning', 'walk'] : [],
        favorite: i === 7,
        hideOnThisDay: false,
      },
      customValues: { c1: today ? 2 : (i % 3) + 1 },
    }
  }
  db.tasks = [
    {
      id: 't1',
      title: 'Review five flashcards',
      estimate: 10,
      priority: 'high',
      due: dateKey(now),
      energy: 'low',
      context: 'desk',
      project: 'Study',
      subtasks: [],
      done: false,
      archived: false,
      createdAt: dateKey(now),
    },
    {
      id: 't2',
      title: 'Sketch studio floorplan',
      estimate: 20,
      priority: 'medium',
      due: dateKey(now),
      energy: 'medium',
      context: 'desk',
      project: 'Design',
      subtasks: [],
      done: false,
      archived: false,
      createdAt: dateKey(now),
    },
    {
      id: 't3',
      title: 'Water balcony plants',
      estimate: 10,
      priority: 'low',
      due: dateKey(now),
      energy: 'low',
      context: 'outside',
      project: 'Home',
      subtasks: [],
      done: false,
      archived: false,
      createdAt: dateKey(now),
    },
    {
      id: 't4',
      title: 'Deep architecture reading',
      estimate: 60,
      priority: 'high',
      due: dateKey(shift(now, 1)),
      energy: 'high',
      context: 'desk',
      project: 'Study',
      subtasks: [],
      done: false,
      archived: false,
      createdAt: dateKey(now),
    },
  ]
  db.routines = [
    {
      id: 'r1',
      name: 'Morning reset',
      days: [0, 1, 2, 3, 4, 5, 6],
      steps: [
        {
          id: 'rs1',
          title: 'Drink a glass of water',
          smallerTitle: 'Half glass',
          targetType: 'yesno',
          targetValue: 1,
        },
        {
          id: 'rs2',
          title: 'Stretch neck & back',
          smallerTitle: '2 min stretch',
          targetType: 'duration',
          targetValue: 5,
        },
      ],
    },
  ]
  db.customTrackers = [
    {
      id: 'c1',
      name: 'Tea cups',
      type: 'count',
      unit: 'cups',
      color: '#346945',
      cadence: 'daily',
      target: 3,
      direction: 'range',
    },
  ]
  db.milestones = [
    {
      id: 'm1',
      title: 'Studio exhibition',
      date: dateKey(shift(now, 45)),
      kind: 'countdown',
    },
  ]
  return db
}
