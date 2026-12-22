import {
  CATEGORIES,
  CURRENCIES,
  dateKey,
  dayFor,
  money,
  shift,
  uid,
  validDate,
} from './model.js'

const SYMBOL_TO_CURRENCY = {
  '₹': 'INR',
  $: 'USD',
  '£': 'GBP',
  '€': 'EUR',
  '₺': 'TRY',
}

function resolveDateToken(token, now = new Date()) {
  if (!token) return dateKey(now)
  const low = token.toLowerCase()
  if (low === 'today') return dateKey(now)
  if (low === 'yesterday') return dateKey(shift(now, -1))
  if (low === 'tomorrow') return dateKey(shift(now, 1))
  if (validDate(token)) return token
  return null
}

function parseSingleCommand(
  raw,
  day,
  profile,
  now = new Date(),
  todayKey = dateKey(now),
) {
  const value = raw.trim()
  if (!value) return null
  let m

  if ((m = /^water\s+(\d{1,3})$/i.exec(value))) {
    const delta = Number(m[1])
    const water = (day.water || 0) + delta
    if (delta > 0 && water <= 1000) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Add ${delta} to water · ${water} total`,
        patch: {
          water,
          waterLogs: [
            ...(day.waterLogs || []),
            {
              id: uid(),
              delta,
              ml: delta * (profile.glassMl || 250),
              ts: now.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          ],
        },
      }
    }
    return null
  }

  if ((m = /^steps\s+\+(\d{1,7})$/i.exec(value))) {
    const delta = Number(m[1])
    const steps = (day.steps ?? 0) + delta
    if (delta > 0 && steps <= 10000000) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Add ${delta.toLocaleString('en-IN')} steps · ${steps.toLocaleString('en-IN')} total`,
        patch: { steps },
      }
    }
    return null
  }

  if ((m = /^steps\s+(\d{1,8})$/i.exec(value))) {
    const steps = Number(m[1])
    if (steps <= 10000000) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Set today’s total to ${steps.toLocaleString('en-IN')} steps`,
        patch: { steps },
      }
    }
    return null
  }

  if ((m = /^(?:sleep|slept)\s+(\d{1,2})h(?:\s*(\d{1,2})m)?$/i.exec(value))) {
    const h = Number(m[1])
    const mins = m[2] ? Number(m[2]) : 0
    if (mins >= 60) return null
    const sleep = Math.round((h + mins / 60) * 2) / 2
    if (sleep >= 0 && sleep <= 24) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Set sleep to ${sleep} hours`,
        patch: { sleep, sleepRange: null },
      }
    }
    return null
  }

  if ((m = /^(?:sleep|slept)\s+(\d{1,2}(?:\.5|\.0)?)$/i.exec(value))) {
    const sleep = Number(m[1])
    if (sleep >= 0 && sleep <= 24) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Set sleep to ${sleep} hours`,
        patch: { sleep, sleepRange: null },
      }
    }
    return null
  }

  if (
    (m =
      /^spent\s+([₹$£€₺])?\s*(\d{1,10}(?:\.\d\d?)?)\s*(INR|USD|GBP|EUR|TRY)?\s+on\s+(.+)$/i.exec(
        value,
      ))
  ) {
    const sym = m[1]
    const code = m[3]?.toUpperCase()
    const currency = sym
      ? SYMBOL_TO_CURRENCY[sym]
      : code && CURRENCIES.includes(code)
        ? code
        : profile.currency
    const cents = Math.round(Number(m[2]) * 100)
    if (cents <= 0) return null

    let rest = m[4].trim()
    let cat = 'other'
    let targetDate = todayKey

    const dateMatch = /\s+(today|yesterday|tomorrow|\d{4}-\d\d-\d\d)$/i.exec(
      rest,
    )
    if (dateMatch) {
      const resolved = resolveDateToken(dateMatch[1], now)
      if (!resolved) return null
      targetDate = resolved
      rest = rest.slice(0, dateMatch.index).trim()
    }

    const catMatch = /\s+#([a-z]+)$/i.exec(rest) || /^#([a-z]+)\s+/i.exec(rest)
    if (catMatch) {
      const candidate = catMatch[1].toLowerCase()
      if (CATEGORIES.includes(candidate)) {
        cat = candidate
        rest = rest.replace(catMatch[0], ' ').trim()
      }
    }

    const desc = rest.trim()
    if (!desc) return null
    return {
      kind: 'expense',
      dateKey: targetDate,
      label: `Add ${money(cents, currency)} · ${desc} · ${cat[0].toUpperCase() + cat.slice(1)}${targetDate !== todayKey ? ' · ' + targetDate : ''}`,
      expense: { id: uid(), desc, cents, currency, cat },
    }
  }

  if ((m = /^note\s+(.+)$/i.exec(value))) {
    const text = m[1].trim()
    const note = [day.note, text].filter(Boolean).join('\n')
    if (text && note.length <= 2400) {
      return {
        kind: 'day',
        dateKey: todayKey,
        label: `Append to journal · ${text}`,
        patch: { note },
      }
    }
    return null
  }

  if ((m = /^task\s+(.+)$/i.exec(value))) {
    let rest = m[1].trim()
    let due = todayKey
    let estimate = 20

    const dateMatch = /\s+(today|yesterday|tomorrow|\d{4}-\d\d-\d\d)$/i.exec(
      rest,
    )
    if (dateMatch) {
      const resolved = resolveDateToken(dateMatch[1], now)
      if (!resolved) return null
      due = resolved
      rest = rest.slice(0, dateMatch.index).trim()
    }

    const durMatch = /\s+(\d{1,3})\s*(m|min|h|hr)$/i.exec(rest)
    if (durMatch) {
      const n = Number(durMatch[1])
      estimate = durMatch[2].toLowerCase().startsWith('h') ? n * 60 : n
      rest = rest.slice(0, durMatch.index).trim()
    }

    if (!rest) return null
    return {
      kind: 'task',
      label: `Add task "${rest}" · ${estimate}m · ${due}`,
      task: {
        id: uid(),
        title: rest,
        estimate: Math.max(5, Math.min(480, estimate)),
        priority: 'medium',
        due,
        energy: 'medium',
        context: 'desk',
        project: '',
        subtasks: [],
        done: false,
        archived: false,
        createdAt: todayKey,
      },
    }
  }

  if ((m = /^focus\s+(\d{1,3})\s*m(?:in)?(?:\s+on\s+(.+))?$/i.exec(value))) {
    const minutes = Number(m[1])
    if (minutes >= 1 && minutes <= 180) {
      const task = (m[2] || '').trim()
      return {
        kind: 'focus',
        minutes,
        task,
        label: `Prepare ${minutes}m focus session${task ? ' · ' + task : ''}`,
      }
    }
    return null
  }

  if ((m = /^done\s+(.+)$/i.exec(value))) {
    const q = m[1].trim().toLowerCase()
    const matches = (day.habits || []).filter((h) =>
      h.label.toLowerCase().includes(q),
    )
    if (matches.length === 1) {
      const target = matches[0]
      return {
        kind: 'habit',
        dateKey: todayKey,
        habitId: target.id,
        label: `Mark habit done · ${target.label}`,
      }
    }
    if (matches.length > 1) {
      return {
        kind: 'habit-ambiguous',
        dateKey: todayKey,
        candidates: matches,
        label: `Multiple habits match "${m[1].trim()}" — choose one below`,
      }
    }
    return null
  }

  return null
}

function splitCompoundLine(line) {
  const parts = line.split(
    /\s+\+\s+(?=(?:water|steps|sleep|slept|spent|note|task|focus|done)\b)/i,
  )
  return parts.map((p) => p.trim()).filter(Boolean)
}

export function parseEntries(raw, db, now = new Date(), selected = null) {
  const lines = String(raw || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (!lines.length) return []

  const todayKey = dateKey(now)
  const simDays = {}
  const getDay = (k) => {
    if (!simDays[k]) simDays[k] = dayFor(db, k)
    return simDays[k]
  }

  const results = []
  for (const line of lines) {
    const segments = splitCompoundLine(line)
    for (const seg of segments) {
      const day = getDay(todayKey)
      const parsed = parseSingleCommand(seg, day, db.profile, now, todayKey)
      if (!parsed) {
        results.push({
          raw: seg,
          valid: false,
          error: `Could not parse "${seg}"`,
        })
      } else {
        if (
          (!selected || selected.includes(results.length)) &&
          parsed.kind === 'day' &&
          parsed.patch
        ) {
          simDays[parsed.dateKey] = {
            ...getDay(parsed.dateKey),
            ...parsed.patch,
          }
        }
        results.push({ raw: seg, valid: true, ...parsed })
      }
    }
  }
  return results
}

export function parseEntry(raw, day, profile, now = new Date()) {
  const segments = splitCompoundLine(String(raw || '').trim())
  if (segments.length !== 1) return null
  const res = parseSingleCommand(segments[0], day, profile, now, dateKey(now))
  if (!res) return null
  if (res.kind === 'expense') {
    return {
      label: res.label,
      patch: { expenses: [...(day.expenses || []), res.expense] },
    }
  }
  if (res.kind === 'day') return { label: res.label, patch: res.patch }
  return res
}
