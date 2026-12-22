import { dateKey, uid } from './model.js'

export const FOCUS_STORAGE = 'daynity-focus-v2'
export const FOCUS_COMPLETED_KEY = 'daynity-focus-done-v2'

export function createFocusState(length = 25, task = '') {
  return {
    sessionId: uid(),
    mode: 'countdown', // 'countdown' | 'stopwatch'
    phase: 'work', // 'work' | 'break'
    cycles: false,
    breakLength: 5,
    task,
    length,
    remaining: length * 60,
    elapsed: 0,
    targetAt: 0,
    startedAt: 0,
    status: 'idle', // 'idle' | 'running' | 'paused' | 'completed'
    completedDateKey: '',
    parked: [],
    parkDraft: '',
  }
}

export function loadFocusState() {
  try {
    const raw = localStorage.getItem(FOCUS_STORAGE)
    if (!raw) return createFocusState()
    const s = JSON.parse(raw)
    if (
      !s ||
      typeof s.sessionId !== 'string' ||
      !Number.isInteger(s.length) ||
      s.length < 1 ||
      s.length > 180 ||
      !Number.isFinite(s.targetAt) ||
      !Number.isFinite(s.startedAt) ||
      !Array.isArray(s.parked) ||
      s.parked.some((p) => !p || typeof p.text !== 'string')
    )
      return createFocusState()
    return { ...createFocusState(), ...s }
  } catch {
    return createFocusState()
  }
}

export function saveFocusState(state, demo) {
  if (demo) return
  try {
    localStorage.setItem(FOCUS_STORAGE, JSON.stringify(state))
  } catch {
    // Storage full or unavailable
  }
}

export function loadCompletedIds(demo) {
  if (demo) return []
  try {
    const raw = localStorage.getItem(FOCUS_COMPLETED_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function markSessionCompletedOnce(sessionId, demo) {
  if (demo) return true
  try {
    const ids = loadCompletedIds(false)
    if (ids.includes(sessionId)) return false
    const next = [...ids.slice(-49), sessionId]
    localStorage.setItem(FOCUS_COMPLETED_KEY, JSON.stringify(next))
    return true
  } catch {
    return true
  }
}

/**
 * Compute current timer display & check for expiration using timestamps.
 * For countdowns, completed minutes are recorded against the local calendar
 * day of the scheduled finish timestamp (`targetAt`).
 */
export function evaluateFocusTick(state, nowMs = Date.now()) {
  if (state.status !== 'running') return { next: state, justCompleted: null }

  if (state.mode === 'stopwatch') {
    const elapsed = Math.max(0, Math.floor((nowMs - state.startedAt) / 1000))
    return { next: { ...state, elapsed }, justCompleted: null }
  }

  const left = Math.max(0, Math.ceil((state.targetAt - nowMs) / 1000))
  if (left > 0) {
    return { next: { ...state, remaining: left }, justCompleted: null }
  }

  // Countdown finished! Determine local date of scheduled finish.
  const finishDate = new Date(state.targetAt || nowMs)
  const finishKey = dateKey(finishDate)
  const loggedMinutes = state.phase === 'work' ? state.length : 0

  return {
    next: {
      ...state,
      remaining: 0,
      targetAt: 0,
      status: 'completed',
      completedDateKey: finishKey,
    },
    justCompleted: {
      sessionId: state.sessionId,
      minutes: loggedMinutes,
      dateKey: finishKey,
      phase: state.phase,
    },
  }
}

export function startFocus(state, nowMs = Date.now()) {
  if (state.mode === 'stopwatch') {
    const startedAt = nowMs - (state.elapsed || 0) * 1000
    return { ...state, status: 'running', startedAt }
  }
  const rem = state.remaining > 0 ? state.remaining : state.length * 60
  return {
    ...state,
    sessionId: state.status === 'completed' ? uid() : state.sessionId,
    remaining: rem,
    targetAt: nowMs + rem * 1000,
    status: 'running',
    completedDateKey: '',
  }
}

export function pauseFocus(state, nowMs = Date.now()) {
  if (state.status !== 'running') return state
  if (state.mode === 'stopwatch') {
    const elapsed = Math.max(0, Math.floor((nowMs - state.startedAt) / 1000))
    return { ...state, status: 'paused', elapsed }
  }
  const remaining = Math.max(1, Math.ceil((state.targetAt - nowMs) / 1000))
  return { ...state, status: 'paused', remaining, targetAt: 0 }
}

export function resetFocus(state, length = state.length, phase = state.phase) {
  return {
    ...state,
    sessionId: uid(),
    phase,
    length,
    remaining: length * 60,
    elapsed: 0,
    targetAt: 0,
    startedAt: 0,
    status: 'idle',
    completedDateKey: '',
  }
}
