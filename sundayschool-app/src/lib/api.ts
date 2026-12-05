import { friendlyDbError, friendlyLoadError } from './errors'
import {
  applyGenerate,
  applyMarkAway,
  applyMarkCovered,
  applyMarkScheduled,
  applyRemoveAssignment,
  applyRemoveSub,
  applyRemoveTeacher,
  applySaveAssignment,
  applySaveSub,
  applySaveTeacher,
} from './mutate'
import { planGenerate, savedGenerateMessage } from './plan'
import { getSupabase } from './supabase'
import type {
  Actions,
  Assignment,
  AssignmentInput,
  AssignmentTeacher,
  ClassRow,
  ClassTeacher,
  GenerateInput,
  ScheduleData,
  Sub,
  SubInput,
  Teacher,
  TeacherInput,
} from './types'
import { assertCanRemoveTeacher, cleanAssignment, cleanCover, cleanSub, cleanTeacher } from './validate'
import { todayInNewYork } from './dates'

type DbError = { message?: string; code?: string }

async function expectRows<T>(
  result: { data: T[] | null; error: DbError | null },
  emptyMessage: string,
): Promise<T[]> {
  if (result.error) throw new Error(friendlyDbError(result.error))
  if (!result.data || result.data.length === 0) throw new Error(emptyMessage)
  return result.data
}

async function expectOk(result: { error: DbError | null }): Promise<void> {
  if (result.error) throw new Error(friendlyDbError(result.error))
}

export async function loadSchedule(): Promise<ScheduleData> {
  const today = todayInNewYork()
  try {
    const [teachers, classes, classTeachers, subs, assignments] = await Promise.all([
      getSupabase().from('teachers').select('*').order('full_name'),
      getSupabase().from('classes').select('*').order('sort_order'),
      getSupabase().from('class_teachers').select('*'),
      getSupabase().from('subs').select('*').order('name'),
      getSupabase().from('assignments').select('*').gte('sunday_date', today).order('sunday_date'),
    ])
    for (const result of [teachers, classes, classTeachers, subs, assignments]) {
      if (result.error) throw result.error
    }
    const assignmentRows = (assignments.data ?? []) as Assignment[]
    let assignmentTeachers: AssignmentTeacher[] = []
    if (assignmentRows.length > 0) {
      const links = await getSupabase()
        .from('assignment_teachers')
        .select('*')
        .in(
          'assignment_id',
          assignmentRows.map((row) => row.id),
        )
      if (links.error) throw links.error
      assignmentTeachers = (links.data ?? []) as AssignmentTeacher[]
    }
    return {
      teachers: (teachers.data ?? []) as Teacher[],
      classes: (classes.data ?? []) as ClassRow[],
      classTeachers: (classTeachers.data ?? []) as ClassTeacher[],
      subs: (subs.data ?? []) as Sub[],
      assignments: assignmentRows,
      assignmentTeachers,
    }
  } catch (error) {
    const known = error as DbError
    if (known && (known.message || known.code)) throw new Error(friendlyLoadError(known))
    throw new Error("We couldn't load the schedule. Please try again.")
  }
}

async function syncAssignmentTeachers(assignmentId: string, nextIds: string[], currentIds: string[]): Promise<void> {
  const next = [...new Set(nextIds)]
  const toRemove = currentIds.filter((id) => !next.includes(id))
  const toAdd = next.filter((id) => !currentIds.includes(id))
  if (toRemove.length > 0) {
    await expectOk(
      await getSupabase().from('assignment_teachers').delete().eq('assignment_id', assignmentId).in('teacher_id', toRemove),
    )
  }
  if (toAdd.length > 0) {
    await expectOk(
      await getSupabase().from('assignment_teachers').insert(
        toAdd.map((teacherId) => ({ assignment_id: assignmentId, teacher_id: teacherId })),
      ),
    )
  }
}

async function syncClassTeachers(teacherId: string, nextIds: string[], currentIds: string[]): Promise<void> {
  const next = [...new Set(nextIds)]
  const toRemove = currentIds.filter((id) => !next.includes(id))
  const toAdd = next.filter((id) => !currentIds.includes(id))
  if (toRemove.length > 0) {
    await expectOk(await getSupabase().from('class_teachers').delete().eq('teacher_id', teacherId).in('class_id', toRemove))
  }
  if (toAdd.length > 0) {
    await expectOk(
      await getSupabase().from('class_teachers').insert(toAdd.map((classId) => ({ class_id: classId, teacher_id: teacherId }))),
    )
  }
}

const NOT_SAVED = "That didn't save. You can only change Sundays you're teaching."

export function createLiveActions(getData: () => ScheduleData, reload: () => Promise<void>): Actions {
  return {
    async markAway(id) {
      const cover = { status: 'absent' as const, sub_name: null, sub_phone: null }
      await expectRows(await getSupabase().from('assignments').update(cover).eq('id', id).select('id'), NOT_SAVED)
      await reload()
    },
    async markCovered(id, name, phone) {
      const cleaned = cleanCover(name, phone)
      await expectRows(
        await getSupabase()
          .from('assignments')
          .update({ status: 'covered', sub_name: cleaned.subName, sub_phone: cleaned.subPhone })
          .eq('id', id)
          .select('id'),
        NOT_SAVED,
      )
      await reload()
    },
    async markScheduled(id) {
      await expectRows(
        await getSupabase()
          .from('assignments')
          .update({ status: 'scheduled', sub_name: null, sub_phone: null })
          .eq('id', id)
          .select('id'),
        NOT_SAVED,
      )
      await reload()
    },
    async saveAssignment(input) {
      const data = getData()
      const cleaned = cleanAssignment(input, data)
      if (cleaned.id) {
        await expectRows(
          await getSupabase()
            .from('assignments')
            .update({
              sunday_date: cleaned.sundayDate,
              class_id: cleaned.classId,
              status: cleaned.status,
              sub_name: cleaned.subName,
              sub_phone: cleaned.subPhone,
            })
            .eq('id', cleaned.id)
            .select('id'),
          "That Sunday isn't on the schedule anymore.",
        )
        const current = data.assignmentTeachers.filter((link) => link.assignment_id === cleaned.id).map((link) => link.teacher_id)
        await syncAssignmentTeachers(cleaned.id, cleaned.teacherIds, current)
        await reload()
        return
      }

      const inserted = await getSupabase()
        .from('assignments')
        .insert({
          sunday_date: cleaned.sundayDate,
          class_id: cleaned.classId,
          status: cleaned.status,
          sub_name: cleaned.subName,
          sub_phone: cleaned.subPhone,
        })
        .select('id')
        .single()
      if (inserted.error || !inserted.data) {
        throw new Error(friendlyDbError(inserted.error ?? { message: 'insert failed' }))
      }
      const id = (inserted.data as { id: string }).id
      try {
        await syncAssignmentTeachers(id, cleaned.teacherIds, [])
      } catch (error) {
        await getSupabase().from('assignments').delete().eq('id', id)
        throw error
      }
      await reload()
    },
    async removeAssignment(id) {
      await expectRows(
        await getSupabase().from('assignments').delete().eq('id', id).select('id'),
        "That Sunday isn't on the schedule anymore.",
      )
      await reload()
    },
    async generate(input) {
      const data = getData()
      if (!data.classes.some((row) => row.id === input.classId)) throw new Error('Choose a class.')
      const existing = data.assignments.filter((row) => row.class_id === input.classId).map((row) => row.sunday_date)
      const plan = planGenerate(input, existing)
      if (plan.problem) throw new Error(plan.problem)
      let created = 0
      let failure: string | null = null
      for (const row of plan.rows) {
        try {
          const inserted = await getSupabase()
            .from('assignments')
            .insert({
              sunday_date: row.date,
              class_id: input.classId,
              status: 'scheduled',
              sub_name: null,
              sub_phone: null,
            })
            .select('id')
            .single()
          if (inserted.error || !inserted.data) {
            throw new Error(friendlyDbError(inserted.error ?? { message: 'insert failed' }))
          }
          const id = (inserted.data as { id: string }).id
          try {
            await syncAssignmentTeachers(id, row.teacherIds, [])
          } catch (error) {
            await getSupabase().from('assignments').delete().eq('id', id)
            throw error
          }
          created += 1
        } catch (error) {
          failure = error instanceof Error ? error.message : "That didn't save. Please try again."
          break
        }
      }
      await reload()
      if (failure) {
        if (created === 0) throw new Error(failure)
        const added = created === 1 ? 'Added 1 Sunday' : `Added ${created} Sundays`
        throw new Error(`${added}, then stopped. ${failure}`)
      }
      return savedGenerateMessage(created, plan.skipped)
    },
    async saveSub(input) {
      const cleaned = cleanSub(input)
      if (cleaned.id) {
        await expectRows(
          await getSupabase()
            .from('subs')
            .update({
              name: cleaned.name,
              phone: cleaned.phone,
              email: cleaned.email,
              notes: cleaned.notes,
              active: cleaned.active,
            })
            .eq('id', cleaned.id)
            .select('id'),
          "That sub isn't on the list anymore.",
        )
      } else {
        await expectOk(
          await getSupabase().from('subs').insert({
            name: cleaned.name,
            phone: cleaned.phone,
            email: cleaned.email,
            notes: cleaned.notes,
            active: cleaned.active,
          }),
        )
      }
      await reload()
    },
    async removeSub(id) {
      await expectRows(await getSupabase().from('subs').delete().eq('id', id).select('id'), "That sub isn't on the list anymore.")
      await reload()
    },
    async saveTeacher(input) {
      const data = getData()
      const cleaned = cleanTeacher(input, data)
      if (cleaned.id) {
        await expectRows(
          await getSupabase()
            .from('teachers')
            .update({
              full_name: cleaned.fullName,
              email: cleaned.email,
              phone: cleaned.phone,
              is_admin: cleaned.isAdmin,
            })
            .eq('id', cleaned.id)
            .select('id'),
          "That teacher isn't on the list anymore.",
        )
        const current = data.classTeachers.filter((link) => link.teacher_id === cleaned.id).map((link) => link.class_id)
        await syncClassTeachers(cleaned.id, cleaned.classIds, current)
      } else {
        const inserted = await getSupabase()
          .from('teachers')
          .insert({
            full_name: cleaned.fullName,
            email: cleaned.email,
            phone: cleaned.phone,
            is_admin: cleaned.isAdmin,
          })
          .select('id')
          .single()
        if (inserted.error || !inserted.data) {
          throw new Error(friendlyDbError(inserted.error ?? { message: 'insert failed' }))
        }
        const id = (inserted.data as { id: string }).id
        try {
          await syncClassTeachers(id, cleaned.classIds, [])
        } catch (error) {
          await getSupabase().from('teachers').delete().eq('id', id)
          throw error
        }
      }
      await reload()
    },
    async removeTeacher(id) {
      assertCanRemoveTeacher(getData(), id)
      await expectRows(
        await getSupabase().from('teachers').delete().eq('id', id).select('id'),
        "That teacher isn't on the list anymore.",
      )
      await reload()
    },
  }
}

export function createPreviewActions(
  getData: () => ScheduleData,
  setData: (data: ScheduleData) => void,
): Actions {
  return {
    async markAway(id) {
      setData(applyMarkAway(getData(), id))
    },
    async markCovered(id, name, phone) {
      setData(applyMarkCovered(getData(), id, name, phone))
    },
    async markScheduled(id) {
      setData(applyMarkScheduled(getData(), id))
    },
    async saveAssignment(input: AssignmentInput) {
      setData(applySaveAssignment(getData(), input))
    },
    async removeAssignment(id) {
      setData(applyRemoveAssignment(getData(), id))
    },
    async generate(input: GenerateInput) {
      const result = applyGenerate(getData(), input)
      setData(result.data)
      return result.message
    },
    async saveSub(input: SubInput) {
      setData(applySaveSub(getData(), input))
    },
    async removeSub(id) {
      setData(applyRemoveSub(getData(), id))
    },
    async saveTeacher(input: TeacherInput) {
      setData(applySaveTeacher(getData(), input))
    },
    async removeTeacher(id) {
      setData(applyRemoveTeacher(getData(), id))
    },
  }
}
