// 외부 상태와 입출력에 의존하지 않는 원 단위 계산 모듈
export type Member = { id: string; name: string }
export type Line = { name: string; quantity: number; unitPrice: number; total: number }
export type Item = Line & { id: string; eaters: string[] | null } // null = 이 차수 전원
export type Round = {
  id: string
  title: string
  mode: 'equal' | 'items'
  attendees: string[]
  items: Item[]
}
export type Rule = { unit: 1 | 100 | 1000; method: 'nearest' | 'up'; toManager: boolean }
export type Meeting = {
  id: string
  title: string
  date: string
  members: Member[]
  manager: string
  rounds: Round[]
  rule: Rule
  sample?: boolean
}
export type Detail = { round: string; items: string[]; amount: number }
export const won = (n: number) => n.toLocaleString('ko-KR') + '원'
export const sumItems = (items: Line[]) => items.reduce((s, i) => s + i.total, 0)
export const roundLabel = (r: Round, index: number) => index + 1 + '차 ' + r.title
export function divide(value: number, ids: string[], manager?: string) {
  if (!Number.isSafeInteger(value) || value < 0 || ids.length === 0 || new Set(ids).size !== ids.length)
    throw new Error('금액과 참여자를 확인해 주세요.')
  const base = Math.floor(value / ids.length),
    rem = value % ids.length
  const absorb = manager !== undefined && ids.includes(manager)
  return new Map(
    ids.map((id, i) => [id, base + (absorb ? (id === manager ? rem : 0) : i < rem ? 1 : 0)]),
  )
}
export function settle(m: Meeting) {
  const ids = m.members.map((p) => p.id)
  if (!ids.length || new Set(ids).size !== ids.length || !ids.includes(m.manager))
    throw new Error('총무와 참여자를 확인해 주세요.')
  const details = new Map(ids.map((id) => [id, [] as Detail[]]))
  const issues: string[] = []
  let total = 0
  m.rounds.forEach((r, index) => {
    const round = roundLabel(r, index)
    const present = ids.filter((id) => r.attendees.includes(id))
    if (!present.length) {
      issues.push(round + ' 참여자를 골라 주세요.')
    }
    const parts = new Map(present.map((id) => [id, { round, items: [] as string[], amount: 0 }]))
    const bill = sumItems(r.items)
    if (
      r.items.some((i) => !Number.isSafeInteger(i.total) || i.total < 0) ||
      !Number.isSafeInteger(total + bill)
    )
      throw new Error('올바른 원 단위 금액이 필요해요.')
    total += bill
    const pay = (value: number, who: string[], names: string[]) => {
      if (!who.length) return
      const shares = divide(value, who, m.rule.toManager ? m.manager : undefined)
      for (const [id, amount] of shares) {
        const detail = parts.get(id)!
        detail.amount += amount
        detail.items.push(...names)
      }
    }
    if (r.mode === 'equal') {
      // 차수 전체를 한 번만 나눠 메뉴 수만큼 1원 오차가 쌓이는 것을 막는다.
      pay(
        bill,
        present,
        r.items.map((i) => i.name),
      )
    } else {
      for (const i of r.items) {
        const who = present.filter((id) => i.eaters === null || i.eaters.includes(id))
        if (!who.length && present.length)
          issues.push(round + ' · ' + i.name + '의 부담자를 골라 주세요.')
        pay(i.total, who, [i.name])
      }
    }
    for (const [id, d] of parts) if (d.items.length) details.get(id)!.push(d)
  })
  const { unit, method, toManager } = m.rule
  const people = m.members.map((p) => {
    const rounds = details.get(p.id)!
    const base = rounds.reduce((s, d) => s + d.amount, 0)
    const rounded = (method === 'up' ? Math.ceil(base / unit) : Math.round(base / unit)) * unit
    return { ...p, rounds, base, rounded, amount: rounded }
  })
  const remainder = total - people.reduce((sum, p) => sum + p.rounded, 0)
  if (toManager && !issues.length) people.find((p) => p.id === m.manager)!.amount += remainder
  const collected = people.reduce((s, p) => s + p.amount, 0)
  return { total, people, issues, collected, remainder, difference: collected - total }
}
export function summaryText(m: Meeting) {
  const s = settle(m)
  if (s.issues.length) throw new Error(s.issues[0])
  const lines = [
    '[' + m.title + ' 정산] ' + m.date,
    '총 ' + won(s.total) + ' · ' + m.members.length + '명',
    ...m.rounds.map((r, i) => roundLabel(r, i) + ' ' + won(sumItems(r.items))),
    '',
  ]
  for (const p of s.people) {
    lines.push(
      p.name +
        (m.manager === p.id ? ' (총무)' : '') +
        ' · ' +
        (p.amount < 0 ? '돌려받을 금액 ' + won(-p.amount) : won(p.amount)),
    )
    for (const d of p.rounds)
      lines.push('  ' + d.round + ' ' + won(d.amount) + ' (' + d.items.join(', ') + ')')
    if (p.amount !== p.base)
      lines.push('  단위 조정 ' + (p.amount > p.base ? '+' : '') + won(p.amount - p.base))
    lines.push('')
  }
  if (m.rule.unit !== 1)
    lines.push(
      won(m.rule.unit) +
        ' 단위 ' +
        (m.rule.method === 'up' ? '올림' : '반올림') +
        (m.rule.toManager ? ' · 차액은 총무 반영' : ''),
    )
  lines.push('정산 합계 ' + won(s.collected))
  if (s.difference)
    lines.push('결제액보다 ' + won(Math.abs(s.difference)) + (s.difference > 0 ? ' 많음' : ' 부족'))
  return lines.join('\n')
}
