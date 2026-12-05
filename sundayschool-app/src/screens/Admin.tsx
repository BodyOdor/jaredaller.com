import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ConfirmRemove, DateHeading, Field, StatusPill } from '../components/Bits'
import { addDays, formatLong, isSunday, monthDay, nextSundayOnOrAfter, parseISODate, weekdayName } from '../lib/dates'
import { planGenerate } from '../lib/plan'
import { classNamesForTeacher, nameList, rosterStatusLabel, sortedClasses, sortedTeachers, styleLabel, usualTeacherIds } from '../lib/schedule'
import type {
  Actions,
  AssignmentInput,
  AssignmentStatus,
  ClassRow,
  ScheduleData,
  SubInput,
  SundayCard,
  Teacher,
  TeacherInput,
  TeachMode,
} from '../lib/types'

type Run = (work: () => Promise<string | void>) => Promise<boolean>

function Disclosure({ title, startOpen = false, children }: { title: string; startOpen?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.open = startOpen
  }, [startOpen])
  return (
    <details className="panel" ref={ref}>
      <summary>{title}</summary>
      {children}
    </details>
  )
}

function toggle(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}

function dateHint(value: string, today: string): { text: string; bad: boolean } {
  if (!value) return { text: 'Pick a Sunday.', bad: false }
  if (!parseISODate(value)) return { text: "That date doesn't look right.", bad: true }
  if (!isSunday(value)) return { text: `${weekdayName(value)} isn’t a Sunday.`, bad: true }
  return { text: formatLong(value, today), bad: false }
}

export function Admin({
  data,
  cards,
  me,
  today,
  busy,
  run,
  actions,
}: {
  data: ScheduleData
  cards: SundayCard[]
  me: Teacher
  today: string
  busy: boolean
  run: Run
  actions: Actions
}) {
  const [section, setSection] = useState<'sundays' | 'subs' | 'teachers' | 'gaps'>('sundays')
  const [editingId, setEditingId] = useState<string | null>(null)
  const gaps = cards.filter((card) => card.status === 'absent')
  const classes = sortedClasses(data.classes)
  const teachers = sortedTeachers(data.teachers)

  return (
    <>
      <h1>Manage</h1>
      <p className="lede">Add Sundays, subs, and teachers.</p>
      <div className="seg" role="tablist" aria-label="Manage">
        {(
          [
            ['sundays', 'Sundays'],
            ['subs', 'Subs'],
            ['teachers', 'Teachers'],
            ['gaps', 'Gaps'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={section === id} onClick={() => setSection(id)}>
            {label}
            {id === 'gaps' && gaps.length > 0 ? <span className="badge">{gaps.length}</span> : null}
          </button>
        ))}
      </div>

      {section === 'sundays' ? (
        <Sundays
          data={data}
          cards={cards}
          classes={classes}
          teachers={teachers}
          today={today}
          busy={busy}
          editingId={editingId}
          setEditingId={setEditingId}
          run={run}
          actions={actions}
        />
      ) : null}
      {section === 'subs' ? <Subs data={data} busy={busy} run={run} actions={actions} /> : null}
      {section === 'teachers' ? (
        <Teachers data={data} classes={classes} teachers={teachers} me={me} busy={busy} run={run} actions={actions} />
      ) : null}
      {section === 'gaps' ? (
        <Gaps
          gaps={gaps}
          today={today}
          onEdit={(id) => {
            setEditingId(id)
            setSection('sundays')
          }}
        />
      ) : null}
    </>
  )
}

function Sundays({
  data,
  cards,
  classes,
  teachers,
  today,
  busy,
  editingId,
  setEditingId,
  run,
  actions,
}: {
  data: ScheduleData
  cards: SundayCard[]
  classes: ClassRow[]
  teachers: Teacher[]
  today: string
  busy: boolean
  editingId: string | null
  setEditingId: (id: string | null) => void
  run: Run
  actions: Actions
}) {
  if (classes.length === 0) {
    return <div className="empty">No classes are set up yet.</div>
  }
  if (teachers.length === 0) {
    return <div className="empty">Add a teacher first, under Teachers.</div>
  }

  const blank: AssignmentInput = {
    sundayDate: nextSundayOnOrAfter(today),
    classId: classes[0].id,
    teacherIds: usualTeacherIds(data, classes[0].id),
    status: 'scheduled',
    subName: '',
    subPhone: '',
  }

  return (
    <>
      <Disclosure title="Add one Sunday" startOpen={cards.length === 0}>
        <AssignmentForm
          initial={blank}
          classes={classes}
          teachers={teachers}
          data={data}
          today={today}
          busy={busy}
          submitLabel="Add this Sunday"
          onSubmit={(input) =>
            run(async () => {
              await actions.saveAssignment(input)
              const className = classes.find((row) => row.id === input.classId)?.name ?? 'That class'
              return `Added ${className} for ${formatLong(input.sundayDate, today)}.`
            })
          }
        />
      </Disclosure>
      <Disclosure title="Add every Sunday in a stretch">
        <GenerateForm data={data} classes={classes} teachers={teachers} today={today} busy={busy} run={run} actions={actions} />
      </Disclosure>

      {cards.length === 0 ? (
        <div className="empty">
          <p>Nothing on the schedule yet.</p>
        </div>
      ) : (
        cards.map((card) =>
          editingId === card.id ? (
            <AssignmentForm
              key={card.id}
              initial={{
                id: card.id,
                sundayDate: card.date,
                classId: card.classId,
                teacherIds: card.teachers.map((teacher) => teacher.id),
                status: card.status,
                subName: card.subName ?? '',
                subPhone: card.subPhone ?? '',
              }}
              classes={classes}
              teachers={teachers}
              data={data}
              today={today}
              busy={busy}
              submitLabel="Save"
              onCancel={() => setEditingId(null)}
              onSubmit={async (input) => {
                const ok = await run(async () => {
                  await actions.saveAssignment(input)
                  return `Saved ${card.className} for ${formatLong(input.sundayDate, today)}.`
                })
                if (ok) setEditingId(null)
              }}
            />
          ) : (
            <article key={card.id} className={card.status === 'absent' ? 'card gap' : 'card'}>
              <DateHeading date={card.date} today={today} as="h3" />
              <p className="class-name">{card.className}</p>
              <p>{nameList(card.teachers.map((teacher) => teacher.name))}</p>
              <StatusPill status={card.status} label={rosterStatusLabel(card)} />
              <div className="row-2">
                <button type="button" className="button secondary" onClick={() => setEditingId(card.id)}>
                  Edit
                </button>
                <ConfirmRemove
                  label="Remove"
                  question={`Remove ${card.className} on ${monthDay(card.date, today)}?`}
                  busy={busy}
                  onConfirm={() =>
                    void run(async () => {
                      await actions.removeAssignment(card.id)
                      return `Removed ${card.className} on ${monthDay(card.date, today)}.`
                    })
                  }
                />
              </div>
            </article>
          ),
        )
      )}
    </>
  )
}

function AssignmentForm({
  initial,
  classes,
  teachers,
  data,
  today,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: AssignmentInput
  classes: ClassRow[]
  teachers: Teacher[]
  data: ScheduleData
  today: string
  busy: boolean
  submitLabel: string
  onSubmit: (input: AssignmentInput) => Promise<boolean | void> | boolean | void
  onCancel?: () => void
}) {
  const [sundayDate, setSundayDate] = useState(initial.sundayDate)
  const [classId, setClassId] = useState(initial.classId)
  const [teacherIds, setTeacherIds] = useState(initial.teacherIds)
  const [teachersTouched, setTeachersTouched] = useState(false)
  const [status, setStatus] = useState<AssignmentStatus>(initial.status)
  const [subName, setSubName] = useState(initial.subName)
  const [subPhone, setSubPhone] = useState(initial.subPhone)
  const hint = dateHint(sundayDate, today)

  return (
    <form
      className="form-block"
      onSubmit={(event) => {
        event.preventDefault()
        void onSubmit({ id: initial.id, sundayDate, classId, teacherIds, status, subName, subPhone })
      }}
    >
      <Field id={`date-${initial.id ?? 'new'}`} label="Date" hint={hint.text} bad={hint.bad}>
        <input
          id={`date-${initial.id ?? 'new'}`}
          type="date"
          value={sundayDate}
          onChange={(event) => setSundayDate(event.target.value)}
        />
      </Field>
      <Field id={`class-${initial.id ?? 'new'}`} label="Class">
        <select
          id={`class-${initial.id ?? 'new'}`}
          value={classId}
          onChange={(event) => {
            const next = event.target.value
            setClassId(next)
            if (!initial.id && !teachersTouched) setTeacherIds(usualTeacherIds(data, next))
          }}
        >
          {classes.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name} — {styleLabel(row.teaching_style)}
            </option>
          ))}
        </select>
      </Field>
      <TeacherChecks
        teachers={teachers}
        selected={teacherIds}
        onToggle={(id) => {
          setTeachersTouched(true)
          setTeacherIds((current) => toggle(current, id))
        }}
      />
      <Field id={`status-${initial.id ?? 'new'}`} label="What’s happening">
        <select id={`status-${initial.id ?? 'new'}`} value={status} onChange={(event) => setStatus(event.target.value as AssignmentStatus)}>
          <option value="scheduled">On the schedule</option>
          <option value="absent">Needs a sub</option>
          <option value="covered">Sub found</option>
        </select>
      </Field>
      {status === 'covered' ? (
        <>
          <Field id={`sub-name-${initial.id ?? 'new'}`} label="Sub’s name">
            <input id={`sub-name-${initial.id ?? 'new'}`} value={subName} onChange={(event) => setSubName(event.target.value)} />
          </Field>
          <Field id={`sub-phone-${initial.id ?? 'new'}`} label="Sub’s phone, if you have it">
            <input
              id={`sub-phone-${initial.id ?? 'new'}`}
              type="tel"
              value={subPhone}
              onChange={(event) => setSubPhone(event.target.value)}
            />
          </Field>
        </>
      ) : null}
      {status === 'absent' ? <p className="hint">Teachers will see that this class needs a sub.</p> : null}
      <div className="stack">
        <button type="submit" className="button" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className="button secondary" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  )
}

function GenerateForm({
  data,
  classes,
  teachers,
  today,
  busy,
  run,
  actions,
}: {
  data: ScheduleData
  classes: ClassRow[]
  teachers: Teacher[]
  today: string
  busy: boolean
  run: Run
  actions: Actions
}) {
  const first = classes[0]
  const [classId, setClassId] = useState(first.id)
  const [startDate, setStartDate] = useState(() => nextSundayOnOrAfter(today))
  const [endDate, setEndDate] = useState(() => addDays(nextSundayOnOrAfter(today), 7 * 11))
  const [teacherIds, setTeacherIds] = useState(usualTeacherIds(data, first.id))
  const [teachersTouched, setTeachersTouched] = useState(false)
  const [modeTouched, setModeTouched] = useState(false)
  const initialMode: TeachMode = first.teaching_style === 'alternate' ? 'turns' : 'together'
  const [mode, setMode] = useState<TeachMode>(initialMode)

  const existing = data.assignments.filter((row) => row.class_id === classId).map((row) => row.sunday_date)
  const plan = planGenerate({ classId, startDate, endDate, teacherIds, mode }, existing)

  return (
    <form
      className="form-block"
      onSubmit={(event) => {
        event.preventDefault()
        void run(() => actions.generate({ classId, startDate, endDate, teacherIds, mode }))
      }}
    >
      <p className="hint">We add each Sunday from the first date through the last date.</p>
      <Field id="stretch-class" label="Class">
        <select
          id="stretch-class"
          value={classId}
          onChange={(event) => {
            const next = event.target.value
            setClassId(next)
            const row = classes.find((item) => item.id === next)
            if (!teachersTouched) setTeacherIds(usualTeacherIds(data, next))
            if (!modeTouched && row) setMode(row.teaching_style === 'alternate' ? 'turns' : 'together')
          }}
        >
          {classes.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name} — {styleLabel(row.teaching_style)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="stretch-start" label="First date">
        <input id="stretch-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
      </Field>
      <Field id="stretch-end" label="Last date">
        <input id="stretch-end" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
      </Field>
      <TeacherChecks
        teachers={teachers}
        selected={teacherIds}
        onToggle={(id) => {
          setTeachersTouched(true)
          setTeacherIds((current) => toggle(current, id))
        }}
      />
      <fieldset className="checks">
        <legend>How they teach</legend>
        <label className="check">
          <input
            type="radio"
            name="mode"
            checked={mode === 'turns'}
            onChange={() => {
              setModeTouched(true)
              setMode('turns')
            }}
          />
          <span>Take turns, one teacher each Sunday</span>
        </label>
        <label className="check">
          <input
            type="radio"
            name="mode"
            checked={mode === 'together'}
            onChange={() => {
              setModeTouched(true)
              setMode('together')
            }}
          />
          <span>All of these teachers each Sunday</span>
        </label>
        <p className="hint">
          {mode === 'turns' ? 'They go in the order shown, top to bottom, and keep that turn even if a Sunday is already filled.' : 'Everyone checked above is on every Sunday.'}
        </p>
      </fieldset>
      <p className={plan.problem ? 'hint bad' : 'hint'}>{plan.problem ?? plan.summary}</p>
      <button type="submit" className="button" disabled={busy || plan.rows.length === 0}>
        {busy ? 'Saving…' : 'Add these Sundays'}
      </button>
    </form>
  )
}

function TeacherChecks({
  teachers,
  selected,
  onToggle,
}: {
  teachers: Teacher[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  return (
    <fieldset className="checks">
      <legend>Teachers</legend>
      {teachers.map((teacher) => (
        <label key={teacher.id} className="check">
          <input type="checkbox" checked={selected.includes(teacher.id)} onChange={() => onToggle(teacher.id)} />
          <span>{teacher.full_name}</span>
        </label>
      ))}
    </fieldset>
  )
}

function Subs({ data, busy, run, actions }: { data: ScheduleData; busy: boolean; run: Run; actions: Actions }) {
  const blank: SubInput = { name: '', phone: '', email: '', notes: '', active: true }
  const [draft, setDraft] = useState<SubInput>(blank)
  const subs = [...data.subs].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))

  return (
    <>
      <form
        className="card"
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => {
            await actions.saveSub(draft)
            setDraft(blank)
            return `Saved ${draft.name.trim()}.`
          })
        }}
      >
        <h2>{draft.id ? 'Edit sub' : 'Add a sub'}</h2>
        <Field id="sub-edit-name" label="Name">
          <input id="sub-edit-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        </Field>
        <Field id="sub-edit-phone" label="Phone">
          <input
            id="sub-edit-phone"
            type="tel"
            value={draft.phone}
            onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
          />
        </Field>
        <Field id="sub-edit-email" label="Email, if you have it">
          <input
            id="sub-edit-email"
            type="email"
            value={draft.email}
            onChange={(event) => setDraft({ ...draft, email: event.target.value })}
          />
        </Field>
        <Field id="sub-edit-notes" label="Note">
          <textarea
            id="sub-edit-notes"
            rows={3}
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
          />
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
          />
          <span>Show in the sub finder</span>
        </label>
        <div className="stack">
          <button type="submit" className="button" disabled={busy}>
            {busy ? 'Saving…' : draft.id ? 'Save changes' : 'Add sub'}
          </button>
          {draft.id ? (
            <button type="button" className="button secondary" onClick={() => setDraft(blank)}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>
      {subs.length === 0 ? (
        <div className="empty">
          <p>No subs yet. Add people who are willing to teach.</p>
        </div>
      ) : (
        subs.map((sub) => (
          <article key={sub.id} className="card">
            <h2>{sub.name}</h2>
            {!sub.active ? <p className="pill covered">Hidden</p> : null}
            {sub.phone ? <p>{sub.phone}</p> : <p className="muted">No phone</p>}
            {sub.email ? <p className="muted">{sub.email}</p> : null}
            {sub.notes ? <p className="muted">{sub.notes}</p> : null}
            <div className="row-2">
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setDraft({
                    id: sub.id,
                    name: sub.name,
                    phone: sub.phone ?? '',
                    email: sub.email ?? '',
                    notes: sub.notes ?? '',
                    active: sub.active,
                  })
                  window.scrollTo({ top: 0 })
                }}
              >
                Edit
              </button>
              <ConfirmRemove
                label="Remove"
                question={`Remove ${sub.name} from the sub list? Sundays they already cover will keep the saved name.`}
                busy={busy}
                onConfirm={() =>
                  void run(async () => {
                    await actions.removeSub(sub.id)
                    return `Removed ${sub.name} from the sub list.`
                  })
                }
              />
            </div>
          </article>
        ))
      )}
    </>
  )
}

function Teachers({
  data,
  classes,
  teachers,
  me,
  busy,
  run,
  actions,
}: {
  data: ScheduleData
  classes: ClassRow[]
  teachers: Teacher[]
  me: Teacher
  busy: boolean
  run: Run
  actions: Actions
}) {
  const blank: TeacherInput = { fullName: '', email: '', phone: '', isAdmin: false, classIds: [] }
  const [draft, setDraft] = useState<TeacherInput>(blank)

  return (
    <>
      <form
        className="card"
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => {
            await actions.saveTeacher(draft)
            setDraft(blank)
            return `Saved ${draft.fullName.trim()}.`
          })
        }}
      >
        <h2>{draft.id ? 'Edit teacher' : 'Add a teacher'}</h2>
        <p className="hint">The email has to match the address they’ll use to sign in. Invite that same email in Supabase before the link will work.</p>
        <Field id="teacher-name" label="Name">
          <input id="teacher-name" value={draft.fullName} onChange={(event) => setDraft({ ...draft, fullName: event.target.value })} />
        </Field>
        <Field id="teacher-email" label="Email">
          <input
            id="teacher-email"
            type="email"
            autoCapitalize="none"
            value={draft.email}
            onChange={(event) => setDraft({ ...draft, email: event.target.value })}
          />
        </Field>
        <Field id="teacher-phone" label="Phone, if you have it">
          <input id="teacher-phone" type="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.isAdmin}
            onChange={(event) => setDraft({ ...draft, isAdmin: event.target.checked })}
          />
          <span>Can manage the schedule</span>
        </label>
        <fieldset className="checks">
          <legend>Usual classes</legend>
          {classes.map((row) => (
            <label key={row.id} className="check">
              <input
                type="checkbox"
                checked={draft.classIds.includes(row.id)}
                onChange={() => setDraft({ ...draft, classIds: toggle(draft.classIds, row.id) })}
              />
              <span>
                {row.name} — {styleLabel(row.teaching_style)}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="stack">
          <button type="submit" className="button" disabled={busy}>
            {busy ? 'Saving…' : draft.id ? 'Save changes' : 'Add teacher'}
          </button>
          {draft.id ? (
            <button type="button" className="button secondary" onClick={() => setDraft(blank)}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>
      {teachers.map((teacher) => (
        <article key={teacher.id} className="card">
          <h2>{teacher.full_name}</h2>
          {teacher.is_admin ? <p className="pill scheduled">Admin</p> : null}
          <p className="muted">{teacher.email}</p>
          {teacher.phone ? <p>{teacher.phone}</p> : null}
          <p>{classNamesForTeacher(data, teacher.id)}</p>
          <div className={teacher.id === me.id ? 'stack' : 'row-2'}>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setDraft({
                  id: teacher.id,
                  fullName: teacher.full_name,
                  email: teacher.email,
                  phone: teacher.phone ?? '',
                  isAdmin: teacher.is_admin,
                  classIds: data.classTeachers.filter((link) => link.teacher_id === teacher.id).map((link) => link.class_id),
                })
                window.scrollTo({ top: 0 })
              }}
            >
              Edit
            </button>
            {teacher.id === me.id ? (
              <p className="hint">This is you, so you can’t remove yourself.</p>
            ) : (
              <ConfirmRemove
                label="Remove"
                question={`Remove ${teacher.full_name}? Their name will come off the Sundays they were teaching.`}
                busy={busy}
                onConfirm={() =>
                  void run(async () => {
                    await actions.removeTeacher(teacher.id)
                    return `Removed ${teacher.full_name}.`
                  })
                }
              />
            )}
          </div>
        </article>
      ))}
    </>
  )
}

function Gaps({ gaps, today, onEdit }: { gaps: SundayCard[]; today: string; onEdit: (id: string) => void }) {
  if (gaps.length === 0) {
    return (
      <div className="empty">
        <p>No gaps. Every upcoming Sunday has a teacher or a sub.</p>
      </div>
    )
  }
  return (
    <>
      <p className="lede">These Sundays are marked away, and nobody is covering yet.</p>
      {gaps.map((card) => (
        <article key={card.id} className="card gap">
          <DateHeading date={card.date} today={today} as="h3" />
          <p className="class-name">{card.className}</p>
          <p>{nameList(card.teachers.map((teacher) => teacher.name))}</p>
          <StatusPill status="absent" label="Needs a sub" />
          <button type="button" className="button secondary" onClick={() => onEdit(card.id)}>
            Edit this Sunday
          </button>
        </article>
      ))}
    </>
  )
}
