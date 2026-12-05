import { DateHeading, StatusPill } from '../components/Bits'
import { nameList, rosterStatusLabel } from '../lib/schedule'
import { telHref } from '../lib/phone'
import type { SundayCard } from '../lib/types'

export function FullSchedule({
  groups,
  today,
  gapCount,
}: {
  groups: { date: string; cards: SundayCard[] }[]
  today: string
  gapCount: number
}) {
  return (
    <>
      <h1>Full schedule</h1>
      <p className="lede">Every class, Sunday by Sunday. A highlighted card still needs a sub.</p>
      {gapCount > 0 ? (
        <p className="gap-summary">{gapCount === 1 ? '1 class still needs a sub.' : `${gapCount} classes still need a sub.`}</p>
      ) : groups.length > 0 ? (
        <p className="hint">Every class on the schedule has a teacher or a sub.</p>
      ) : null}
      {groups.length === 0 ? (
        <div className="empty">
          <p>No Sundays have been added yet.</p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.date} className="day">
            <DateHeading date={group.date} today={today} />
            {group.cards.map((card) => {
              const call = card.status === 'covered' && card.subPhone ? telHref(card.subPhone) : null
              return (
                <article key={card.id} className={card.status === 'absent' ? 'card gap' : 'card'}>
                  <h3 className="class-name">{card.className}</h3>
                  <p>{nameList(card.teachers.map((teacher) => teacher.name))}</p>
                  <StatusPill status={card.status} label={rosterStatusLabel(card)} />
                  {call && card.subName ? (
                    <p className="call-line">
                      <a href={call}>Call {card.subName}</a>
                    </p>
                  ) : null}
                </article>
              )
            })}
          </section>
        ))
      )}
    </>
  )
}
