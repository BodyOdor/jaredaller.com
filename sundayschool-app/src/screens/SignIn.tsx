import { useState, type ReactNode } from 'react'
import { BookMark } from '../components/Bits'
import { friendlySignInError } from '../lib/errors'
import { magicLinkRedirect } from '../lib/redirect'
import { getSupabase } from '../lib/supabase'
import { assertEmail } from '../lib/validate'

export function SignIn({ linkError }: { linkError: string | null }) {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(linkError)
  const [sending, setSending] = useState(false)

  async function send(address: string) {
    setSending(true)
    setError(null)
    try {
      const clean = assertEmail(address)
      const { error: authError } = await getSupabase().auth.signInWithOtp({
        email: clean,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: magicLinkRedirect(window.location.origin, import.meta.env.BASE_URL),
        },
      })
      if (authError) {
        setError(friendlySignInError(authError))
        return
      }
      setSentTo(clean)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't send the link. Please try again.")
    } finally {
      setSending(false)
    }
  }

  if (sentTo) {
    return (
      <main className="signin">
        <BookMark />
        <p className="kicker">Bethania Ward</p>
        <h1>Check your email</h1>
        <p className="lede">
          We sent a sign-in link to <strong>{sentTo}</strong>. Open it on this phone. The link expires in about an hour.
        </p>
        <p className="lede">If it doesn’t arrive, check spam, or ask an admin to invite this email.</p>
        <div className="stack">
          <button type="button" className="button" disabled={sending} onClick={() => void send(sentTo)}>
            {sending ? 'Sending…' : 'Send the link again'}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setSentTo(null)
              setError(null)
            }}
          >
            Use a different email
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="signin">
      <BookMark />
      <p className="kicker">Bethania Ward</p>
      <h1>Sunday School</h1>
      <p className="lede">See your teaching Sundays, find a sub, and check the whole ward — from your phone.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void send(email)
        }}
      >
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="hint">Use the email address on the teacher list. We’ll send a link — no password.</p>
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="button" disabled={sending || email.trim() === ''}>
          {sending ? 'Sending…' : 'Email me a link'}
        </button>
      </form>
    </main>
  )
}

export function Gate({ title, children, action }: { title: string; children: string; action?: ReactNode }) {
  return (
    <main className="signin">
      <BookMark />
      <p className="kicker">Bethania Ward</p>
      <h1>{title}</h1>
      <p className="lede">{children}</p>
      {action}
    </main>
  )
}
