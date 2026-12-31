import test from 'node:test'
import assert from 'node:assert/strict'
import { divide, settle, summaryText, type Meeting, type Item } from '../src/settlement.ts'
import { changeMembers, makeMeeting, newRound } from '../src/store.ts'

const food = (name: string, total: number, eaters: string[] | null = null): Item => ({
  id: name,
  name,
  unitPrice: total,
  total,
  quantity: 1,
  eaters,
})
function fixture(): Meeting {
  const m = makeMeeting('방학 모임', '2026-12-31', ['가', '나', '다'])
  const [a, b, c] = m.members.map((p) => p.id)
  const dinner = m.rounds[0]
  dinner.mode = 'items'
  dinner.items = [food('식사', 30000), food('맥주', 12000, [a, b])]
  const taxi = newRound('택시', m.members)
  taxi.attendees = [b, c]
  taxi.items = [food('택시비', 9100)]
  m.rounds.push(taxi)
  return m
}
test('차수 참여자와 메뉴 참여자를 구별하고 원본을 수정하지 않는다', () => {
  const m = fixture(),
    before = structuredClone(m)
  const s = settle(m)
  assert.equal(s.total, 51100)
  assert.deepEqual(
    s.people.map((p) => p.amount),
    [16000, 20550, 14550],
  )
  assert.deepEqual(s.people[2].rounds[0].items, ['식사'])
  assert.deepEqual(m, before)
})
test('1/N은 한 차수 전체 기준이고 메뉴별 선택을 보존한다', () => {
  const m = fixture()
  m.rounds[0].mode = 'equal'
  assert.deepEqual(
    settle(m).people.map((p) => p.amount),
    [14000, 18550, 18550],
  )
  m.rounds[0].mode = 'items'
  assert.equal(settle(m).people[2].amount, 14550)
})
test('1원 단위 잔액은 참여한 총무에게만, 총무가 없으면 명단 순서로', () => {
  assert.deepEqual([...divide(8, ['a', 'b', 'c'], 'c').values()], [2, 2, 4])
  assert.deepEqual([...divide(8, ['a', 'b', 'c'], 'd').values()], [3, 3, 2])
  assert.throws(() => divide(10, []))
  assert.throws(() => divide(10, ['x', 'x']))
  assert.throws(() => divide(-1, ['x']))
})
test('원 단위에서 균등 정산은 행별이 아니라 차수 합계에서 분배한다', () => {
  const m = fixture()
  m.rounds = [{ ...m.rounds[0], mode: 'equal', items: [food('a', 1), food('b', 2)] }]
  assert.deepEqual(
    settle(m).people.map((p) => p.amount),
    [1, 1, 1],
  )
})
test('100원 반올림에서 초과 정산과 총무 조정을 구분한다', () => {
  const m = fixture()
  m.rule = { unit: 100, method: 'nearest', toManager: false }
  const s = settle(m)
  assert.deepEqual(
    s.people.map((p) => p.amount),
    [16000, 20600, 14600],
  )
  assert.equal(s.difference, 100)
  assert.match(summaryText(m), /100원 많음/)
  m.rule.toManager = true
  assert.equal(settle(m).people[0].amount, 15900)
  assert.equal(settle(m).collected, 51100)
})
test('1,000원 올림과 환급액을 명시한다', () => {
  const m = fixture()
  m.rule = { unit: 1000, method: 'up', toManager: true }
  assert.deepEqual(
    settle(m).people.map((p) => p.amount),
    [15100, 21000, 15000],
  )
  m.rounds = m.rounds.slice(1)
  m.rounds[0].items = [food('승차료', 2)]
  assert.deepEqual(
    settle(m).people.map((p) => p.amount),
    [-1998, 1000, 1000],
  )
  assert.match(summaryText(m), /돌려받을 금액 1,998원/)
})
test('제외한 메뉴가 공유 문구에 섞이지 않는다', () => {
  const text = summaryText(fixture())
  assert.match(text, /총 51,100원 · 3명/)
  assert.ok(!text.split('다 · 14,550원')[1].includes('맥주'))
  assert.match(text, /2차 택시 4,550원/)
})
test('마지막 부담자가 삭제되면 자동 재할당하지 않고 복사를 막는다', () => {
  const m = fixture()
  const me = m.members[0]
  m.rounds[0].items[1].eaters = [me.id]
  const next = changeMembers(m, m.members.slice(1), m.members[1].id)
  assert.equal(settle(next).issues.length, 1)
  assert.throws(() => summaryText(next), /맥주/)
})
test('새 참여자는 전원 메뉴에만 자동 포함한다', () => {
  const m = fixture()
  const next = changeMembers(m, [...m.members, { id: 'd', name: '라' }], m.manager)
  assert.deepEqual(settle(next).people[3].rounds[0].items, ['식사'])
  assert.deepEqual(next.rounds[0].items[1].eaters, m.rounds[0].items[1].eaters)
})
test('다양한 금액과 단위에서 총무 정산 시 총액 보존', () => {
  const m = fixture()
  for (let i = 0; i < 113; i++)
    for (const unit of [1, 100, 1000] as const)
      for (const method of ['up', 'nearest'] as const) {
        m.rule = { unit, method, toManager: true }
        m.rounds[0].items[0].total = i * 113 + 1
        m.rounds[1].items[0].total = i * i + 23
        const s = settle(m)
        assert.equal(s.total, s.collected)
        assert.ok(s.people.every((p) => Number.isSafeInteger(p.amount)))
        assert.ok(s.people.slice(1).every((p) => p.amount % unit === 0))
      }
})
