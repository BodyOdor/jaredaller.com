import { useState, type ReactNode } from 'react'
import { formatLong, monthDay, relativeKind } from '../lib/dates'
import type { AssignmentStatus } from '../lib/types'

export function BookMark() {
  return (
    <svg className="mark" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#1b5c3a" />
      <path d="M12 16c3.4-1.8 6.6-1.8 10 .2V34c-3.4-2-6.6-2-10 .2V16z" fill="#f6f1e7" />
      <path d="M36 16c-3.4-1.8-6.6-1.8-10 .2V34c3.4-2 6.6-2 10 .2V16z" fill="#fffdf9" />
    </svg>
  )
}

export function DateHeading({ date, today, as = 'h2' }: { date: string; today: string; as?: 'h2' | 'h3' }) {
  const kind = relativeKind(date, today)
  const Tag = as
  if (kind === 'today') {
    return (
      <div className="date-heading">
        <p className="kicker">Today</p>
        <Tag>{formatLong(date, today)}</Tag>
      </div>
    )
  }
  if (kind === 'this') {
    return (
      <div className="date-heading">
        <p className="kicker">This Sunday</p>
        <Tag>{monthDay(date, today)}</Tag>
      </div>
    )
  }
  if (kind === 'next') {
    return (
      <div className="date-heading">
        <p className="kicker">Next Sunday</p>
        <Tag>{monthDay(date, today)}</Tag>
      </div>
    )
  }
  return (
    <div className="date-heading">
      <Tag>{formatLong(date, today)}</Tag>
    </div>
  )
}

const PILL: Record<AssignmentStatus, string> = {
  scheduled: 'scheduled',
  absent: 'absent',
  covered: 'covered',
}

export function StatusPill({ status, label }: { status: AssignmentStatus; label: string }) {
  return <p className={`pill ${PILL[status]}`}>{label}</p>
}

export function Notice({ kind, text }: { kind: 'ok' | 'error'; text: string }) {
  return (
    <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {text}
    </div>
  )
}

export function Field({
  id,
  label,
  hint,
  bad,
  children,
}: {
  id: string
  label: string
  hint?: string
  bad?: boolean
  children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <p className={bad ? 'hint bad' : 'hint'}>{hint}</p> : null}
    </div>
  )
}

export function ConfirmRemove({
  label,
  question,
  busy,
  onConfirm,
}: {
  label: string
  question: string
  busy: boolean
  onConfirm: () => void
}) {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button type="button" className="button secondary" onClick={() => setOpen(true)}>
        {label}
      </button>
    )
  }
  return (
    <div className="confirm">
      <p>{question}</p>
      <div className="row-2">
        <button type="button" className="button danger" disabled={busy} onClick={onConfirm}>
          Remove
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  )
}
