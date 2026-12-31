import { useState } from 'react'
import { Plus, Trash2, Check, Crown, X } from 'lucide-react'
import { type Member, type Meeting, type Round, type Rule, settle, won } from './settlement'
import { Avatar, Modal, MemberSelect } from './ui'
import { uid, makeMeeting, today, newRound } from './store'

type FormProps = { close: () => void }
export function PersonFields({
  list,
  setList,
  manager,
  choose,
}: {
  list: Member[]
  setList: (next: Member[]) => void
  manager: string
  choose: (id: string) => void
}) {
  return (
    <div className="space-y-2">
      {list.map((p, i) => (
        <div key={p.id} className="flex items-center gap-2">
          <Avatar index={i} size={30} />
          <input
            aria-label={'참여자 ' + (i + 1)}
            placeholder={'이름 ' + (i + 1)}
            maxLength={12}
            value={p.name}
            onChange={(e) =>
              setList(list.map((a) => (a.id !== p.id ? a : { ...a, name: e.target.value })))
            }
          />
          <button
            type="button"
            className="admin"
            aria-label={(p.name || i + 1) + ' 총무 지정'}
            aria-pressed={p.id === manager}
            onClick={() => choose(p.id)}
          >
            <Crown size={16} />
            총무
          </button>
          <button
            aria-label={(p.name || i + 1) + ' 삭제'}
            type="button"
            className="icon-btn"
            disabled={list.length === 1}
            onClick={() => {
              const next = list.filter((a) => a.id !== p.id)
              setList(next)
              if (manager === p.id) choose(next[0].id)
            }}
          >
            <X size={20} />
          </button>
        </div>
      ))}
      <button
        className="dashed-btn"
        type="button"
        onClick={() => setList([...list, { id: uid(), name: '' }])}
      >
        <Plus size={17} />
        참여자 추가
      </button>
    </div>
  )
}
export function MeetingForm({
  m,
  what,
  close,
  save,
}: FormProps & {
  m: Meeting
  what: 'new' | 'meta' | 'members'
  save: (m: Meeting, people: Member[]) => void
}) {
  const fresh = what === 'new'
  const [title, setTitle] = useState(fresh ? '' : m.title),
    [date, setDate] = useState(fresh ? today() : m.date)
  const [list, setList] = useState<Member[]>(() =>
    fresh
      ? [
          { id: uid(), name: '나' },
          { id: uid(), name: '' },
        ]
      : m.members,
  )
  const [manager, setManager] = useState(fresh ? list[0].id : m.manager)
  const [error, setError] = useState('')
  const removed = !fresh && m.members.some((p) => !list.some((x) => x.id === p.id))
  function submit() {
    const people = list.map((p) => ({ ...p, name: p.name.trim() }))
    if (!title.trim() || !date) {
      setError('모임 이름과 날짜를 입력해 주세요.')
      return
    }
    if (people.some((p) => !p.name) || new Set(people.map((p) => p.name)).size !== people.length) {
      setError('빈 이름이나 같은 이름이 없도록 입력해 주세요.')
      return
    }
    const next = fresh
      ? makeMeeting(
          title.trim(),
          date,
          people.map((p) => p.name),
        )
      : { ...m, title: title.trim(), date, manager }
    if (fresh) next.manager = next.members[list.findIndex((p) => p.id === manager)].id
    save(next, fresh ? next.members : people)
  }
  return (
    <Modal
      title={fresh ? '새 모임' : what === 'meta' ? '모임 정보 수정' : '참여자 관리'}
      onClose={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {what !== 'members' && (
          <div className="space-y-4 mb-5">
            <label>
              모임 이름
              <input
                maxLength={36}
                value={title}
                placeholder="예) 기말고사 뒤풀이"
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              날짜
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>
        )}
        {what !== 'meta' && (
          <>
            <h3>참여자 {list.length}명</h3>
            <p className="hint mt-1 mb-3">
              왕관을 눌러 총무를 지정해요.
              {!fresh && ' 새로 추가한 사람은 전원으로 지정한 메뉴에 포함돼요.'}
            </p>
            <PersonFields list={list} setList={setList} manager={manager} choose={setManager} />
            {removed && (
              <p className="warning mt-3">
                삭제한 사람은 모든 지출에서 빠져요. 남은 인원으로 금액을 다시 계산해요.
              </p>
            )}
          </>
        )}
        <div className="dialog-end">
          {error && (
            <p className="warning mb-3" role="alert">
              {error}
            </p>
          )}
          <button className="main-btn w-full">{fresh ? '모임 만들기' : '저장하기'}</button>
        </div>
      </form>
    </Modal>
  )
}
export function RoundForm({
  position,
  round,
  people,
  save,
  close,
  remove,
}: {
  position: number
  round?: Round
  people: Member[]
  save: (r: Round) => void
  remove: () => void
} & FormProps) {
  const [r, setR] = useState(() => round ?? newRound('', people))
  const [ask, setAsk] = useState(false)
  const [error, setError] = useState('')
  const all = r.attendees.length === people.length
  return (
    <Modal title={position + '차 ' + (round ? '수정' : '추가')} onClose={close}>
      <label>
        {position}차 이름
        <input
          maxLength={22}
          value={r.title}
          placeholder="예) 저녁 식사, 택시"
          onChange={(e) => setR({ ...r, title: e.target.value })}
        />
      </label>
      <div className="flex gap-2 mt-2 flex-wrap">
        {['식사', '술자리', '카페', '택시'].map((t) => (
          <button
            key={t}
            className="mini-btn"
            aria-pressed={r.title === t}
            onClick={() => setR({ ...r, title: t })}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between mt-5 mb-1">
        <h3>
          {position}차 참여자 {r.attendees.length}명
        </h3>
        <button
          className="text-btn"
          onClick={() => setR({ ...r, attendees: all ? [] : people.map((p) => p.id) })}
        >
          {all ? '전체 해제' : '전체 선택'}
        </button>
      </div>
      <MemberSelect
        people={people}
        ids={r.attendees}
        onChange={(attendees) => setR({ ...r, attendees })}
      />
      {round && (
        <button className="text-btn danger mt-4" onClick={() => (ask ? remove() : setAsk(true))}>
          <Trash2 size={17} />
          {ask ? '메뉴까지 삭제하려면 다시 누르세요' : position + '차 삭제'}
        </button>
      )}
      <div className="dialog-end">
        {error && (
          <p className="warning mb-3" role="alert">
            {error}
          </p>
        )}
        <button
          className="main-btn w-full"
          onClick={() => {
            if (!r.title.trim() || !r.attendees.length) {
              setError('이름을 입력하고 한 명 이상 골라 주세요.')
              return
            }
            save({
              ...r,
              title: r.title.trim(),
              items: r.items.map((i) => ({
                ...i,
                eaters: i.eaters?.filter((id) => r.attendees.includes(id)) ?? null,
              })),
            })
          }}
        >
          {round ? '수정 완료' : position + '차 추가하기'}
        </button>
      </div>
    </Modal>
  )
}
export function RuleForm({ m, save, close }: { m: Meeting; save: (rule: Rule) => void } & FormProps) {
  const [rule, set] = useState(m.rule)
  const { unit, method, toManager } = rule
  const s = settle({ ...m, rule })
  const manager = m.members.find((p) => p.id === m.manager)!
  return (
    <Modal title="정산 설정" onClose={close}>
      <h3>금액 단위</h3>
      <div className="segment mt-3 mb-5">
        {([1, 100, 1000] as const).map((v) => (
          <button aria-pressed={unit === v} key={v} onClick={() => set({ ...rule, unit: v })}>
            {won(v)}
          </button>
        ))}
      </div>
      {unit > 1 && (
        <>
          <h3>사람별 최종 금액 처리</h3>
          <div className="segment mt-3 mb-5">
            <button
              aria-pressed={method === 'nearest'}
              onClick={() => set({ ...rule, method: 'nearest' })}
            >
              반올림
            </button>
            <button aria-pressed={method === 'up'} onClick={() => set({ ...rule, method: 'up' })}>
              올림
            </button>
          </div>
        </>
      )}
      <button
        role="switch"
        aria-checked={toManager}
        className="toggle-row"
        onClick={() => set({ ...rule, toManager: !toManager })}
      >
        <b>자투리 금액은 총무가 정산</b>
        <span />
      </button>
      <p className="hint">
        {toManager
          ? manager.name + ' 님이 참여한 지출을 원 단위로 나누고 남은 돈과 최종 정산 차액을 맡아요.'
          : '원 단위 나머지는 명단 순으로 1원씩 분배하고, 단위 조정 차액은 별도 표시해요.'}
      </p>
      {!s.issues.length && (
        <div className="preview-rule mt-4">
          <p>
            결제 총액 <b>{won(s.total)}</b>
          </p>
          <p>
            정산 합계 <b>{won(s.collected)}</b>
          </p>
          {s.remainder !== 0 && (
            <p>
              {toManager ? '총무 조정액' : '결제액 대비 차이'}
              <b>{won(toManager ? s.remainder : s.difference)}</b>
            </p>
          )}
          {s.people.some((p) => p.amount < 0) && (
            <span className="hint">초과분은 총무가 돌려받을 금액으로 표시해요.</span>
          )}
        </div>
      )}
      <div className="dialog-end">
        <button className="main-btn w-full" onClick={() => save(rule)}>
          <Check size={18} />
          적용하기
        </button>
      </div>
    </Modal>
  )
}
