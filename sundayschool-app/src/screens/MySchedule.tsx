import { DateHeading, StatusPill } from '../components/Bits'
import { companyLine, firstName, myStatusLabel } from '../lib/schedule'
import { telHref } from '../lib/phone'
import type { SundayCard, Teacher } from '../lib/types'

export function MySchedule({
  me,
  cards,
  today,
  busy,
  onAway,
  onOpen,
  onUndo,
}: {
  me: Teacher
  cards: SundayCard[]
  today: string
  busy: boolean
  onAway: (card: SundayCard) => void
  onOpen: (card: SundayCard) => void
  onUndo: (card: SundayCard) => void
}) {
  return (
    <>
      <h1>My Sundays</h1>
      <p className="lede">Hi {firstName(me.full_name)}. Here are the Sundays you’re teaching.</p>
      {cards.length === 0 ? (
        <div className="empty">
          <p>You don’t have any upcoming Sundays yet.</p>
          <p>When an admin puts you on a Sunday, it will show up here.</p>
        </div>
      ) : (
        cards.map((card) => {
          const withLine = companyLine(card.teachers, me.id)
          const call = card.status === 'covered' && card.subPhone ? telHref(card.subPhone) : null
          return (
            <article key={card.id} className={card.status === 'absent' ? 'card gap' : 'card'}>
              <DateHeading date={card.date} today={today} />
              <p className="class-name">{card.className}</p>
              {withLine ? <p className="muted">{withLine}</p> : null}
              <StatusPill status={card.status} label={myStatusLabel(card)} />
              {call && card.subName ? (
                <p className="call-line">
                  <a href={call}>Call {card.subName}</a>
                </p>
              ) : null}
              {card.status === 'scheduled' && card.teachers.length > 1 ? (
                <p className="hint">If you’re away, this class shows as needing a sub, even if a co-teacher is listed.</p>
              ) : null}
              <div className="stack">
                {card.status === 'scheduled' ? (
                  <button type="button" className="button away" disabled={busy} onClick={() => onAway(card)}>
                    I’ll be away
                  </button>
                ) : null}
                {card.status === 'absent' ? (
                  <button type="button" className="button" disabled={busy} onClick={() => onOpen(card)}>
                    Find a sub
                  </button>
                ) : null}
                {card.status === 'covered' ? (
                  <button type="button" className="button" disabled={busy} onClick={() => onOpen(card)}>
                    Change the sub
                  </button>
                ) : null}
                {card.status !== 'scheduled' ? (
                  <button type="button" className="button secondary" disabled={busy} onClick={() => onUndo(card)}>
                    I’ll be there
                  </button>
                ) : null}
              </div>
            </article>
          )
        })
      )}
    </>
  )
}
