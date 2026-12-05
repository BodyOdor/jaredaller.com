import { useEffect, useState } from 'react'
import { Notice } from '../components/Bits'
import { monthDay, todayInNewYork } from '../lib/dates'
import { activeSubs, buildCards, firstName, gapCards, groupByDate, myCards } from '../lib/schedule'
import type { Actions, ScheduleData, SundayCard, Teacher } from '../lib/types'
import { Admin } from './Admin'
import { FullSchedule } from './FullSchedule'
import { MySchedule } from './MySchedule'
import { SubFinder } from './SubFinder'

function useHash(): [string, (next: string) => void] {
  const [hash, setHash] = useState(() => window.location.hash.replace(/^#/, ''))
  useEffect(() => {
    const onChange = () => setHash(window.location.hash.replace(/^#/, ''))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const navigate = (next: string) => {
    if (window.location.hash.replace(/^#/, '') === next) {
      setHash(next)
      return
    }
    window.location.hash = next
  }
  return [hash, navigate]
}

function parseHash(hash: string): { tab: 'mine' | 'everyone' | 'manage'; awayId: string | null } {
  if (hash.startsWith('away/')) return { tab: 'mine', awayId: decodeURIComponent(hash.slice(5)) }
  if (hash === 'everyone') return { tab: 'everyone', awayId: null }
  if (hash === 'manage') return { tab: 'manage', awayId: null }
  return { tab: 'mine', awayId: null }
}

export function ScheduleApp({
  me,
  data,
  actions,
  preview,
  onSignOut,
}: {
  me: Teacher
  data: ScheduleData
  actions: Actions
  preview: boolean
  onSignOut: () => void
}) {
  const today = todayInNewYork()
  const [hash, go] = useHash()
  const view = parseHash(hash)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const cards = buildCards(data, today)
  const mine = myCards(cards, me.id)
  const gaps = gapCards(cards)
  const away = view.awayId ? mine.find((card) => card.id === view.awayId) : undefined

  async function run(work: () => Promise<string | void>): Promise<boolean> {
    setBusy(true)
    setNotice(null)
    try {
      const message = await work()
      if (message) setNotice({ kind: 'ok', text: message })
      return true
    } catch (error) {
      setNotice({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      })
      return false
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!notice) return
    document.querySelector('.notice')?.scrollIntoView({ block: 'nearest' })
  }, [notice])

  async function awayFrom(card: SundayCard) {
    if (card.status === 'scheduled') {
      const ok = await run(async () => {
        await actions.markAway(card.id)
        return `Marked you away for ${monthDay(card.date, today)}.`
      })
      if (!ok) return
    }
    go(`away/${card.id}`)
  }

  return (
    <>
      {preview ? (
        <div className="banner">
          <div className="banner-inner">
            <p>Sample schedule for looking around. Nothing here is saved.</p>
            <button type="button" className="text-button" onClick={onSignOut}>
              Leave preview
            </button>
          </div>
        </div>
      ) : null}
      <div className="app">
        <header className="top">
          <div>
            <p className="kicker">Bethania Ward</p>
            <p className="brand">Sunday School</p>
          </div>
          <button type="button" className="text-button" onClick={onSignOut}>
            Sign out
          </button>
        </header>
        {notice ? <Notice kind={notice.kind} text={notice.text} /> : null}
        <main>
          {view.awayId && !away ? (
            <>
              <h1>Find a sub</h1>
              <p className="lede">That Sunday isn’t on your list.</p>
              <button type="button" className="button" onClick={() => go('mine')}>
                Back to my Sundays
              </button>
            </>
          ) : null}
          {away ? (
            <SubFinder
              me={me}
              card={away}
              subs={activeSubs(data.subs)}
              today={today}
              busy={busy}
              onBack={() => go('mine')}
              onCover={(name, phone) =>
                void run(async () => {
                  await actions.markCovered(away.id, name, phone)
                  return `Saved ${name.trim()} as the sub.`
                })
              }
              onUndo={() =>
                void run(async () => {
                  await actions.markScheduled(away.id)
                  go('mine')
                  return `You’re back on for ${monthDay(away.date, today)}.`
                })
              }
            />
          ) : null}
          {!view.awayId && view.tab === 'mine' ? (
            <MySchedule
              me={me}
              cards={mine}
              today={today}
              busy={busy}
              onAway={(card) => void awayFrom(card)}
              onOpen={(card) => go(`away/${card.id}`)}
              onUndo={(card) =>
                void run(async () => {
                  await actions.markScheduled(card.id)
                  return `You’re back on for ${monthDay(card.date, today)}.`
                })
              }
            />
          ) : null}
          {!view.awayId && view.tab === 'everyone' ? (
            <FullSchedule groups={groupByDate(cards)} today={today} gapCount={gaps.length} />
          ) : null}
          {!view.awayId && view.tab === 'manage' && me.is_admin ? (
            <Admin data={data} cards={cards} me={me} today={today} busy={busy} run={run} actions={actions} />
          ) : null}
          {!view.awayId && view.tab === 'manage' && !me.is_admin ? (
            <>
              <h1>Manage</h1>
              <p className="lede">Only an admin can change the schedule. You can still see your Sundays and the full list.</p>
              <button type="button" className="button" onClick={() => go('mine')}>
                My Sundays
              </button>
            </>
          ) : null}
        </main>
      </div>
      <nav className="tabbar" aria-label="Sections">
        <div className="tabbar-inner">
          <button
            type="button"
            aria-current={view.tab === 'mine' ? 'page' : undefined}
            onClick={() => {
              setNotice(null)
              go('mine')
            }}
          >
            My Sundays
          </button>
          <button
            type="button"
            aria-current={view.tab === 'everyone' ? 'page' : undefined}
            onClick={() => {
              setNotice(null)
              go('everyone')
            }}
          >
            Full schedule
            {gaps.length > 0 ? <span className="badge">{gaps.length}</span> : null}
          </button>
          {me.is_admin ? (
            <button
              type="button"
              aria-current={view.tab === 'manage' ? 'page' : undefined}
              onClick={() => {
                setNotice(null)
                go('manage')
              }}
            >
              Manage
            </button>
          ) : null}
        </div>
      </nav>
      <p className="sr-only">Signed in as {firstName(me.full_name)}.</p>
    </>
  )
}
