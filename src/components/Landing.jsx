import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CirclePlay,
  Plus,
  Sprout,
  ChartNoAxesCombined,
  Timer,
  Menu,
  X,
  Droplet,
  Check,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import {
  Brand,
  Footer,
  Landscape,
  Picker,
  SceneControl,
  Sound,
  IconButton,
  MotionToggle,
} from './Common'
import { SCENES } from '../model'

const features = [
  [
    Sprout,
    'Today',
    'Check off a habit, log your sleep or jot down a thought. Everything you track lives on one page.',
    'Open sample day',
    'today',
  ],
  [
    ChartNoAxesCombined,
    'Insights',
    'See how a week or a month unfolded. Pick a day to revisit its numbers and your journal entry.',
    'Explore trends',
    'insights',
  ],
  [
    Timer,
    'Focus',
    'Pick one thing to do, choose a timer and settle into a landscape with optional ambient sound.',
    'Try the timer',
    'focus',
  ],
]

const faq = [
  [
    'Do I need an account?',
    'No. Open your dashboard and start with any tracker. Your name, birthday and goals are optional.',
  ],
  [
    'Where does my data go?',
    'Your entries stay in this browser on this device. Use Customize → Data to download a backup before clearing browser storage or changing devices. Anyone who uses this browser profile can see your entries.',
  ],
  [
    'What happens at midnight?',
    'A fresh day starts at local midnight. Your habits carry over unchecked. Your previous entries stay in Insights.',
  ],
  [
    'Can I make it my own?',
    'Yes. Describe your ideal dashboard in plain words, choose a named layout, set your greeting and goals, and reorder or hide any widget without losing history.',
  ],
]

export function Landing({
  scene,
  select,
  returning = false,
  paused = false,
  onTogglePause,
  onStartTour,
}) {
  const [menu, setMenu] = useState(false)
  // Isolated local sandbox state (never touches personal storage)
  const [sandboxHabits, setSandboxHabits] = useState([
    { id: 's1', label: 'Morning walk', done: false },
    { id: 's2', label: 'Read 10 pages', done: true },
  ])
  const [sandboxWater, setSandboxWater] = useState(3)

  const doneCount = sandboxHabits.filter((h) => h.done).length
  const bloomLevel = doneCount + (sandboxWater >= 4 ? 1 : 0)

  function resetSandbox() {
    setSandboxHabits([
      { id: 's1', label: 'Morning walk', done: false },
      { id: 's2', label: 'Read 10 pages', done: true },
    ])
    setSandboxWater(3)
  }

  return (
    <>
      <main>
        <section className="hero">
          <Landscape scene={scene} paused={paused} />
          <header className="topbar marketing">
            <Brand />
            <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}>
              <a href="#inside">Features</a>
              <a href="#scenes">Scenes</a>
              <a href="#faq">FAQ</a>
            </nav>
            <a className="btn outline enter" href="#today">
              Open dashboard <ArrowUpRight size={17} />
            </a>
            <IconButton
              className="hamb"
              label="Menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </IconButton>
          </header>
          <div className="hero-copy">
            <h1>
              Life, one day
              <br />
              <em>at a time.</em>
            </h1>
            <p>
              Track your habits, health and spending in one
              <br className="desktop" /> beautifully simple daily dashboard.
            </p>
            <div className="actions">
              <a className="btn solid" href="#today">
                {returning ? 'Resume my day' : 'Start my day'} <ArrowRight />
              </a>
              <a className="btn light" href="#demo/today">
                <CirclePlay />
                Try a demo
              </a>
            </div>
          </div>
          <div className="scenery">
            <div className="row" style={{ gap: 8 }}>
              <SceneControl scene={scene} select={select} />
              {onTogglePause && (
                <MotionToggle paused={paused} onToggle={onTogglePause} />
              )}
            </div>
            <Sound />
          </div>
        </section>

        <section id="inside" className="wrap segment">
          <p className="overline">Inside Daynity</p>
          <h2>
            A little more <em>clarity.</em>
          </h2>

          <div className="sandbox-card" aria-label="Interactive preview">
            <div className="sandbox-controls">
              <div className="row">
                <strong>Try a quick tap</strong>
                <button
                  type="button"
                  className="link"
                  onClick={resetSandbox}
                >
                  <RotateCcw size={14} /> Reset demo
                </button>
              </div>
              <p className="muted" style={{ fontSize: 14, textAlign: 'left' }}>
                This miniature preview stays on this page and never touches your personal records.
              </p>
              <div className="habitlist">
                {sandboxHabits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    role="checkbox"
                    aria-checked={h.done}
                    className="row line"
                    onClick={() =>
                      setSandboxHabits((prev) =>
                        prev.map((x) =>
                          x.id === h.id ? { ...x, done: !x.done } : x,
                        ),
                      )
                    }
                  >
                    <span className="row" style={{ gap: 10 }}>
                      <i>{h.done && <Check size={14} strokeWidth={3} />}</i>
                      <span
                        style={{
                          textDecoration: h.done ? 'line-through' : 'none',
                        }}
                      >
                        {h.label}
                      </span>
                    </span>
                    <small>{h.done ? 'Done' : 'Tap'}</small>
                  </button>
                ))}
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <span className="row" style={{ gap: 6 }}>
                  <Droplet size={17} /> <b>{sandboxWater}</b> / 8 glasses
                </span>
                <button
                  type="button"
                  className="btn outline"
                  style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                  onClick={() => setSandboxWater((w) => Math.min(8, w + 1))}
                >
                  <Plus size={15} /> Add glass
                </button>
              </div>
            </div>

            <div className="sandbox-landscape">
              <img
                src={SCENES.find((s) => s.id === scene)?.src}
                alt=""
                loading="lazy"
              />
              <svg
                className="sandbox-bloom"
                viewBox="0 0 240 120"
                aria-hidden="true"
              >
                <circle
                  cx="55"
                  cy="88"
                  r={doneCount >= 1 ? 6 : 3}
                  fill={doneCount >= 1 ? '#ffd166' : 'rgba(255,255,255,0.55)'}
                />
                <circle
                  cx="120"
                  cy="78"
                  r={doneCount >= 2 ? 7 : 3}
                  fill={doneCount >= 2 ? '#ffd166' : 'rgba(255,255,255,0.55)'}
                />
                <circle
                  cx="185"
                  cy="86"
                  r={sandboxWater >= 4 ? 7 : 3}
                  fill={sandboxWater >= 4 ? '#94cdec' : 'rgba(255,255,255,0.55)'}
                />
              </svg>
              <div className="sandbox-caption">
                <span>
                  {bloomLevel === 3
                    ? 'All 3 lights in bloom'
                    : `${bloomLevel} of 3 details lit`}
                </span>
                {onStartTour && (
                  <button
                    type="button"
                    className="link"
                    style={{ color: '#fff' }}
                    onClick={onStartTour}
                  >
                    Guided tour <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="feature-list">
            {features.map(([I, title, body, action, hash]) => (
              <article key={hash}>
                <I size={29} strokeWidth={1.6} />
                <h3>{title}</h3>
                <p>{body}</p>
                <a href={'#demo/' + hash}>
                  {action} <ArrowUpRight size={17} />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section id="scenes" className="wrap segment">
          <p className="overline">Choose your scene</p>
          <h2>
            Find your <em>view.</em>
          </h2>
          <Picker scene={scene} select={select} />
          <a className="btn solid" href="#today" style={{ marginTop: 28 }}>
            Use this scene <ArrowRight />
          </a>
        </section>

        <section className="wrap segment privacy-strip">
          <div className="privacy-box">
            <ShieldCheck size={28} strokeWidth={1.6} />
            <div>
              <h3>Private by design</h3>
              <p className="muted">
                No account, no cloud sync, no analytics or tracking scripts. Your
                entries stay on your device, and you can export or restore a JSON
                backup anytime.
              </p>
            </div>
          </div>
        </section>

        <section id="faq" className="wrap segment">
          <div>
            <p className="overline">FAQ</p>
            <h2>
              Good to <em>know.</em>
            </h2>
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={20} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
