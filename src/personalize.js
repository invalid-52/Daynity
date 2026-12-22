import { DEFAULT_PROFILE, WIDGETS } from './model.js'

export function fixedScene(profile, scene) {
  return {
    scene,
    scheduleScenes: {
      ...(profile.scheduleScenes || DEFAULT_PROFILE.scheduleScenes),
      enabled: false,
    },
  }
}

const chooseScene = (scene) => (profile) =>
  Object.assign(profile, fixedScene(profile, scene))

export const NAMED_LAYOUTS = {
  Study: {
    scene: 'alpine',
    topWidgets: [
      'Tasks & Timeline',
      '20-minute fit',
      'Habits',
      'Journal',
      'Time',
    ],
    hidden: ['Spending', 'Savings & Budgets', 'Life stats'],
    density: 'comfortable',
    textScale: 'normal',
  },
  Work: {
    scene: 'meadow',
    topWidgets: ['Tasks & Timeline', 'Habits', 'Water', 'Time', 'Weekly trend'],
    hidden: ['Life stats'],
    density: 'comfortable',
    textScale: 'normal',
  },
  Weekend: {
    scene: 'coast',
    topWidgets: ['Week in bloom', 'Habits', 'Steps', 'Journal', 'Water'],
    hidden: ['Tasks & Timeline', 'Savings & Budgets'],
    density: 'spacious',
    textScale: 'normal',
  },
  Travel: {
    scene: 'coast',
    topWidgets: ['Spending', 'Steps', 'Water', 'Journal', 'Check-in'],
    hidden: [
      'Tasks & Timeline',
      'Routines',
      'Savings & Budgets',
      'Custom trackers',
    ],
    density: 'spacious',
    textScale: 'large',
  },
}

const RULES = [
  {
    id: 'meadow',
    words: [
      'calm',
      'green',
      'meadow',
      'slow morning',
      'morning',
      'gentle',
      'fresh',
      'garden',
    ],
    apply: chooseScene('meadow'),
    label: 'Switch scene to Morning Meadow',
  },
  {
    id: 'coast',
    words: [
      'warm',
      'coast',
      'energetic',
      'active',
      'move',
      'sun',
      'beach',
      'bright',
    ],
    apply: chooseScene('coast'),
    label: 'Switch scene to Golden Coast',
  },
  {
    id: 'alpine',
    words: [
      'quiet night',
      'night',
      'alpine',
      'dark',
      'exam',
      'deep focus',
      'study',
      'stars',
      'evening',
    ],
    apply: chooseScene('alpine'),
    label: 'Switch scene to Alpine Night',
  },
  {
    id: 'quiet',
    words: [
      'reduced motion',
      'reduce motion',
      'still',
      'less motion',
      'slow morning',
      'calm',
    ],
    apply: (prop) => {
      prop.quiet = true
    },
    label: 'Enable reduced motion',
  },
  {
    id: 'spacious',
    words: ['spacious', 'fewer cards', 'minimal', 'simple', 'clean'],
    apply: (prop) => {
      prop.density = 'spacious'
    },
    label: 'Use spacious layout density',
  },
  {
    id: 'largeText',
    words: ['bigger text', 'larger text', 'large text', 'big text', 'readable'],
    apply: (prop) => {
      prop.textScale = 'large'
    },
    label: 'Use larger readable text scale',
  },
  {
    id: 'promoteJournal',
    words: ['journal', 'reflect', 'reflection', 'write', 'slow morning'],
    promote: ['Journal'],
    label: 'Move Journal near the top',
  },
  {
    id: 'promoteActive',
    words: ['energetic', 'move', 'active', 'steps', 'hydration', 'water'],
    promote: ['Steps', 'Water', 'Habits'],
    label: 'Promote Steps, Water and Habits first',
  },
  {
    id: 'promoteFocus',
    words: ['deep focus', 'focus', 'exam', 'study', 'priorities'],
    promote: ['Tasks & Timeline', 'Time', 'Journal'],
    label: 'Promote Tasks, Time and Journal first',
  },
  {
    id: 'promoteWeek',
    words: ['week', 'trend', 'weekly'],
    promote: ['Weekly trend', 'Week in bloom'],
    label: 'Move Weekly trend near the top',
  },
]

const NEGATIONS = [
  {
    pattern:
      /\b(?:no|stop|disable|turn off|without)\s+(?:motion|animation|movement)\b/i,
    key: 'noMotion',
    label: 'Turn off decorative motion',
    apply: (prop) => {
      prop.quiet = true
      prop.pauseDecorations = true
    },
  },
  {
    pattern:
      /\b(?:no|mute|disable|turn off|without)\s+(?:sound|audio|music)\b/i,
    key: 'noSound',
    label: 'Keep ambient sound muted',
    apply: () => {},
  },
  {
    pattern: /\b(?:hide|no|remove)\s+(?:spending|money|expenses)\b/i,
    key: 'hideSpending',
    label: 'Hide Spending (records preserved)',
    hide: ['Spending', 'Savings & Budgets'],
  },
  {
    pattern: /\b(?:hide|no|remove)\s+(?:life stats|birthday|age)\b/i,
    key: 'hideLife',
    label: 'Hide Life stats (birthday preserved)',
    hide: ['Life stats'],
  },
  {
    pattern: /\bkeep\s+(?:the\s+)?coast\b/i,
    key: 'keepCoast',
    label: 'Keep Golden Coast scene',
    apply: chooseScene('coast'),
  },
  {
    pattern: /\bkeep\s+(?:the\s+)?meadow\b/i,
    key: 'keepMeadow',
    label: 'Keep Morning Meadow scene',
    apply: chooseScene('meadow'),
  },
  {
    pattern: /\bkeep\s+(?:the\s+)?alpine\b/i,
    key: 'keepAlpine',
    label: 'Keep Alpine Night scene',
    apply: chooseScene('alpine'),
  },
  {
    pattern: /\bkeep\s+(?:my\s+)?journal\b/i,
    key: 'keepJournal',
    label: 'Keep Journal visible',
    show: ['Journal'],
  },
]

const KNOWN_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'with',
  'for',
  'to',
  'in',
  'on',
  'my',
  'of',
  'keep',
  'show',
  'hide',
  'turn',
  'off',
  'no',
  'first',
  'near',
  'top',
  'up',
  'fewer',
  'cards',
  'text',
  'bigger',
  'larger',
  'large',
  'set',
  'mood',
  'make',
])

export function parseMoodPrompt(raw) {
  const text = String(raw || '').trim()
  if (!text) {
    return {
      recognized: false,
      proposals: [],
      unknownWords: [],
      notes: [],
    }
  }

  const lower = text.toLowerCase()
  const proposals = []
  const matchedTokens = new Set()

  // 1. Check explicit negations & keeps first (explicit restrictions win)
  const explicitSceneLock = /\bkeep\s+(?:the\s+)?(coast|meadow|alpine)\b/i.exec(
    lower,
  )
  for (const neg of NEGATIONS) {
    if (neg.pattern.test(lower)) {
      proposals.push({
        id: neg.key,
        label: neg.label,
        enabled: true,
        type: neg.hide ? 'hide' : neg.show ? 'show' : 'profile',
        neg,
      })
      neg.pattern
        .exec(lower)[0]
        .split(/\W+/)
        .forEach((w) => w && matchedTokens.add(w))
    }
  }

  // 2. Check deterministic rules
  let sceneProposed = Boolean(explicitSceneLock)
  for (const rule of RULES) {
    const hit = rule.words.find((w) => lower.includes(w))
    if (!hit) continue
    if (['meadow', 'coast', 'alpine'].includes(rule.id)) {
      if (sceneProposed) continue
      sceneProposed = true
    }
    if (rule.id === 'quiet' && proposals.some((p) => p.id === 'noMotion'))
      continue
    proposals.push({
      id: rule.id,
      label: rule.label,
      enabled: true,
      type: rule.promote ? 'promote' : 'profile',
      rule,
    })
    hit.split(/\W+/).forEach((w) => w && matchedTokens.add(w))
  }

  // Identify unknown words for transparent user feedback
  const words = lower.split(/[^a-z0-9]+/).filter(Boolean)
  const unknownWords = [
    ...new Set(
      words.filter((w) => !matchedTokens.has(w) && !KNOWN_STOPWORDS.has(w)),
    ),
  ]

  const notes = []
  if (!proposals.length) {
    notes.push(
      'No specific preset words matched. Your current layout is preserved; you can still pick a scene below.',
    )
  }
  if (proposals.some((p) => p.id === 'noSound')) {
    notes.push(
      'Ambient sound always starts off unless you turn it on manually.',
    )
  }

  return {
    recognized: proposals.length > 0,
    proposals,
    unknownWords,
    notes,
  }
}

export function applyMoodProposals(profile, proposals) {
  const next = {
    ...profile,
    order: [...profile.order],
    hidden: [...profile.hidden],
  }
  const promoted = []
  const hiddenSet = new Set(next.hidden)

  for (const p of proposals) {
    if (!p.enabled) continue
    if (p.rule) {
      p.rule.apply?.(next)
      if (p.rule.promote) promoted.push(...p.rule.promote)
    }
    if (p.neg) {
      p.neg.apply?.(next)
      if (p.neg.hide) p.neg.hide.forEach((w) => hiddenSet.add(w))
      if (p.neg.show) p.neg.show.forEach((w) => hiddenSet.delete(w))
    }
  }

  if (promoted.length) {
    const uniquePromoted = [...new Set(promoted)].filter((w) =>
      WIDGETS.includes(w),
    )
    uniquePromoted.forEach((w) => hiddenSet.delete(w))
    const rest = next.order.filter((w) => !uniquePromoted.includes(w))
    next.order = [...uniquePromoted, ...rest]
  }

  next.hidden = [...hiddenSet].filter((w) => WIDGETS.includes(w))
  return next
}

export function sceneForNow(profile, now) {
  return scheduledSceneForNow(profile, now) || profile.scene
}

export function scheduledSceneForNow(profile, now = new Date()) {
  const sched = profile?.scheduleScenes
  if (!sched?.enabled) return null
  const hhmm =
    String(now.getHours()).padStart(2, '0') +
    ':' +
    String(now.getMinutes()).padStart(2, '0')
  if (hhmm >= sched.night || hhmm < sched.morning) return 'alpine'
  if (hhmm >= sched.afternoon) return 'coast'
  return 'meadow'
}
