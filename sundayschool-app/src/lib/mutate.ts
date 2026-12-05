import { planGenerate, savedGenerateMessage } from './plan'
import { assertCanRemoveTeacher, cleanAssignment, cleanCover, cleanSub, cleanTeacher } from './validate'
import type { AssignmentInput, GenerateInput, ScheduleData, SubInput, TeacherInput } from './types'

function now(): string {
  return new Date().toISOString()
}

function requireAssignment(data: ScheduleData, id: string): void {
  if (!data.assignments.some((assignment) => assignment.id === id)) {
    throw new Error("That Sunday isn't on the schedule anymore.")
  }
}

export function applyMarkAway(data: ScheduleData, id: string): ScheduleData {
  requireAssignment(data, id)
  return {
    ...data,
    assignments: data.assignments.map((assignment) =>
      assignment.id === id
        ? { ...assignment, status: 'absent', sub_name: null, sub_phone: null, updated_at: now() }
        : assignment,
    ),
  }
}

export function applyMarkScheduled(data: ScheduleData, id: string): ScheduleData {
  requireAssignment(data, id)
  return {
    ...data,
    assignments: data.assignments.map((assignment) =>
      assignment.id === id
        ? { ...assignment, status: 'scheduled', sub_name: null, sub_phone: null, updated_at: now() }
        : assignment,
    ),
  }
}

export function applyMarkCovered(data: ScheduleData, id: string, name: string, phone: string): ScheduleData {
  requireAssignment(data, id)
  const cover = cleanCover(name, phone)
  return {
    ...data,
    assignments: data.assignments.map((assignment) =>
      assignment.id === id
        ? { ...assignment, status: 'covered', sub_name: cover.subName, sub_phone: cover.subPhone, updated_at: now() }
        : assignment,
    ),
  }
}

export function applySaveAssignment(data: ScheduleData, input: AssignmentInput): ScheduleData {
  const cleaned = cleanAssignment(input, data)
  const timestamp = now()
  if (cleaned.id) {
    requireAssignment(data, cleaned.id)
    return {
      ...data,
      assignments: data.assignments.map((assignment) =>
        assignment.id === cleaned.id
          ? {
              ...assignment,
              sunday_date: cleaned.sundayDate,
              class_id: cleaned.classId,
              status: cleaned.status,
              sub_name: cleaned.subName,
              sub_phone: cleaned.subPhone,
              updated_at: timestamp,
            }
          : assignment,
      ),
      assignmentTeachers: [
        ...data.assignmentTeachers.filter((link) => link.assignment_id !== cleaned.id),
        ...cleaned.teacherIds.map((teacherId) => ({ assignment_id: cleaned.id as string, teacher_id: teacherId })),
      ],
    }
  }

  const id = crypto.randomUUID()
  return {
    ...data,
    assignments: [
      ...data.assignments,
      {
        id,
        sunday_date: cleaned.sundayDate,
        class_id: cleaned.classId,
        status: cleaned.status,
        sub_name: cleaned.subName,
        sub_phone: cleaned.subPhone,
        updated_by: null,
        updated_at: timestamp,
      },
    ],
    assignmentTeachers: [
      ...data.assignmentTeachers,
      ...cleaned.teacherIds.map((teacherId) => ({ assignment_id: id, teacher_id: teacherId })),
    ],
  }
}

export function applyRemoveAssignment(data: ScheduleData, id: string): ScheduleData {
  requireAssignment(data, id)
  return {
    ...data,
    assignments: data.assignments.filter((assignment) => assignment.id !== id),
    assignmentTeachers: data.assignmentTeachers.filter((link) => link.assignment_id !== id),
  }
}

export function applyGenerate(data: ScheduleData, input: GenerateInput): { data: ScheduleData; message: string } {
  const existing = data.assignments.filter((assignment) => assignment.class_id === input.classId).map((assignment) => assignment.sunday_date)
  const plan = planGenerate(input, existing)
  if (plan.problem) throw new Error(plan.problem)
  if (!data.classes.some((row) => row.id === input.classId)) throw new Error('Choose a class.')
  let next = data
  for (const row of plan.rows) {
    next = applySaveAssignment(next, {
      sundayDate: row.date,
      classId: input.classId,
      teacherIds: row.teacherIds,
      status: 'scheduled',
      subName: '',
      subPhone: '',
    })
  }
  return { data: next, message: savedGenerateMessage(plan.rows.length, plan.skipped) }
}

export function applySaveSub(data: ScheduleData, input: SubInput): ScheduleData {
  const cleaned = cleanSub(input)
  if (cleaned.id) {
    if (!data.subs.some((sub) => sub.id === cleaned.id)) throw new Error("That sub isn't on the list anymore.")
    return {
      ...data,
      subs: data.subs.map((sub) =>
        sub.id === cleaned.id
          ? { ...sub, name: cleaned.name, phone: cleaned.phone, email: cleaned.email, notes: cleaned.notes, active: cleaned.active }
          : sub,
      ),
    }
  }
  return {
    ...data,
    subs: [
      ...data.subs,
      {
        id: crypto.randomUUID(),
        name: cleaned.name,
        phone: cleaned.phone,
        email: cleaned.email,
        notes: cleaned.notes,
        active: cleaned.active,
      },
    ],
  }
}

export function applyRemoveSub(data: ScheduleData, id: string): ScheduleData {
  if (!data.subs.some((sub) => sub.id === id)) throw new Error("That sub isn't on the list anymore.")
  return { ...data, subs: data.subs.filter((sub) => sub.id !== id) }
}

export function applySaveTeacher(data: ScheduleData, input: TeacherInput): ScheduleData {
  const cleaned = cleanTeacher(input, data)
  const timestamp = now()
  if (cleaned.id) {
    const id = cleaned.id
    return {
      ...data,
      teachers: data.teachers.map((teacher) =>
        teacher.id === id
          ? {
              ...teacher,
              full_name: cleaned.fullName,
              email: cleaned.email,
              phone: cleaned.phone,
              is_admin: cleaned.isAdmin,
            }
          : teacher,
      ),
      classTeachers: [
        ...data.classTeachers.filter((link) => link.teacher_id !== id),
        ...cleaned.classIds.map((classId) => ({ class_id: classId, teacher_id: id })),
      ],
    }
  }
  const id = crypto.randomUUID()
  return {
    ...data,
    teachers: [
      ...data.teachers,
      {
        id,
        auth_user_id: null,
        full_name: cleaned.fullName,
        email: cleaned.email,
        phone: cleaned.phone,
        is_admin: cleaned.isAdmin,
        created_at: timestamp,
      },
    ],
    classTeachers: [
      ...data.classTeachers,
      ...cleaned.classIds.map((classId) => ({ class_id: classId, teacher_id: id })),
    ],
  }
}

export function applyRemoveTeacher(data: ScheduleData, teacherId: string): ScheduleData {
  assertCanRemoveTeacher(data, teacherId)
  return {
    ...data,
    teachers: data.teachers.filter((teacher) => teacher.id !== teacherId),
    classTeachers: data.classTeachers.filter((link) => link.teacher_id !== teacherId),
    assignmentTeachers: data.assignmentTeachers.filter((link) => link.teacher_id !== teacherId),
  }
}
