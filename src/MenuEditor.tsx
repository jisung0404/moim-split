import { useState } from 'react'
import { Plus, Trash2, X, Check } from 'lucide-react'
import { type Item, type Member, sumItems, won } from './settlement'
import { uid } from './store'
import { NumberBox, Modal, MemberSelect } from './ui'
type Props = {
  initial?: Item
  people: Member[]
  byItem: boolean
  onSave: (items: Item[]) => void
  onClose: () => void
  onDelete?: () => void
}
const empty = (): Item => ({
  id: uid(),
  name: '',
  quantity: 1,
  unitPrice: 0,
  total: 0,
  eaters: null,
})
export function MenuEditor({
  initial,
  people,
  byItem,
  onSave,
  onClose,
  onDelete,
}: Props) {
  const [rows, setRows] = useState([initial ?? empty()])
  const [error, setError] = useState('')
  const [expand, setExpand] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  function update(id: string, patch: Partial<Item>) {
    setError('')
    setRows((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i
        const next = { ...i, ...patch }
        if (patch.quantity !== undefined || patch.unitPrice !== undefined)
          next.total = next.quantity * next.unitPrice
        return next
      }),
    )
  }
  function submit() {
    if (
      !rows.length ||
      rows.some(
        (r) =>
          !r.name.trim() ||
          r.quantity < 1 ||
          r.total > 999999999 ||
          r.unitPrice > 999999999 ||
          r.total <= 0,
      )
    ) {
      setError(
        '메뉴명과 수량을 확인해 주세요. 행 합계는 1원에서 999,999,999원 사이로 입력해 주세요.',
      )
      return
    }
    if (
      byItem &&
      rows.some(
        (r) =>
          !(r.eaters ?? people.map((p) => p.id)).some((id) =>
            people.some((p) => p.id === id),
          ),
      )
    ) {
      setError('메뉴별로 한 명 이상 선택해 주세요.')
      return
    }
    onSave(
      rows.map((r) => ({
        ...r,
        name: r.name.trim(),
        unitPrice: r.unitPrice || Math.round(r.total / r.quantity),
      })),
    )
  }
  const sum = sumItems(rows)
  return (
    <Modal title={initial ? '메뉴 수정' : '메뉴 추가'} onClose={onClose}>
      <div className="space-y-3">
        {rows.map((row, idx) => {
          const ids = row.eaters ?? people.map((p) => p.id)
          const selected = people.filter((p) => ids.includes(p.id))
          const everyone = selected.length === people.length
          return (
            <section className="edit-row" key={row.id}>
              <div className="flex items-center gap-1.5">
                <input
                  aria-label={'메뉴명 ' + (idx + 1)}
                  maxLength={60}
                  value={row.name}
                  placeholder="메뉴명 또는 지출명"
                  onChange={(e) => update(row.id, { name: e.target.value })}
                />
                {!initial && (
                  <button
                    className="icon-btn"
                    aria-label={idx + 1 + '번째 항목 삭제'}
                    onClick={() => setRows(rows.filter((r) => row.id !== r.id))}
                  >
                    <X size={19} />
                  </button>
                )}
              </div>
              <div className="numbers">
                <label>
                  수량
                  <NumberBox
                    label={'수량 ' + (idx + 1)}
                    cap={3}
                    value={row.quantity}
                    onChange={(quantity) => update(row.id, { quantity })}
                  />
                </label>
                <label>
                  단가 (원)
                  <NumberBox
                    label={'단가 ' + (idx + 1)}
                    value={row.unitPrice}
                    onChange={(unitPrice) => update(row.id, { unitPrice })}
                  />
                </label>
                <label>
                  합계 (원)
                  <NumberBox
                    label={'합계 ' + (idx + 1)}
                    value={row.total}
                    onChange={(total) => update(row.id, { total })}
                  />
                </label>
              </div>
              {row.total !== row.quantity * row.unitPrice && (
                <p className="hint mt-2">
                  정산에는 행 합계 {won(row.total)}을 사용해요.
                </p>
              )}
              {byItem && (
                <>
                  <button
                    className="edit-who"
                    aria-expanded={expand === row.id}
                    onClick={() => setExpand(expand === row.id ? '' : row.id)}
                  >
                    <span>
                      {everyone
                        ? '참여자 전원'
                        : selected.map((p) => p.name).join(', ') || '선택 필요'}
                    </span>
                    <b>{expand === row.id ? '접기' : '변경'}</b>
                  </button>
                  {expand === row.id && (
                    <MemberSelect
                      people={people}
                      ids={ids}
                      onChange={(v) =>
                        update(row.id, {
                          eaters: v.length === people.length ? null : v,
                        })
                      }
                    />
                  )}
                </>
              )}
            </section>
          )
        })}
      </div>
      {!initial && (
        <button
          className="dashed-btn mt-3"
          onClick={() => {
            setRows([...rows, empty()])
            setError('')
          }}
        >
          <Plus size={18} />
          항목 추가
        </button>
      )}
      {initial && (
        <button
          className="text-btn danger mt-1"
          onClick={() => (confirmDel ? onDelete?.() : setConfirmDel(true))}
        >
          <Trash2 size={17} />
          {confirmDel ? '한 번 더 눌러 삭제' : '메뉴 삭제'}
        </button>
      )}
      <div className="dialog-end">
        {error && (
          <p className="warning mb-3" role="alert">
            {error}
          </p>
        )}
        <button
          disabled={!rows.length}
          className="main-btn w-full"
          onClick={submit}
        >
          <Check size={19} />
          {initial ? '수정 완료' : rows.length + '개 메뉴 추가 · ' + won(sum)}
        </button>
      </div>
    </Modal>
  )
}
