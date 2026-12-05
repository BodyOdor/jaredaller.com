import { addDays, nextSundayOnOrAfter, todayInNewYork } from './dates'
import type { Assignment, ScheduleData, Teacher } from './types'

const ME = 't-jordan'

function teacher(
  id: string,
  fullName: string,
  isAdmin = false,
): Teacher {
  const email = `${fullName.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`
  return {
    id,
    auth_user_id: null,
    full_name: fullName,
    email,
    phone: null,
    is_admin: isAdmin,
    created_at: '2026-01-01T00:00:00Z',
  }
}

function assignment(
  id: string,
  date: string,
  classId: string,
  status: Assignment['status'],
  subName: string | null = null,
  subPhone: string | null = null,
): Assignment {
  return {
    id,
    sunday_date: date,
    class_id: classId,
    status,
    sub_name: subName,
    sub_phone: subPhone,
    updated_by: null,
    updated_at: '2026-01-01T00:00:00Z',
  }
}

export function sampleData(today = todayInNewYork()): { data: ScheduleData; meId: string } {
  const anchor = nextSundayOnOrAfter(today)
  const next = addDays(anchor, 7)
  const third = addDays(anchor, 14)
  const link = (assignmentId: string, teacherIds: string[]) =>
    teacherIds.map((teacherId) => ({ assignment_id: assignmentId, teacher_id: teacherId }))

  const data: ScheduleData = {
    teachers: [
      teacher(ME, 'Jordan Hale', true),
      teacher('t-sam', 'Sam Rivera'),
      teacher('t-avery', 'Avery Cole'),
      teacher('t-riley', 'Riley Nguyen'),
      teacher('t-quinn', 'Quinn Brooks'),
      teacher('t-reese', 'Reese Patel'),
      teacher('t-logan', 'Logan Bennett'),
      teacher('t-eden', 'Eden Brooks'),
      teacher('t-noah', 'Noah Kim'),
      teacher('t-maya', 'Maya Singh'),
    ],
    classes: [
      { id: 'c-adult', name: 'Adult', teaching_style: 'alternate', sort_order: 1 },
      { id: 'c-16', name: 'Course 16–17', teaching_style: 'team', sort_order: 2 },
      { id: 'c-14', name: 'Course 14–15', teaching_style: 'alternate', sort_order: 3 },
      { id: 'c-12', name: 'Course 12–13', teaching_style: 'team', sort_order: 4 },
      { id: 'c-gp', name: 'Gospel Principles', teaching_style: 'team', sort_order: 5 },
    ],
    classTeachers: [
      { class_id: 'c-adult', teacher_id: ME },
      { class_id: 'c-adult', teacher_id: 't-sam' },
      { class_id: 'c-16', teacher_id: 't-avery' },
      { class_id: 'c-16', teacher_id: 't-riley' },
      { class_id: 'c-14', teacher_id: 't-quinn' },
      { class_id: 'c-14', teacher_id: 't-reese' },
      { class_id: 'c-12', teacher_id: 't-logan' },
      { class_id: 'c-12', teacher_id: 't-eden' },
      { class_id: 'c-gp', teacher_id: 't-noah' },
      { class_id: 'c-gp', teacher_id: 't-maya' },
    ],
    subs: [
      {
        id: 's-pat',
        name: 'Pat Morgan',
        phone: '555-010-0142',
        email: 'pat.morgan@example.com',
        notes: 'Happy to take an adult or youth class.',
        active: true,
      },
      {
        id: 's-chris',
        name: 'Chris Alvarez',
        phone: '555-010-0199',
        email: null,
        notes: 'Usually free on Sunday mornings.',
        active: true,
      },
      {
        id: 's-dana',
        name: 'Dana Okonkwo',
        phone: null,
        email: 'dana.okonkwo@example.com',
        notes: 'No phone on file. Email works better.',
        active: true,
      },
      {
        id: 's-taylor',
        name: 'Taylor Brooks',
        phone: '555-010-0110',
        email: null,
        notes: 'Out of town this winter.',
        active: false,
      },
    ],
    assignments: [
      assignment('a-adult-0', anchor, 'c-adult', 'scheduled'),
      assignment('a-16-0', anchor, 'c-16', 'scheduled'),
      assignment('a-14-0', anchor, 'c-14', 'absent'),
      assignment('a-12-0', anchor, 'c-12', 'covered', 'Pat Morgan', '555-010-0142'),
      assignment('a-gp-0', anchor, 'c-gp', 'scheduled'),
      assignment('a-adult-1', next, 'c-adult', 'scheduled'),
      assignment('a-16-1', next, 'c-16', 'scheduled'),
      assignment('a-14-1', next, 'c-14', 'scheduled'),
      assignment('a-12-1', next, 'c-12', 'scheduled'),
      assignment('a-gp-1', next, 'c-gp', 'scheduled'),
      assignment('a-adult-2', third, 'c-adult', 'covered', 'Chris Alvarez', '555-010-0199'),
      assignment('a-16-2', third, 'c-16', 'scheduled'),
      assignment('a-14-2', third, 'c-14', 'scheduled'),
      assignment('a-12-2', third, 'c-12', 'absent'),
      assignment('a-gp-2', third, 'c-gp', 'scheduled'),
    ],
    assignmentTeachers: [
      ...link('a-adult-0', [ME]),
      ...link('a-16-0', ['t-avery', 't-riley']),
      ...link('a-14-0', ['t-quinn']),
      ...link('a-12-0', ['t-logan', 't-eden']),
      ...link('a-gp-0', ['t-noah', 't-maya']),
      ...link('a-adult-1', ['t-sam']),
      ...link('a-16-1', ['t-avery', 't-riley']),
      ...link('a-14-1', ['t-reese']),
      ...link('a-12-1', ['t-logan', 't-eden']),
      ...link('a-gp-1', [ME, 't-maya']),
      ...link('a-adult-2', [ME]),
      ...link('a-16-2', ['t-avery', 't-riley']),
      ...link('a-14-2', ['t-quinn']),
      ...link('a-12-2', ['t-logan', 't-eden']),
      ...link('a-gp-2', ['t-noah', 't-maya']),
    ],
  }

  return { data, meId: ME }
}

export function emptyData(): { data: ScheduleData; meId: string } {
  return {
    meId: ME,
    data: {
      teachers: [teacher(ME, 'Jordan Hale', true), teacher('t-sam', 'Sam Rivera')],
      classes: [
        { id: 'c-adult', name: 'Adult', teaching_style: 'alternate', sort_order: 1 },
        { id: 'c-16', name: 'Course 16–17', teaching_style: 'team', sort_order: 2 },
      ],
      classTeachers: [
        { class_id: 'c-adult', teacher_id: ME },
        { class_id: 'c-adult', teacher_id: 't-sam' },
        { class_id: 'c-16', teacher_id: 't-sam' },
      ],
      subs: [],
      assignments: [],
      assignmentTeachers: [],
    },
  }
}
