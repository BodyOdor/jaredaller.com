import type { ClassRow, ScheduleData, SundayCard, Teacher, TeachingStyle } from './types'

export function firstName(fullName: string): string {
  const [first] = fullName.trim().split(/\s+/)
  return first || fullName
}

export function nameList(names: string[]): string {
  if (names.length === 0) return 'No teacher assigned'
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
}

export function companyLine(teachers: { id: string; name: string }[], meId: string): string | null {
  const others = teachers.filter((teacher) => teacher.id !== meId).map((teacher) => teacher.name)
  if (others.length === 0) return null
  return `With ${nameList(others)}`
}

export function styleLabel(style: TeachingStyle): string {
  return style === 'alternate' ? 'take turns' : 'teach together'
}

export function sortedClasses(classes: ClassRow[]): ClassRow[] {
  return [...classes].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
}

export function sortedTeachers(teachers: Teacher[]): Teacher[] {
  return [...teachers].sort((a, b) => a.full_name.localeCompare(b.full_name, undefined, { sensitivity: 'base' }))
}

export function usualTeacherIds(data: ScheduleData, classId: string): string[] {
  const ids = new Set(data.classTeachers.filter((link) => link.class_id === classId).map((link) => link.teacher_id))
  return sortedTeachers(data.teachers)
    .map((teacher) => teacher.id)
    .filter((id) => ids.has(id))
}

export function buildCards(data: ScheduleData, today: string): SundayCard[] {
  const classes = new Map(data.classes.map((row) => [row.id, row]))
  const teachers = new Map(data.teachers.map((row) => [row.id, row]))
  const cards: SundayCard[] = []

  for (const assignment of data.assignments) {
    if (assignment.sunday_date < today) continue
    const classRow = classes.get(assignment.class_id)
    if (!classRow) continue
    const people = data.assignmentTeachers
      .filter((link) => link.assignment_id === assignment.id)
      .map((link) => teachers.get(link.teacher_id))
      .filter((teacher): teacher is Teacher => Boolean(teacher))
      .sort((a, b) => a.full_name.localeCompare(b.full_name, undefined, { sensitivity: 'base' }))
      .map((teacher) => ({ id: teacher.id, name: teacher.full_name, phone: teacher.phone }))

    cards.push({
      id: assignment.id,
      date: assignment.sunday_date,
      classId: classRow.id,
      className: classRow.name,
      teachingStyle: classRow.teaching_style,
      sortOrder: classRow.sort_order,
      status: assignment.status,
      subName: assignment.sub_name,
      subPhone: assignment.sub_phone,
      teachers: people,
    })
  }

  cards.sort((a, b) => a.date.localeCompare(b.date) || a.sortOrder - b.sortOrder || a.className.localeCompare(b.className))
  return cards
}

export function myCards(cards: SundayCard[], teacherId: string): SundayCard[] {
  return cards.filter((card) => card.teachers.some((teacher) => teacher.id === teacherId))
}

export function gapCards(cards: SundayCard[]): SundayCard[] {
  return cards.filter((card) => card.status === 'absent')
}

export function groupByDate(cards: SundayCard[]): { date: string; cards: SundayCard[] }[] {
  const groups: { date: string; cards: SundayCard[] }[] = []
  for (const card of cards) {
    const last = groups[groups.length - 1]
    if (last && last.date === card.date) last.cards.push(card)
    else groups.push({ date: card.date, cards: [card] })
  }
  return groups
}

export function myStatusLabel(card: SundayCard): string {
  if (card.status === 'scheduled') return "You're teaching"
  if (card.status === 'absent') return 'You need a sub'
  return card.subName?.trim() ? `${card.subName.trim()} is covering` : 'A sub is covering'
}

export function rosterStatusLabel(card: SundayCard): string {
  if (card.status === 'scheduled') return 'Teaching'
  if (card.status === 'absent') return 'Needs a sub'
  return card.subName?.trim() ? `${card.subName.trim()} is subbing` : 'Sub found'
}

export function findMe(teachers: Teacher[], user: { id: string; email?: string | null }): Teacher | null {
  const byAuth = teachers.find((teacher) => teacher.auth_user_id === user.id)
  if (byAuth) return byAuth
  const email = user.email?.trim().toLowerCase()
  if (!email) return null
  return teachers.find((teacher) => teacher.email.toLowerCase() === email) ?? null
}

export function activeSubs(subs: ScheduleData['subs']): ScheduleData['subs'] {
  return subs
    .filter((sub) => sub.active)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
}

export function classNamesForTeacher(data: ScheduleData, teacherId: string): string {
  const names = sortedClasses(data.classes)
    .filter((row) => data.classTeachers.some((link) => link.class_id === row.id && link.teacher_id === teacherId))
    .map((row) => row.name)
  return names.length > 0 ? names.join(', ') : 'No class yet'
}
