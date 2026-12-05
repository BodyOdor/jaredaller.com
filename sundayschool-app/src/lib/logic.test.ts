import { describe, expect, it } from 'vitest'
import { addDays, formatLong, monthDay, nextSundayOnOrAfter, relativeKind, todayInNewYork } from './dates'
import { NOT_ON_LIST, friendlySignInError } from './errors'
import { applyGenerate, applyMarkAway, applyMarkCovered, applySaveAssignment } from './mutate'
import { smsHref, subMessage, telHref } from './phone'
import { planGenerate } from './plan'
import { emptyData, sampleData } from './previewData'
import { activeSubs, buildCards, companyLine, findMe, gapCards, myCards, nameList } from './schedule'
import type { ScheduleData } from './types'

const TODAY = '2026-12-05'

describe('dates in America/New_York', () => {
  it('keeps the calendar date on the New York side of midnight UTC', () => {
    expect(todayInNewYork(new Date('2026-12-05T03:00:00Z'))).toBe('2026-12-04')
    expect(todayInNewYork(new Date('2026-12-05T15:00:00Z'))).toBe('2026-12-05')
  })

  it('speaks a Sunday in plain language', () => {
    expect(formatLong('2026-12-06', TODAY)).toBe('Sunday, December 6')
    expect(monthDay('2026-12-06', TODAY)).toBe('December 6')
    expect(formatLong('2027-01-03', TODAY)).toBe('Sunday, January 3, 2027')
    expect(formatLong('2026-03-08', TODAY)).toBe('Sunday, March 8')
  })

  it('names this Sunday and next Sunday from a Saturday', () => {
    expect(nextSundayOnOrAfter(TODAY)).toBe('2026-12-06')
    expect(relativeKind('2026-12-06', TODAY)).toBe('this')
    expect(relativeKind('2026-12-13', TODAY)).toBe('next')
    expect(relativeKind('2026-12-20', TODAY)).toBe('later')
    expect(relativeKind(TODAY, TODAY)).toBe('today')
  })
})

describe('schedule language and gaps', () => {
  it('lists names the way a person would say them', () => {
    expect(nameList([])).toBe('No teacher assigned')
    expect(nameList(['Sam Rivera'])).toBe('Sam Rivera')
    expect(nameList(['Avery Cole', 'Riley Nguyen'])).toBe('Avery Cole and Riley Nguyen')
    expect(companyLine([{ id: 'me', name: 'Jordan' }, { id: 'maya', name: 'Maya Singh' }], 'me')).toBe('With Maya Singh')
  })

  it('builds an empty schedule without assignments or subs', () => {
    const { data, meId } = emptyData()
    const cards = buildCards(data, TODAY)
    expect(cards).toEqual([])
    expect(myCards(cards, meId)).toEqual([])
    expect(gapCards(cards)).toEqual([])
    expect(activeSubs(data.subs)).toEqual([])
  })

  it('highlights absent Sundays and the signed-in teacher', () => {
    const { data, meId } = sampleData(TODAY)
    const cards = buildCards(data, TODAY)
    const mine = myCards(cards, meId)
    expect(mine.map((card) => card.className)).toEqual(['Adult', 'Gospel Principles', 'Adult'])
    expect(mine.map((card) => card.status)).toEqual(['scheduled', 'scheduled', 'covered'])
    expect(gapCards(cards).map((card) => `${card.date}:${card.className}`)).toEqual([
      '2026-12-06:Course 14–15',
      '2026-12-20:Course 12–13',
    ])
    expect(activeSubs(data.subs).map((sub) => sub.name)).toEqual(['Chris Alvarez', 'Dana Okonkwo', 'Pat Morgan'])
  })

  it('matches a teacher by auth id, then by email', () => {
    const { data } = sampleData(TODAY)
    expect(findMe(data.teachers, { id: 'auth-1', email: 'sam.rivera@example.com' })?.full_name).toBe('Sam Rivera')
    const linked: ScheduleData = {
      ...data,
      teachers: data.teachers.map((teacher) =>
        teacher.id === 't-sam' ? { ...teacher, auth_user_id: 'auth-1', email: 'other@example.com' } : teacher,
      ),
    }
    expect(findMe(linked.teachers, { id: 'auth-1', email: 'sam.rivera@example.com' })?.id).toBe('t-sam')
  })
})

describe('subs and Sundays', () => {
  it('pre-fills a text a teacher can send', () => {
    const body = subMessage({
      subName: 'Pat Morgan',
      className: 'Adult',
      dateLabel: 'December 6',
      teacherName: 'Jordan Hale',
    })
    expect(body).toBe('Hi Pat Morgan, could you sub for my Adult class on Sunday, December 6? Thanks! - Jordan Hale')
    expect(smsHref('(555) 010-0142', body)).toBe(`sms:5550100142?&body=${encodeURIComponent(body)}`)
    expect(telHref('+1 (555) 010-0142')).toBe('tel:+15550100142')
    expect(telHref('call me')).toBeNull()
  })

  it('marks away, then covered, and will not invent a sub name', () => {
    const { data } = sampleData(TODAY)
    const away = applyMarkAway(data, 'a-adult-0')
    expect(away.assignments.find((row) => row.id === 'a-adult-0')).toMatchObject({
      status: 'absent',
      sub_name: null,
      sub_phone: null,
    })
    const covered = applyMarkCovered(away, 'a-adult-0', ' Pat Morgan ', '555-010-0142')
    expect(covered.assignments.find((row) => row.id === 'a-adult-0')).toMatchObject({
      status: 'covered',
      sub_name: 'Pat Morgan',
      sub_phone: '555-010-0142',
    })
    expect(() => applyMarkCovered(away, 'a-adult-0', '   ', '')).toThrow(/name/i)
  })

  it('rotates alternate teachers and skips Sundays already on the schedule', () => {
    const plan = planGenerate(
      {
        classId: 'c-adult',
        startDate: '2026-12-06',
        endDate: '2026-12-27',
        teacherIds: ['t-jordan', 't-sam'],
        mode: 'turns',
      },
      ['2026-12-13'],
    )
    expect(plan.problem).toBeNull()
    expect(plan.rows.map((row) => [row.date, row.teacherIds[0]])).toEqual([
      ['2026-12-06', 't-jordan'],
      ['2026-12-20', 't-jordan'],
      ['2026-12-27', 't-sam'],
    ])
    expect(plan.skipped).toBe(1)

    const together = planGenerate(
      {
        classId: 'c-16',
        startDate: '2026-12-06',
        endDate: '2026-12-13',
        teacherIds: ['t-avery', 't-riley'],
        mode: 'together',
      },
      [],
    )
    expect(together.rows.every((row) => row.teacherIds.join() === 't-avery,t-riley')).toBe(true)
  })

  it('refuses a second copy of the same class on the same Sunday', () => {
    const { data } = sampleData(TODAY)
    expect(() =>
      applySaveAssignment(data, {
        sundayDate: '2026-12-06',
        classId: 'c-adult',
        teacherIds: ['t-jordan'],
        status: 'scheduled',
        subName: '',
        subPhone: '',
      }),
    ).toThrow(/already has/i)
    expect(() =>
      applySaveAssignment(data, {
        sundayDate: '2026-12-07',
        classId: 'c-adult',
        teacherIds: ['t-jordan'],
        status: 'scheduled',
        subName: '',
        subPhone: '',
      }),
    ).toThrow(/Sunday/i)
  })

  it('adds only the open Sundays in a stretch', () => {
    const { data } = emptyData()
    const result = applyGenerate(data, {
      classId: 'c-adult',
      startDate: '2026-12-06',
      endDate: '2026-12-20',
      teacherIds: ['t-jordan', 't-sam'],
      mode: 'turns',
    })
    expect(result.message).toBe('Added 3 Sundays.')
    expect(result.data.assignments).toHaveLength(3)
    expect(result.data.assignmentTeachers.map((link) => link.teacher_id)).toEqual(['t-jordan', 't-sam', 't-jordan'])
    expect(addDays('2026-12-06', 14)).toBe('2026-12-20')
  })
})

describe('sign-in errors', () => {
  it('explains an email that is not invited', () => {
    expect(friendlySignInError({ code: 'otp_disabled', message: 'Signups not allowed for otp' })).toBe(NOT_ON_LIST)
    expect(friendlySignInError({ code: 'user_not_found', message: 'User not found' })).toBe(NOT_ON_LIST)
    expect(friendlySignInError({ message: 'For security purposes, you can only request this after 60 seconds' })).toMatch(
      /wait a minute/i,
    )
  })
})
