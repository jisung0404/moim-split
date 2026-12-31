import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Plus,
  History,
  Pencil,
  UsersRound,
  ChevronDown,
  Check,
  Trash2,
  LockKeyhole,
  ReceiptText,
  Undo2,
  X,
  CircleAlert,
} from 'lucide-react'
import {
  type Item,
  type Round,
  type Meeting,
  settle,
  won,
  sumItems,
  roundLabel,
} from './settlement'
import {
  type Book,
  load,
  KEY,
  changeMembers,
  makeMeeting,
  today,
} from './store'
import { Avatar, Modal, RoundIcon, MemberSelect } from './ui'
import { MeetingForm, RoundForm, RuleForm } from './Forms'
import { MenuEditor } from './MenuEditor'
import { Summary } from './Summary'

type Panel =
  | 'new'
  | 'meta'
  | 'members'
  | 'round'
  | 'addRound'
  | 'add'
  | 'edit'
  | 'summary'
  | 'rule'
  | 'history'
  | 'who'
  | 'delete'
const initial = load()
export default function App() {
  const [book, setBook] = useState<Book>(initial.data),
    [warning, setWarning] = useState(initial.warning)
  const [tab, setTab] = useState(''),
    [panel, setPanel] = useState<Panel | null>(null)
  const [selected, select] = useState(''),
    [deleting, setDeleting] = useState('')
  const [fromSummary, from] = useState(false)
  const m = book.meetings.find((a) => a.id === book.active)!
  const r = m.rounds.find((a) => a.id === tab) ?? m.rounds[0]
  const people = m.members.filter((p) => r?.attendees.includes(p.id))
  const item = r?.items.find((i) => i.id === selected)
  const totals = settle(m)
  const current = m.rounds.indexOf(r) + 1
  const nextRound = m.rounds.length + 1
  const [removed, setRemoved] = useState<{ item: Item; index: number }[]>([])
  const last = removed.at(-1)
  const undoButton = useRef<HTMLButtonElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const [announcement, announce] = useState('')
  function removeItem(entry: Item) {
    const index = r.items.findIndex((a) => a.id === entry.id)
    if (index < 0) return
    const keepFocus = document.activeElement?.matches(':focus-visible')
    patch({ ...r, items: r.items.filter((i) => i.id !== entry.id) })
    setRemoved((prev) => [...prev, { item: entry, index }])
    announce(entry.name + ' 삭제됨. 되돌리기를 누르면 다시 추가됩니다.')
    close()
    if (keepFocus)
      requestAnimationFrame(() =>
        undoButton.current?.focus({ preventScroll: true }),
      )
  }
  function undo() {
    if (!last) return
    const items = [...r.items]
    items.splice(last.index, 0, last.item)
    patch({ ...r, items })
    setRemoved((prev) => prev.slice(0, -1))
    announce(last.item.name + '을 원래 위치로 복구했어요.')
    if (removed.length === 1)
      requestAnimationFrame(() =>
        document.getElementById('food-' + last.item.id)?.focus(),
      )
  }
  function switchRound(id: string) {
    if (id === r?.id) return
    setRemoved([])
    setTab(id)
  }
  useEffect(() => {
    if (!warning)
      try {
        localStorage.setItem(KEY, JSON.stringify(book))
      } catch {
        setWarning(
          '저장 공간이 부족하거나 차단됐어요. 창을 닫기 전에 결과를 복사해 주세요.',
        )
      }
  }, [book, warning])
  useEffect(() => {
    const change = (event: StorageEvent) => {
      if (event.key === KEY)
        setWarning(
          '다른 탭에서 내용이 변경돼 자동 저장을 멈췄어요. 새로고침하면 그쪽 내역을 불러와요.',
        )
    }
    window.addEventListener('storage', change)
    return () => window.removeEventListener('storage', change)
  }, [])
  function close() {
    setPanel(null)
  }
  function replace(next: Meeting) {
    setBook({
      ...book,
      meetings: book.meetings.map((a) => (a.id === next.id ? next : a)),
    })
  }
  function patch(next: Round) {
    replace({
      ...m,
      rounds: m.rounds.map((a) => (a.id === next.id ? next : a)),
    })
  }
  function choose(next: Meeting, list: Meeting[] = book.meetings) {
    setRemoved([])
    setBook({ active: next.id, meetings: list })
    setTab('')
    close()
    window.scrollTo(0, 0)
  }
  function removeMeeting() {
    const list = book.meetings.filter((a) => a.id !== deleting)
    if (!list.length) list.push(makeMeeting('새 모임', today(), ['나']))
    choose(list.find((a) => a.id === m.id) ?? list[0], list)
  }
  function openSlot() {
    if (people.length) setPanel('add')
    else setPanel('round')
  }
  const sheet = (
    <Summary
      key={m.id}
      m={m}
      settings={() => {
        from(panel === 'summary')
        setPanel('rule')
      }}
    />
  )
  const date = m.date.split('-').join('. ')
  return (
    <>
      <header className="top">
        <div className="wrap flex items-center justify-between gap-2">
          <div className="logo">
            <img src="/icon.svg" alt="" />
            모임 정산기
          </div>
          <div className="flex gap-3 items-center">
            <button
              className="text-btn history"
              aria-label="모임 기록"
              title="모임 기록"
              onClick={() => setPanel('history')}
            >
              <History size={19} />
              <span>
                <span className="history-prefix">모임 </span>기록
              </span>
            </button>
            <button className="main-btn new" onClick={() => setPanel('new')}>
              <Plus size={18} />새 모임
            </button>
          </div>
        </div>
      </header>
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
      <main className="wrap">
        {warning && (
          <p className="warning mt-4" role="alert">
            {warning}
          </p>
        )}
        <div className="meeting-head">
          <div className="min-w-0">
            <h1>
              <button
                className="name-btn"
                aria-label={m.title + ' 모임 이름과 날짜 수정'}
                onClick={() => setPanel('meta')}
              >
                {m.title}
                <Pencil size={17} />
              </button>
            </h1>
            <div className="meeting-meta">
              <CalendarDays size={16} />
              {date}
              {m.sample && <span>예시 모임</span>}
            </div>
          </div>
          <button
            className="member-btn"
            onClick={() => setPanel('members')}
            aria-label={'참여자 ' + m.members.length + '명 관리'}
          >
            <span className="flex -space-x-1.5">
              {m.members.slice(0, 5).map((p, i) => (
                <Avatar key={p.id} index={i} size={35} />
              ))}
            </span>
            <b>참여자 {m.members.length}명</b>
            <span className="manage">관리</span>
          </button>
        </div>
        <div className="workspace">
          <section className="expenses min-w-0">
            <div className="flex items-center justify-between mb-3">
              <h2>지출 내역</h2>
              <button
                className="text-btn add-round"
                onClick={() => setPanel('addRound')}
              >
                <Plus size={18} />
                {nextRound}차 추가
              </button>
            </div>
            <div
              className="tab-strip"
              role="group"
              aria-label="정산할 차수 선택"
            >
              {m.rounds.map((a, i) => (
                <button
                  key={a.id}
                  className="tab"
                  aria-pressed={r === a}
                  ref={(el) => {
                    if (el && r === a) {
                      const parent = el.parentElement!
                      if (
                        el.offsetLeft < parent.scrollLeft ||
                        el.offsetLeft + el.offsetWidth >
                          parent.scrollLeft + parent.clientWidth
                      )
                        parent.scrollLeft = el.offsetLeft - 10
                    }
                  }}
                  aria-label={roundLabel(a, i)}
                  onClick={() => switchRound(a.id)}
                >
                  <span>
                    <RoundIcon title={a.title} />
                    {roundLabel(a, i)}
                  </span>
                  <small>{won(sumItems(a.items))}</small>
                </button>
              ))}
            </div>
            {r ? (
              <div className="round-card">
                <button
                  className="round-people"
                  onClick={() => setPanel('round')}
                  aria-label={
                    current + '차 수정, 이름과 참여자 ' + people.length + '명'
                  }
                >
                  <UsersRound size={18} />
                  <b>{people.length}명 참여</b>
                  <span>{people.map((p) => p.name).join(', ')}</span>
                  <strong>
                    <Pencil size={15} />
                    {current}차 수정
                  </strong>
                </button>
                <div className="round-tools">
                  <button
                    className="main-btn"
                    ref={addButton}
                    onClick={openSlot}
                  >
                    <Plus size={19} />
                    메뉴 추가
                  </button>
                </div>
                <div className="segment" role="group" aria-label="정산 방식">
                  <button
                    aria-pressed={r.mode === 'equal'}
                    onClick={() => patch({ ...r, mode: 'equal' })}
                  >
                    {r.mode === 'equal' && <Check size={17} />}똑같이 1/N
                  </button>
                  <button
                    aria-pressed={r.mode === 'items'}
                    onClick={() => patch({ ...r, mode: 'items' })}
                  >
                    {r.mode === 'items' && <Check size={17} />}메뉴별 정산
                  </button>
                </div>
                {people.length > 0 && r.items.length > 0 && (
                  <p className="split-guide">
                    {r.mode === 'items'
                      ? '인원 버튼을 눌러 메뉴마다 먹은 사람을 골라요.'
                      : current +
                        '차 합계를 참여자 ' +
                        people.length +
                        '명이 똑같이 나눠요.'}
                  </p>
                )}
                {!people.length && (
                  <button
                    className="warning w-full mt-4"
                    onClick={() => setPanel('round')}
                  >
                    <CircleAlert size={17} />
                    참여자를 먼저 선택해 주세요.
                  </button>
                )}
                {r.items.length > 0 ? (
                  <>
                    <div className="table-head money-row" aria-hidden="true">
                      <span>메뉴 · 수량</span>
                      <span>참여 인원</span>
                      <span>금액</span>
                      <span></span>
                    </div>
                    {r.items.map((i) => {
                      const eaters = people.filter(
                        (a) =>
                          r.mode === 'equal' ||
                          !i.eaters ||
                          i.eaters.includes(a.id),
                      )
                      const everyone = eaters.length === people.length
                      const edit = () => {
                        select(i.id)
                        setPanel(people.length ? 'edit' : 'round')
                      }
                      return (
                        <div className="money-row line" key={i.id}>
                          <button
                            id={'food-' + i.id}
                            onClick={edit}
                            className="food"
                            aria-label={
                              i.name + ' ' + i.quantity + '개, 메뉴 수정'
                            }
                          >
                            <b>
                              {i.name}
                              <Pencil size={13} />
                            </b>
                            <span>
                              {won(i.unitPrice)} × {i.quantity}
                            </span>
                          </button>
                          {r.mode === 'items' ? (
                            <button
                              className={
                                'eaters' +
                                (everyone ? '' : ' subset') +
                                (!eaters.length ? ' missing' : '')
                              }
                              onClick={() => {
                                select(i.id)
                                setPanel(people.length ? 'who' : 'round')
                              }}
                              aria-label={
                                i.name +
                                ' 참여자 선택, ' +
                                eaters.length +
                                '명 ' +
                                eaters.map((p) => p.name).join(' ')
                              }
                            >
                              {!eaters.length
                                ? '선택 필요'
                                : everyone
                                  ? '전원 ' + people.length + '명'
                                  : eaters.length + '명'}
                              <ChevronDown size={14} />
                            </button>
                          ) : (
                            <span className="even-label">
                              전원 {people.length}명
                            </span>
                          )}
                          <button
                            className="item-price"
                            aria-label={
                              i.name + ' ' + won(i.total) + ' 금액 수정'
                            }
                            onClick={edit}
                          >
                            {won(i.total)}
                          </button>
                          <button
                            className="delete-line"
                            aria-label={i.name + ' 삭제'}
                            title={i.name + ' 삭제'}
                            onClick={() => removeItem(i)}
                          >
                            <Trash2 size={17} />
                            <span>삭제</span>
                          </button>
                        </div>
                      )
                    })}
                  </>
                ) : (
                  <div className="empty">
                    <ReceiptText size={34} />
                    <b>첫 지출을 추가해 보세요</b>
                    <p>메뉴를 하나씩 적거나 결제 총액만 입력해도 돼요.</p>
                  </div>
                )}
                {r.items.length >= 5 && (
                  <button className="dashed-btn mt-3" onClick={openSlot}>
                    <Plus size={18} />
                    메뉴 더 추가
                  </button>
                )}
                <div className="subtotal">
                  <span>{m.rounds.indexOf(r) + 1}차 합계</span>
                  <strong>{won(sumItems(r.items))}</strong>
                </div>
              </div>
            ) : (
              <div className="round-card empty">
                <ReceiptText size={36} />
                <h3>첫 지출을 등록해 보세요.</h3>
                <button
                  className="line-btn mt-4"
                  onClick={() => setPanel('addRound')}
                >
                  1차 추가하기
                </button>
              </div>
            )}
          </section>
          <aside>{sheet}</aside>
        </div>
        <footer>
          <LockKeyhole size={15} />
          {warning
            ? '현재 자동 저장이 멈췄어요.'
            : '모임 기록은 이 브라우저에만 저장돼요.'}
        </footer>
      </main>
      {last && (
        <div className="undo-box">
          <span>
            <b>{last.item.name}</b> 삭제됨
          </span>
          <button ref={undoButton} onClick={undo}>
            <Undo2 size={17} />
            되돌리기
          </button>
          <button
            aria-label="삭제 안내 닫기"
            onClick={() => {
              setRemoved([])
              addButton.current?.focus({ preventScroll: true })
            }}
          >
            <X size={18} />
          </button>
        </div>
      )}
      <div className="mobile-bar">
        <div>
          <span>총 정산 금액</span>
          <b>{won(totals.total)}</b>
        </div>
        <button className="main-btn" onClick={() => setPanel('summary')}>
          정산 결과 보기
        </button>
      </div>
      {(panel === 'members' || panel === 'meta' || panel === 'new') && (
        <MeetingForm
          m={m}
          what={panel}
          close={close}
          save={(next, list) => {
            if (panel === 'members') setRemoved([])
            if (panel === 'new') choose(next, [next, ...book.meetings])
            else {
              replace(
                panel === 'members'
                  ? changeMembers(next, list, next.manager)
                  : next,
              )
              close()
            }
          }}
        />
      )}
      {(panel === 'round' || panel === 'addRound') && (
        <RoundForm
          position={panel === 'round' ? current : nextRound}
          round={panel === 'round' ? r : undefined}
          people={m.members}
          close={close}
          remove={() => {
            replace({ ...m, rounds: m.rounds.filter((a) => a.id !== r.id) })
            setRemoved([])
            setTab(m.rounds[current - 2]?.id ?? '')
            close()
          }}
          save={(next) => {
            setRemoved([])
            if (panel === 'round') patch(next)
            else {
              replace({ ...m, rounds: [...m.rounds, next] })
              setTab(next.id)
            }
            close()
          }}
        />
      )}
      {r && (panel === 'add' || panel === 'edit') && (
        <MenuEditor
          byItem={r.mode === 'items'}
          people={people}
          initial={panel === 'edit' ? item : undefined}
          onSave={(items) => {
            patch({
              ...r,
              items:
                panel === 'edit'
                  ? r.items.map((i) => (i.id === selected ? items[0] : i))
                  : r.items.concat(items),
            })
            close()
          }}
          onDelete={() => {
            if (item) removeItem(item)
          }}
          onClose={close}
        />
      )}
      {panel === 'who' && item && (
        <Assign
          item={item}
          round={r}
          members={m.members}
          close={close}
          save={(eaters) => {
            patch({
              ...r,
              items: r.items.map((i) =>
                i.id !== selected ? i : { ...i, eaters },
              ),
            })
            close()
          }}
        />
      )}
      {panel === 'summary' && (
        <Modal title="정산 결과" onClose={close}>
          {sheet}
        </Modal>
      )}
      {panel === 'rule' && (
        <RuleForm
          m={m}
          close={() => setPanel(fromSummary ? 'summary' : null)}
          save={(rule) => {
            replace({ ...m, rule })
            setPanel(fromSummary ? 'summary' : null)
          }}
        />
      )}
      {panel === 'history' && (
        <Modal title="모임 기록" onClose={close}>
          <p className="hint mb-3">이 브라우저에 저장한 모임이에요.</p>
          {[...book.meetings]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((a) => (
              <div className="archive" key={a.id}>
                <button
                  className="flex-1 text-left min-w-0"
                  onClick={() => choose(a)}
                >
                  <b>
                    {a.title}{' '}
                    {m.id === a.id && (
                      <Check className="inline text-emerald-700" size={16} />
                    )}
                  </b>
                  <p className="hint mt-1">
                    {a.date} · {a.members.length}명 · {won(settle(a).total)}
                  </p>
                </button>
                <button
                  className="icon-btn"
                  aria-label={a.title + ' 삭제'}
                  onClick={() => {
                    setDeleting(a.id)
                    setPanel('delete')
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          <div className="dialog-end">
            <button className="main-btn w-full" onClick={() => setPanel('new')}>
              <Plus size={18} />새 모임
            </button>
          </div>
        </Modal>
      )}
      {panel === 'delete' && (
        <Modal title="모임을 삭제할까요?" onClose={close}>
          <p>
            ‘{book.meetings.find((a) => a.id === deleting)?.title}’의 모든
            지출이 사라져요. 삭제한 모임은 복구할 수 없어요.
          </p>
          <div className="dialog-end grid grid-cols-2 gap-2">
            <button className="line-btn" onClick={() => setPanel('history')}>
              취소
            </button>
            <button className="main-btn danger-bg" onClick={removeMeeting}>
              삭제하기
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
function Assign({
  item,
  round,
  members,
  close,
  save,
}: {
  item: Item
  round: Round
  members: Meeting['members']
  close: () => void
  save: (ids: string[] | null) => void
}) {
  const people = members.filter((a) => round.attendees.includes(a.id))
  const [ids, setIds] = useState(item.eaters ?? round.attendees)
  const all = ids.length === people.length
  return (
    <Modal title="메뉴 참여자 선택" onClose={close}>
      <h3>
        {item.name} · {won(item.total)}
      </h3>
      <div className="flex items-center justify-between my-2">
        <span className="hint">함께한 사람만 선택하세요.</span>
        <button
          className="text-btn"
          onClick={() => setIds(all ? [] : round.attendees)}
        >
          {all ? '전체 해제' : '전체 선택'}
        </button>
      </div>
      <MemberSelect people={people} ids={ids} onChange={setIds} />
      <div className="dialog-end">
        <button
          className="main-btn w-full"
          disabled={!ids.length}
          onClick={() => save(all ? null : ids)}
        >
          {ids.length}명 적용
        </button>
      </div>
    </Modal>
  )
}
