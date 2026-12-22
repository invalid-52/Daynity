import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  X,
  Check,
  ArrowUpRight,
  Pause,
  Play,
} from 'lucide-react'
import { SCENES } from '../model'

export function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Daynity home">
      <img width="41" height="36" src="./brand/daynity.svg" alt="" />
      Daynity
    </a>
  )
}

export function Footer() {
  return (
    <footer className="wrap">
      <Brand />
      <small className="credit">
        Made by <strong>RHLIVERSE</strong>
      </small>
      <a href="#home">
        Home <ArrowUpRight size={15} />
      </a>
    </footer>
  )
}

export function IconButton({ label, children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'icon ' + className}
      title={label}
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  )
}

export function Dialog({ title, close, children, wide = false }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const opener = document.activeElement
    el.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = prev
      if (opener && typeof opener.focus === 'function') opener.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide-dialog' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="row">
          <h2>{title}</h2>
          <IconButton label="Close" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Landscape({ scene, paused = false }) {
  const [displayed, setDisplayed] = useState(scene)
  const [incoming, setIncoming] = useState(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (scene === displayed) {
      setIncoming(null)
      return
    }
    let cancelled = false
    let timer
    const img = new Image()
    img.src = SCENES.find((s) => s.id === scene)?.src || ''
    img.onload = () => {
      if (cancelled) return
      setIncoming(scene)
      timer = setTimeout(() => {
        if (!cancelled) {
          setDisplayed(scene)
          setIncoming(null)
        }
      }, 550)
    }
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [scene, displayed])

  const activeScene = incoming || displayed

  return (
    <div
      className={'landscape' + (paused ? ' paused-motion' : '')}
      aria-hidden="true"
    >
      <img
        className={'view' + (loaded ? ' decoded' : '')}
        alt=""
        src={SCENES.find((s) => s.id === displayed)?.src}
        fetchPriority="high"
        onLoad={() => setLoaded(true)}
      />
      {incoming && (
        <img
          key={incoming}
          className="view crossfade"
          alt=""
          src={SCENES.find((s) => s.id === incoming)?.src}
        />
      )}
      {activeScene === 'alpine' ? (
        <svg className="sky-detail stars" viewBox="0 0 96 50">
          <path d="M13 7l1 5 4 1-4 1-1 5-1-5-4-1 4-1zm62 24 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM50 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        </svg>
      ) : (
        <svg className="sky-detail" viewBox="0 0 100 50">
          <path d="M12 27q10-2 14 3 5-8 16-8-11 3-15 12-6-6-15-7M51 10q6-1 10 2 4-5 12-5-9 3-12 8-4-4-10-5M69 35q7-2 11 1 4-5 11-4-8 2-11 7-4-3-11-4" />
        </svg>
      )}
    </div>
  )
}

export function Picker({ scene, select }) {
  return (
    <div className="picker">
      {SCENES.map((s) => (
        <button
          type="button"
          aria-pressed={scene === s.id}
          key={s.id}
          onClick={() => select(s.id)}
        >
          <img src={s.src} alt="" loading="lazy" />
          <span>
            {s.name}
            {scene === s.id && <Check size={16} />}
          </span>
        </button>
      ))}
    </div>
  )
}

export function SceneControl({ scene, select }) {
  const i = SCENES.findIndex((s) => s.id === scene)
  const step = (d) => select(SCENES[(i + d + SCENES.length) % SCENES.length].id)
  return (
    <div className="glass switch">
      <IconButton label="Previous scene" onClick={() => step(-1)}>
        <ChevronLeft />
      </IconButton>
      <span aria-live="polite">{SCENES[i].name}</span>
      <IconButton label="Next scene" onClick={() => step(1)}>
        <ChevronRight />
      </IconButton>
    </div>
  )
}

export function MotionToggle({ paused, onToggle }) {
  return (
    <button
      type="button"
      className="glass motion-toggle"
      aria-label={
        paused ? 'Resume decorative motion' : 'Pause decorative motion'
      }
      aria-pressed={paused}
      onClick={onToggle}
    >
      {paused ? <Play size={14} /> : <Pause size={14} />}
      <span>{paused ? 'Motion paused' : 'Pause motion'}</span>
    </button>
  )
}

export function playSoftChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.001, now + i * 0.14)
      gain.gain.exponentialRampToValueAtTime(0.04, now + i * 0.14 + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 1.1)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.14)
      osc.stop(now + i * 0.14 + 1.2)
    })
    setTimeout(() => ctx.close().catch(() => {}), 2000)
  } catch {
    // Ignore audio errors
  }
}

export function Sound({ showVolume = false, onStateChange }) {
  const audio = useRef(null)
  const gainRef = useRef(null)
  const [on, set] = useState(false)
  const [vol, setVol] = useState(35)

  useEffect(
    () => () => {
      audio.current?.close().catch(() => {})
    },
    [],
  )

  useEffect(() => {
    if (gainRef.current && audio.current) {
      gainRef.current.gain.setTargetAtTime(
        (vol / 100) * 0.09,
        audio.current.currentTime,
        0.1,
      )
    }
  }, [vol])

  function toggle() {
    if (audio.current) {
      audio.current.close().catch(() => {})
      audio.current = null
      gainRef.current = null
      set(false)
      onStateChange?.(false)
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    audio.current = ctx
    const output = ctx.createGain()
    output.gain.value = 0
    output.gain.linearRampToValueAtTime(
      (vol / 100) * 0.09,
      ctx.currentTime + 1.8,
    )
    output.connect(ctx.destination)
    gainRef.current = output
    ;[146.83, 220, 293.66, 369.99, 554.37].forEach((f, i) => {
      const note = ctx.createOscillator(),
        level = ctx.createGain(),
        wave = ctx.createOscillator(),
        mod = ctx.createGain()
      note.frequency.value = f
      level.gain.value = 0.38
      wave.frequency.value = 0.032 + i * 0.017
      mod.gain.value = 0.36
      wave.connect(mod).connect(level.gain)
      note.connect(level).connect(output)
      wave.start()
      note.start()
    })
    set(true)
    onStateChange?.(true)
  }

  if (!window.AudioContext && !window.webkitAudioContext) return null
  return (
    <div className="sound-wrap">
      <button
        type="button"
        className="glass sound"
        aria-label="Ambient sound"
        aria-pressed={on}
        onClick={toggle}
      >
        {on ? <Volume2 /> : <VolumeX />}
        <span>Sound {on ? 'on' : 'off'}</span>
      </button>
      {showVolume && on && (
        <label className="glass vol-pill">
          <span className="sr-only">Ambient volume</span>
          <input
            type="range"
            min="5"
            max="100"
            value={vol}
            aria-label="Ambient volume"
            onChange={(e) => setVol(Number(e.target.value))}
          />
        </label>
      )}
    </div>
  )
}
