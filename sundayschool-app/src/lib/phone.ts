export function dialNumber(phone: string): string | null {
  const trimmed = phone.trim()
  if (!trimmed) return null
  const plus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7) return null
  return plus ? `+${digits}` : digits
}

export function telHref(phone: string): string | null {
  const number = dialNumber(phone)
  return number ? `tel:${number}` : null
}

/** `?&body=` works for both iPhone and Android text apps. */
export function smsHref(phone: string, body: string): string | null {
  const number = dialNumber(phone)
  if (!number) return null
  return `sms:${number}?&body=${encodeURIComponent(body)}`
}

export function subMessage(input: {
  subName: string
  className: string
  dateLabel: string
  teacherName: string
}): string {
  return `Hi ${input.subName}, could you sub for my ${input.className} class on Sunday, ${input.dateLabel}? Thanks! - ${input.teacherName}`
}
