import { formatLong, isSunday, parseISODate, weekdayName } from './dates'
import type { AssignmentInput, CleanAssignment, ScheduleData, SubInput, TeacherInput } from './types'

export function assertEmail(email: string): string {
  const clean = email.trim().toLowerCase()
  if (!clean) throw new Error('Enter the email address on the teacher list.')
  if (clean.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new Error("That email address doesn't look complete. Check it and try again.")
  }
  return clean
}

export function cleanCover(name: string, phone: string): { subName: string; subPhone: string | null } {
  const subName = name.trim()
  if (!subName) throw new Error('Enter the name of the person who is covering.')
  if (subName.length > 80) throw new Error('That name is too long.')
  const subPhone = phone.trim()
  if (subPhone.length > 40) throw new Error('That phone number is too long.')
  return { subName, subPhone: subPhone || null }
}

export function cleanAssignment(input: AssignmentInput, data: ScheduleData): CleanAssignment {
  const sundayDate = input.sundayDate.trim()
  if (!parseISODate(sundayDate)) throw new Error('Choose a date.')
  if (!isSunday(sundayDate)) throw new Error(`Choose a Sunday. ${weekdayName(sundayDate)} isn't a Sunday.`)

  const classRow = data.classes.find((row) => row.id === input.classId)
  if (!classRow) throw new Error('Choose a class.')

  const teacherIds = [...new Set(input.teacherIds)].filter((id) => data.teachers.some((teacher) => teacher.id === id))
  if (teacherIds.length === 0) throw new Error('Choose at least one teacher.')

  const clash = data.assignments.find(
    (assignment) =>
      assignment.sunday_date === sundayDate && assignment.class_id === input.classId && assignment.id !== input.id,
  )
  if (clash) {
    throw new Error(`${classRow.name} already has ${formatLong(sundayDate)} on the schedule.`)
  }

  if (input.status !== 'scheduled' && input.status !== 'absent' && input.status !== 'covered') {
    throw new Error('Choose what is happening that Sunday.')
  }

  let subName: string | null = null
  let subPhone: string | null = null
  if (input.status === 'covered') {
    const cover = cleanCover(input.subName, input.subPhone)
    subName = cover.subName
    subPhone = cover.subPhone
  }

  return {
    id: input.id,
    sundayDate,
    classId: input.classId,
    teacherIds,
    status: input.status,
    subName,
    subPhone,
  }
}

export function cleanSub(input: SubInput): {
  id?: string
  name: string
  phone: string | null
  email: string | null
  notes: string | null
  active: boolean
} {
  const name = input.name.trim()
  if (!name) throw new Error('Enter the sub’s name.')
  if (name.length > 80) throw new Error('That name is too long.')
  const phone = input.phone.trim()
  if (phone.length > 40) throw new Error('That phone number is too long.')
  const email = input.email.trim().toLowerCase()
  if (email && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("That email address doesn't look complete.")
  }
  const notes = input.notes.trim()
  if (notes.length > 500) throw new Error('Keep the note shorter than a few sentences.')
  return {
    id: input.id,
    name,
    phone: phone || null,
    email: email || null,
    notes: notes || null,
    active: input.active,
  }
}

export function cleanTeacher(input: TeacherInput, data: ScheduleData): {
  id?: string
  fullName: string
  email: string
  phone: string | null
  isAdmin: boolean
  classIds: string[]
} {
  const fullName = input.fullName.trim()
  if (!fullName) throw new Error('Enter the teacher’s name.')
  if (fullName.length > 80) throw new Error('That name is too long.')
  const email = assertEmail(input.email)
  const clash = data.teachers.find((teacher) => teacher.email.toLowerCase() === email && teacher.id !== input.id)
  if (clash) throw new Error(`${clash.full_name} already uses that email.`)
  const phone = input.phone.trim()
  if (phone.length > 40) throw new Error('That phone number is too long.')
  const classIds = [...new Set(input.classIds)].filter((id) => data.classes.some((row) => row.id === id))
  const current = input.id ? data.teachers.find((teacher) => teacher.id === input.id) : undefined
  if (input.id && !current) throw new Error("That teacher isn't on the list anymore.")
  const adminCount = data.teachers.filter((teacher) => teacher.is_admin).length
  if (current?.is_admin && !input.isAdmin && adminCount <= 1) {
    throw new Error('Keep at least one admin. Make someone else an admin first.')
  }
  return { id: input.id, fullName, email, phone: phone || null, isAdmin: input.isAdmin, classIds }
}

export function assertCanRemoveTeacher(data: ScheduleData, teacherId: string): void {
  const teacher = data.teachers.find((row) => row.id === teacherId)
  if (!teacher) throw new Error("That teacher isn't on the list anymore.")
  const adminCount = data.teachers.filter((row) => row.is_admin).length
  if (teacher.is_admin && adminCount <= 1) {
    throw new Error('Keep at least one admin. Make someone else an admin first.')
  }
}
