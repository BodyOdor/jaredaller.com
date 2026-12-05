import { useState } from 'react'
import { StatusPill } from '../components/Bits'
import { monthDay } from '../lib/dates'
import { smsHref, subMessage, telHref } from '../lib/phone'
import { companyLine, myStatusLabel } from '../lib/schedule'
import type { Sub, SundayCard, Teacher } from '../lib/types'

export function SubFinder({
  me,
  card,
  subs,
  today,
  busy,
  onBack,
  onCover,
  onUndo,
}: {
  me: Teacher
  card: SundayCard
  subs: Sub[]
  today: string
  busy: boolean
  onBack: () => void
  onCover: (name: string, phone: string) => void
  onUndo: () => void
}) {
  const [name, setName] = useState(card.subName ?? '')
  const [phone, setPhone] = useState(card.subPhone ?? '')
  const dateLabel = monthDay(card.date, today)
  const withLine = companyLine(card.teachers, me.id)

  return (
    <>
      <button type="button" className="text-button back" onClick={onBack}>
        Back to my Sundays
      </button>
      <h1>Find a sub</h1>
      <p className="lede">
        {card.className} · Sunday, {dateLabel}
        {withLine ? ` · ${withLine}` : ''}
      </p>
      <StatusPill status={card.status} label={myStatusLabel(card)} />
      {card.teachers.length > 1 ? (
        <p className="hint">This class shows as needing a sub, even if a co-teacher is listed.</p>
      ) : null}

      {subs.length === 0 ? (
        <div className="empty">
          <p>Nobody is on the sub list yet.</p>
          <p>You can still write down who said yes. An admin can add phone numbers later so Call and Text show up here.</p>
        </div>
      ) : (
        <ul className="people">
          {subs.map((sub) => {
            const message = subMessage({
              subName: sub.name,
              className: card.className,
              dateLabel,
              teacherName: me.full_name,
            })
            const call = sub.phone ? telHref(sub.phone) : null
            const text = sub.phone ? smsHref(sub.phone, message) : null
            return (
              <li key={sub.id} className="card person">
                <h2>{sub.name}</h2>
                {sub.phone ? <p>{sub.phone}</p> : <p className="muted">No phone number</p>}
                {sub.notes ? <p className="muted">{sub.notes}</p> : null}
                {text ? <p className="message-preview">{message}</p> : null}
                {call || text ? (
                  <div className="row-2">
                    {call ? (
                      <a className="button" href={call}>
                        Call
                      </a>
                    ) : (
                      <span />
                    )}
                    {text ? (
                      <a className="button text" href={text}>
                        Text
                      </a>
                    ) : null}
                  </div>
                ) : null}
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setName(sub.name)
                    setPhone(sub.phone ?? '')
                    window.setTimeout(() => {
                      document.getElementById('save-sub')?.scrollIntoView({ block: 'center' })
                      document.getElementById('sub-name')?.focus()
                    }, 0)
                  }}
                >
                  Use this name
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <form
        id="cover-form"
        className="card"
        onSubmit={(event) => {
          event.preventDefault()
          onCover(name, phone)
        }}
      >
        <h2>Who’s covering?</h2>
        <p className="hint">Enter whoever said yes, even if they aren’t on the list.</p>
        <div className="field">
          <label htmlFor="sub-name">Name</label>
          <input id="sub-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="sub-phone">Phone, if you have it</label>
          <input
            id="sub-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
          />
        </div>
        <button id="save-sub" type="submit" className="button" disabled={busy}>
          {busy ? 'Saving…' : 'Save the sub'}
        </button>
      </form>

      <button type="button" className="button secondary" disabled={busy} onClick={onUndo}>
        I’ll be there after all
      </button>
    </>
  )
}
