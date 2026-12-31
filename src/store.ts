import { z } from 'zod'
import type { Meeting, Round, Member, Item } from './settlement'
// 모바일 개발 환경의 일반 HTTP 주소에서도 로컬 항목 ID를 생성한다.
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
export function today() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}
export const newRound = (title: string, members: Member[]): Round => ({
  id: uid(),
  title,
  mode: 'equal',
  attendees: members.map((p) => p.id),
  items: [],
})
export function makeMeeting(title: string, date: string, names: string[]): Meeting {
  const members = names.map((name) => ({ id: uid(), name }))
  return {
    id: uid(),
    date,
    title,
    members,
    manager: members[0].id,
    rule: { unit: 1, method: 'nearest', toManager: true },
    rounds: [newRound('식사', members)],
  }
}
function sample() {
  const m = makeMeeting('성수동 저녁 모임', today(), ['지성', '정빈', '정혁', '현우'])
  m.sample = true
  const ids = m.members.map((p) => p.id)
  const line = (
    name: string,
    quantity: number,
    unitPrice: number,
    eaters: number[] | null = null,
  ): Item => ({
    id: uid(),
    name,
    quantity,
    unitPrice,
    total: quantity * unitPrice,
    eaters: eaters?.map((i) => ids[i]) ?? null,
  })
  const dinner = newRound('저녁 식사', m.members)
  dinner.mode = 'items'
  dinner.items = [
    line('숙성 삼겹살', 3, 17000),
    line('된장찌개', 1, 8000),
    line('공깃밥', 4, 1000),
    line('소주', 2, 5000, [0, 1, 3]),
  ]
  const drinks = newRound('술자리', m.members)
  drinks.mode = 'items'
  drinks.items = [
    line('모둠 감자튀김', 1, 15000),
    line('생맥주', 3, 5000, [0, 1, 3]),
    line('레몬에이드', 1, 5000, [2]),
  ]
  const cafe = newRound('카페', m.members)
  cafe.items = [line('아메리카노', 4, 4500)]
  m.rounds = [dinner, drinks, cafe]
  return m
}
const ids = z.array(z.string())
const member = z.object({ id: z.string(), name: z.string() })
const krw = z.number().int().min(0).max(999999999)
const item = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.number().int().min(1).max(999),
  unitPrice: krw,
  total: krw,
  eaters: ids.nullable(),
})
const round = z.object({
  id: z.string(),
  title: z.string(),
  mode: z.enum(['equal', 'items']),
  attendees: ids,
  items: z.array(item),
})
const meeting = z
  .object({
    id: z.string(),
    title: z.string(),
    date: z.string(),
    sample: z.boolean().optional(),
    rule: z.object({
      unit: z.union([z.literal(1), z.literal(100), z.literal(1000)]),
      method: z.enum(['nearest', 'up']),
      toManager: z.boolean(),
    }),
    members: z.array(member).min(1),
    manager: z.string(),
    rounds: z.array(round),
  })
  .refine(
    (m) =>
      m.members.some((p) => p.id === m.manager) &&
      new Set(m.members.map((p) => p.id)).size === m.members.length,
  )
const saved = z.object({ active: z.string(), meetings: z.array(meeting).min(1) })
export type Book = { active: string; meetings: Meeting[] }
export const KEY = 'moim-split:v1'
export function load(): { data: Book; warning: string } {
  let warning = ''
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = saved.parse(JSON.parse(raw))
      if (!data.meetings.some((m) => m.id === data.active)) data.active = data.meetings[0].id
      return { data, warning }
    }
  } catch {
    warning = '기존 기록을 읽지 못해 자동 저장을 중지했어요. 이 창을 닫기 전에 결과를 복사해 주세요.'
  }
  const initial = sample()
  return { data: { active: initial.id, meetings: [initial] }, warning }
}
export function changeMembers(m: Meeting, members: Member[], manager: string): Meeting {
  const kept = members.map((p) => p.id)
  const added = kept.filter((id) => !m.members.some((p) => p.id === id))
  return {
    ...m,
    members,
    manager,
    rounds: m.rounds.map((r) => ({
      ...r,
      attendees: [...r.attendees.filter((id) => kept.includes(id)), ...added],
      items: r.items.map((i) => ({ ...i, eaters: i.eaters?.filter((id) => kept.includes(id)) ?? null })),
    })),
  }
}
