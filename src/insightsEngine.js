import {
  CURRENCIES,
  dateKey,
  localDate,
  measure,
  money,
  shift,
  total,
} from './model.js'

export function periodSummary(db, keys, currency) {
  let loggedDays = 0
  let habitDone = 0
  let habitTotal = 0
  let sleepSum = 0
  let sleepDays = 0
  let stepsSum = 0
  let stepDays = 0
  let focusMinutes = 0
  const spending = Object.fromEntries(CURRENCIES.map((c) => [c, 0]))

  for (const k of keys) {
    const d = db.days[k]
    if (!d) continue
    const hasActivity =
      d.water > 0 ||
      d.steps !== null ||
      d.sleep !== null ||
      d.focus > 0 ||
      d.note?.trim() ||
      d.expenses?.length > 0 ||
      d.habits?.some((h) => h.done)
    if (hasActivity) loggedDays++

    if (d.habits?.length) {
      for (const h of d.habits) {
        if (h.skipped || h.paused) continue
        habitTotal++
        if (h.done) habitDone++
      }
    }
    if (d.sleep !== null && d.sleep !== undefined) {
      sleepSum += d.sleep
      sleepDays++
    }
    if (d.steps !== null && d.steps !== undefined) {
      stepsSum += d.steps
      stepDays++
    }
    focusMinutes += d.focus || 0
    for (const c of CURRENCIES) spending[c] += total(d, c)
  }

  return {
    daysCount: keys.length,
    loggedDays,
    habitDone,
    habitTotal,
    avgSleep: sleepDays ? sleepSum / sleepDays : null,
    sleepDays,
    avgSteps: stepDays ? Math.round(stepsSum / stepDays) : null,
    stepDays,
    focusMinutes,
    spending,
    primarySpending: spending[currency] || 0,
  }
}

export function generateObservations(db, keys, currency) {
  const obs = []
  let walkCount = 0
  let walkDays = []
  let noteCount = 0
  let focusCount = 0
  let sleepTargetCount = 0
  let sleepRecorded = 0

  for (const k of keys) {
    const d = db.days[k]
    if (!d) continue
    const walkHabit = (d.habits || []).some(
      (h) => h.done && /walk/i.test(h.label),
    )
    const walkNote = /walk/i.test(d.note || '')
    if (walkHabit || walkNote) {
      walkCount++
      walkDays.push(k)
    }
    if ((d.note || '').trim()) noteCount++
    if ((d.focus || 0) > 0) focusCount++
    if (d.sleep !== null && d.sleep !== undefined) {
      sleepRecorded++
      if (d.sleep >= db.profile.sleepGoal) sleepTargetCount++
    }
  }

  if (walkCount > 0) {
    obs.push({
      id: 'obs-walks',
      text: `You logged ${walkCount} walk${walkCount === 1 ? '' : 's'} across ${keys.length} days.`,
      calc: `Counted days with a completed walk habit or "walk" in journal (${walkDays.length}/${keys.length} days).`,
    })
  }
  if (focusCount > 0) {
    obs.push({
      id: 'obs-focus',
      text: `You completed focus sessions on ${focusCount} of ${keys.length} days.`,
      calc: `Counted days with focus > 0 minutes (${focusCount}/${keys.length} days).`,
    })
  }
  if (sleepRecorded >= 2) {
    obs.push({
      id: 'obs-sleep',
      text: `Sleep met your ${db.profile.sleepGoal}h goal on ${sleepTargetCount} of ${sleepRecorded} recorded days.`,
      calc: `Evaluated only days with logged sleep (${sleepRecorded} days); missing days excluded.`,
    })
  }
  if (noteCount > 0 && obs.length < 3) {
    obs.push({
      id: 'obs-notes',
      text: `You wrote journal notes on ${noteCount} of ${keys.length} days.`,
      calc: `Counted days with non-empty journal text (${noteCount}/${keys.length} days).`,
    })
  }
  return obs.slice(0, 3)
}

export function buildWeeklyReview(db, now, mode = 'rolling') {
  const weekStart = db.profile.weekStart ?? 1
  let currentKeys = []
  let priorKeys = []
  let isPartial = false

  if (mode === 'rolling') {
    currentKeys = Array.from({ length: 7 }, (_, i) => dateKey(shift(now, i - 6)))
    priorKeys = Array.from({ length: 7 }, (_, i) => dateKey(shift(now, i - 13)))
  } else if (mode === 'calendar-week') {
    const wd = now.getDay()
    const diffToStart = (wd - weekStart + 7) % 7
    const start = shift(now, -diffToStart)
    currentKeys = Array.from({ length: diffToStart + 1 }, (_, i) =>
      dateKey(shift(start, i)),
    )
    priorKeys = Array.from({ length: 7 }, (_, i) =>
      dateKey(shift(start, i - 7)),
    )
    isPartial = currentKeys.length < 7
  } else {
    // calendar-month
    const y = now.getFullYear(),
      m = now.getMonth(),
      d = now.getDate()
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    currentKeys = Array.from({ length: d }, (_, i) =>
      dateKey(new Date(y, m, i + 1, 12)),
    )
    const prevMonthEnd = new Date(y, m, 0, 12)
    const prevDays = prevMonthEnd.getDate()
    priorKeys = Array.from({ length: prevDays }, (_, i) =>
      dateKey(new Date(prevMonthEnd.getFullYear(), prevMonthEnd.getMonth(), i + 1, 12)),
    )
    isPartial = d < daysInMonth
  }

  const currency = db.profile.currency
  const current = periodSummary(db, currentKeys, currency)
  const prior = periodSummary(db, priorKeys, currency)
  const canCompare = current.loggedDays >= 2 && prior.loggedDays >= 2
  const observations = generateObservations(db, currentKeys, currency)

  return {
    mode,
    isPartial,
    currentKeys,
    priorKeys,
    current,
    prior,
    canCompare,
    observations,
  }
}

export function evaluateExperiment(db, exp) {
  const minDays = Math.max(2, Number(exp.minDays) || 3)
  const collect = (startKey, endKey) => {
    const start = localDate(startKey),
      end = localDate(endKey)
    const days = []
    for (let d = new Date(start); d <= end; d = shift(d, 1)) {
      const k = dateKey(d)
      const day = db.days[k]
      const val = measure(day, exp.outcome, db.profile.currency)
      if (val !== null && val !== undefined) days.push({ key: k, val })
    }
    return days
  }
  const base = collect(exp.baselineStart, exp.baselineEnd)
  const trial = collect(exp.trialStart, exp.trialEnd)
  const avg = (arr) =>
    arr.length ? arr.reduce((s, x) => s + x.val, 0) / arr.length : null
  const sufficient = base.length >= minDays && trial.length >= minDays
  return {
    baseCount: base.length,
    trialCount: trial.length,
    baseAvg: avg(base),
    trialAvg: avg(trial),
    minDays,
    sufficient,
  }
}

export function weekInBloomPoints(db, now) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shift(now, i - 6)
    const key = dateKey(date)
    const day = db.days[key]
    const hasPriority =
      (day?.priorities?.length > 0 &&
        day.priorities.some((id) =>
          db.tasks?.find((t) => t.id === id && t.done),
        )) ||
      (day?.habits || []).some((h) => h.done)
    const hasFocus = (day?.focus || 0) > 0
    const hasReflection = Boolean(
      (day?.note || '').trim() ||
        day?.eveningReflection?.trim() ||
        day?.journalMeta?.highlight?.trim(),
    )
    const recorded = Boolean(
      day &&
        (hasPriority ||
          hasFocus ||
          hasReflection ||
          day.water > 0 ||
          day.steps !== null ||
          day.sleep !== null ||
          day.expenses?.length > 0),
    )
    return {
      index: i,
      date,
      key,
      recorded,
      hasPriority,
      hasFocus,
      hasReflection,
      day,
    }
  })
}
