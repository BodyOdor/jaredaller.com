export type TeachingStyle = 'alternate' | 'team'
export type AssignmentStatus = 'scheduled' | 'absent' | 'covered'
export type TeachMode = 'turns' | 'together'

export type Teacher = {
  id: string
  auth_user_id: string | null
  full_name: string
  email: string
  phone: string | null
  is_admin: boolean
  created_at: string
}

export type ClassRow = {
  id: string
  name: string
  teaching_style: TeachingStyle
  sort_order: number
}

export type ClassTeacher = {
  class_id: string
  teacher_id: string
}

export type Sub = {
  id: string
  name: string
  phone: string | null
  email: string | null
  notes: string | null
  active: boolean
}

export type Assignment = {
  id: string
  sunday_date: string
  class_id: string
  status: AssignmentStatus
  sub_name: string | null
  sub_phone: string | null
  updated_by: string | null
  updated_at: string
}

export type AssignmentTeacher = {
  assignment_id: string
  teacher_id: string
}

export type ScheduleData = {
  teachers: Teacher[]
  classes: ClassRow[]
  classTeachers: ClassTeacher[]
  subs: Sub[]
  assignments: Assignment[]
  assignmentTeachers: AssignmentTeacher[]
}

export type SundayCard = {
  id: string
  date: string
  classId: string
  className: string
  teachingStyle: TeachingStyle
  sortOrder: number
  status: AssignmentStatus
  subName: string | null
  subPhone: string | null
  teachers: { id: string; name: string; phone: string | null }[]
}

export type AssignmentInput = {
  id?: string
  sundayDate: string
  classId: string
  teacherIds: string[]
  status: AssignmentStatus
  subName: string
  subPhone: string
}

export type GenerateInput = {
  classId: string
  startDate: string
  endDate: string
  teacherIds: string[]
  mode: TeachMode
}

export type SubInput = {
  id?: string
  name: string
  phone: string
  email: string
  notes: string
  active: boolean
}

export type TeacherInput = {
  id?: string
  fullName: string
  email: string
  phone: string
  isAdmin: boolean
  classIds: string[]
}

export type CleanAssignment = {
  id?: string
  sundayDate: string
  classId: string
  teacherIds: string[]
  status: AssignmentStatus
  subName: string | null
  subPhone: string | null
}

export type Actions = {
  markAway(id: string): Promise<void>
  markCovered(id: string, name: string, phone: string): Promise<void>
  markScheduled(id: string): Promise<void>
  saveAssignment(input: AssignmentInput): Promise<void>
  removeAssignment(id: string): Promise<void>
  generate(input: GenerateInput): Promise<string>
  saveSub(input: SubInput): Promise<void>
  removeSub(id: string): Promise<void>
  saveTeacher(input: TeacherInput): Promise<void>
  removeTeacher(id: string): Promise<void>
}
