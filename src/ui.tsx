import { useEffect, useRef, type ReactNode } from 'react'
import { X, Check, Coffee, Beer, Utensils, CarFront, ReceiptText } from 'lucide-react'
import type { Member } from './settlement'

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = el.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={el}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      aria-labelledby="dialog-title"
    >
      <div className="dialog-head flex items-center justify-between">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
          <X />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
export function Avatar({ index, size = 34 }: { index: number; size?: number }) {
  const v = (index + 8) % 8
  const bg = ['#ffe8ce', '#ddedff', '#f0e3ff', '#ffe2e6', '#d1f6ea', '#fff4c7', '#dcf0fa', '#eee9dd'][v]
  const fur = ['#fdac65', '#fffef7', '#b29aea', '#fffaf1', '#92dbbf', '#ffd55a', '#91cbf3', '#c89565'][v]
  return (
    <svg aria-hidden className="shrink-0" width={size} height={size} viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="20" fill={bg} />
      <g fill={fur} stroke="#473a38" strokeWidth="1.45" strokeLinejoin="round">
        {v % 4 === 0 && (
          <>
            <circle cx="11" cy="13" r="4.8" />
            <circle cx="29" cy="13" r="4.8" />
          </>
        )}
        {v % 4 === 1 && (
          <>
            <ellipse cx="14" cy="12" rx="3.5" ry="8" transform="rotate(-12 14 12)" />
            <ellipse cx="26" cy="12" rx="3.5" ry="8" transform="rotate(12 26 12)" />
          </>
        )}
        {v % 4 === 3 && <path fill="#785749" d="M15 12C5 7 1 29 10 25L15 12M25 12C35 7 39 29 30 25Z" />}
        <path
          d={
            v % 4 === 2
              ? 'M8 20 9 8 16 13Q20 12 24 13L31 8 32 21Q34 32 20 32Q6 32 8 20Z'
              : 'M8 22C8 7 32 7 32 22C34 35 6 35 8 22Z'
          }
        />
      </g>
      <g fill="#382c27">
        <circle cx="15" cy="21" r="1.35" />
        <circle cx="25" cy="21" r="1.35" />
        <ellipse cx="20" cy="23" rx="1.55" ry="1.15" />
      </g>
      <path
        d="M17 25Q18 27 20 24Q22 27 23 25"
        fill="none"
        stroke="#382c27"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M12 24h1m14 0h1" stroke="#ff9882" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
export function RoundIcon({ title }: { title: string }) {
  const Icon = /술|맥주|주점|호프|와인/.test(title)
    ? Beer
    : /커피|카페|디저트/.test(title)
      ? Coffee
      : /택시|교통|차량/.test(title)
        ? CarFront
        : /식사|점심|저녁|아침|밥|고기/.test(title)
          ? Utensils
          : ReceiptText
  return <Icon size={18} strokeWidth={2} />
}
export function MemberSelect({
  people,
  ids,
  onChange,
}: {
  people: Member[]
  ids: string[]
  onChange: (ids: string[]) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {people.map((p) => {
        const yes = ids.includes(p.id)
        return (
          <button
            type="button"
            className="person-pick"
            aria-pressed={yes}
            key={p.id}
            onClick={() => onChange(yes ? ids.filter((x) => x !== p.id) : [...ids, p.id])}
          >
            <span>{yes && <Check size={14} strokeWidth={3} />}</span>
            {p.name}
          </button>
        )
      })}
    </div>
  )
}
export function NumberBox({
  label,
  value,
  onChange,
  cap = 9,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  cap?: number
}) {
  return (
    <input
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      className="money-input"
      value={value ? value.toLocaleString('ko-KR') : ''}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const raw = e.currentTarget.value.replaceAll(',', '')
        if (/^\d*$/.test(raw) && raw.length <= cap) onChange(Number(raw))
      }}
    />
  )
}
