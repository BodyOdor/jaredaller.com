import { useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { createLiveActions, createPreviewActions, loadSchedule } from './lib/api'
import { authErrorFromUrl, cleanAuthErrorFromUrl } from './lib/errors'
import { emptyData, sampleData } from './lib/previewData'
import { findMe } from './lib/schedule'
import { getSupabase } from './lib/supabase'
import type { ScheduleData } from './lib/types'
import { ScheduleApp } from './screens/ScheduleApp'
import { Gate, SignIn } from './screens/SignIn'

function previewKind(): 'sample' | 'empty' | null {
  const value = new URLSearchParams(window.location.search).get('preview')
  if (value === '1' || value === 'sample') return 'sample'
  if (value === 'empty') return 'empty'
  return null
}

function leavePreview() {
  window.location.assign(window.location.pathname)
}

export function App() {
  const preview = previewKind()
  if (preview) return <PreviewApp kind={preview} />
  return <LiveApp />
}

function PreviewApp({ kind }: { kind: 'sample' | 'empty' }) {
  const initial = kind === 'empty' ? emptyData() : sampleData()
  const [data, setData] = useState<ScheduleData>(initial.data)
  const ref = useRef(data)
  ref.current = data
  const actions = useMemo(() => createPreviewActions(() => ref.current, setData), [])
  const me = data.teachers.find((teacher) => teacher.id === initial.meId)
  if (!me) {
    return (
      <Gate title="Preview">
        The sample teacher is missing.
      </Gate>
    )
  }
  return <ScheduleApp me={me} data={data} actions={actions} preview onSignOut={leavePreview} />
}

function LiveApp() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [data, setData] = useState<ScheduleData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [tick, setTick] = useState(0)
  const dataRef = useRef<ScheduleData | null>(null)
  dataRef.current = data

  useEffect(() => {
    const initialError = authErrorFromUrl()
    let ignore = false
    const supabase = getSupabase()
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (ignore) return
      setSession(sessionData.session)
      setReady(true)
      if (initialError && !sessionData.session) setLinkError(initialError)
      cleanAuthErrorFromUrl()
    })
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      if (ignore) return
      setSession(next)
      setReady(true)
    })
    return () => {
      ignore = true
      subscription.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) return
    let ignore = false
    setLoading(dataRef.current === null)
    loadSchedule()
      .then((next) => {
        if (ignore) return
        setData(next)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (ignore) return
        setLoadError(error instanceof Error ? error.message : 'We could not load the schedule.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [session, tick])

  const reload = async () => {
    const next = await loadSchedule()
    setData(next)
    setLoadError(null)
  }

  const actions = useMemo(
    () =>
      createLiveActions(() => {
        if (!dataRef.current) throw new Error('The schedule is still loading.')
        return dataRef.current
      }, reload),
    [],
  )

  async function signOut() {
    window.location.hash = ''
    await getSupabase().auth.signOut({ scope: 'local' })
    setData(null)
    setSession(null)
  }

  if (!ready || (session && loading && !data)) {
    return <Gate title="Sunday School">Opening your schedule…</Gate>
  }
  if (!session) return <SignIn linkError={linkError} />
  if (loadError && !data) {
    return (
      <Gate title="We couldn’t open the schedule" action={
        <div className="stack">
          <button type="button" className="button" onClick={() => setTick((value) => value + 1)}>
            Try again
          </button>
          <button type="button" className="button secondary" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      }>
        {loadError}
      </Gate>
    )
  }
  if (!data) return <Gate title="Sunday School">Opening your schedule…</Gate>

  const me = findMe(data.teachers, session.user)
  if (!me) {
    return (
      <Gate
        title="We couldn’t find you"
        action={
          <button type="button" className="button" onClick={() => void signOut()}>
            Sign out
          </button>
        }
      >
        {`You’re signed in as ${session.user.email ?? 'this email'}, but that address isn’t on the teacher list yet. Ask an admin to add it, then sign in again.`}
      </Gate>
    )
  }

  return <ScheduleApp me={me} data={data} actions={actions} preview={false} onSignOut={() => void signOut()} />
}
