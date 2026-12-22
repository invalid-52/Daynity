import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { SCENES } from '../model'
import { Dialog } from './Common'

export function Welcome({ scene, onContinue }) {
  const [name, setName] = useState('')
  const input = useRef(null)
  const skip = () => onContinue('')

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
  }, [])

  return (
    <Dialog title="Welcome to Daynity" close={skip}>
      <form
        className="welcome-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim()) onContinue(name.trim())
        }}
      >
        <img src={SCENES.find((s) => s.id === scene)?.src} alt="" />
        <label>
          What should we call you?
          <input
            ref={input}
            name="firstName"
            autoComplete="given-name"
            enterKeyHint="done"
            placeholder="Your first name or nickname"
            aria-describedby="welcome-hint"
            maxLength={32}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <small id="welcome-hint">
          We’ll use this name in your daily greeting. You can change it anytime
          in Customize → Personal.
        </small>
        <div className="row">
          <button type="button" className="link" onClick={skip}>
            Skip
          </button>
          <button type="submit" className="btn solid" disabled={!name.trim()}>
            Continue <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </form>
    </Dialog>
  )
}
