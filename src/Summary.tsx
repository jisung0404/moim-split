import { useState } from 'react'
import { Check, ChevronDown, Copy, SlidersHorizontal } from 'lucide-react'
import { type Meeting, settle, summaryText, won } from './settlement'
import { Avatar } from './ui'
export function Summary({ m, settings }: { m: Meeting; settings: () => void }) {
  const s = settle(m)
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState('')
  const [expanded, expand] = useState<string[]>([])
  const all = s.people.every((p) => expanded.includes(p.id))
  async function copy() {
    const text = summaryText(m)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setFallback('')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setFallback(text)
    }
  }
  return (
    <div className="summary">
      <div className="sum-banner">
        <div className="relative z-10">
          <h3>총 정산 금액</h3>
          <p>
            {s.total.toLocaleString('ko-KR')}
            <span>원</span>
          </p>
          <div>
            참여자 {m.members.length}명 <b>·</b> 메뉴{' '}
            {m.rounds.reduce((sum, r) => sum + r.items.length, 0)}개
          </div>
        </div>
        <img src="/bill.svg" alt="" />
      </div>
      <div className="sum-panel">
        <div className="flex items-center justify-between gap-2">
          <h2>사람별 정산</h2>
          <button className="text-btn" onClick={settings}>
            <SlidersHorizontal size={17} />
            정산 설정
          </button>
        </div>
        {s.issues.length > 0 ? (
          <div className="warning my-3" role="alert">
            <div>
              {s.issues.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="split-list">
              {s.people.map((p, index) => (
                <details key={p.id} open={expanded.includes(p.id)}>
                  <summary
                    onClick={(e) => {
                      e.preventDefault()
                      expand((ids) =>
                        ids.includes(p.id) ? ids.filter((id) => id !== p.id) : [...ids, p.id],
                      )
                    }}
                  >
                    <Avatar index={index} size={33} />
                    <span className="min-w-0 flex flex-wrap gap-1.5 items-center">
                      {p.name}
                      {p.id === m.manager && <small>총무</small>}
                    </span>
                    <strong className="ml-auto">
                      {p.amount < 0 ? '환급 ' : ''}
                      {won(Math.abs(p.amount))}
                    </strong>
                    <ChevronDown size={16} />
                  </summary>
                  <div className="detail">
                    {p.rounds.length === 0 && <p>참여한 내역이 없어요.</p>}
                    {p.rounds.map((d, j) => (
                      <div key={j}>
                        <p>
                          <b>{d.round}</b>
                          <b>{won(d.amount)}</b>
                        </p>
                        <span>{d.items.join(', ')}</span>
                      </div>
                    ))}
                    {p.base !== p.amount && (
                      <p>
                        단위 조정
                        <b>
                          {p.amount > p.base ? '+' : ''}
                          {won(p.amount - p.base)}
                        </b>
                      </p>
                    )}
                  </div>
                </details>
              ))}
            </div>
            <div className="sum-config">
              <span>
                {won(m.rule.unit)} 단위
                {m.rule.unit !== 1 ? ' ' + (m.rule.method === 'up' ? '올림' : '반올림') : ''}
                {m.rule.toManager ? ' · 자투리는 총무에게' : ''}
              </span>
              <button onClick={() => expand(all ? [] : s.people.map((p) => p.id))}>
                {all ? '모두 접기' : '모두 펼치기'}
              </button>
            </div>
            {s.difference !== 0 && (
              <p className="warning mb-4">
                정산 합계 {won(s.collected)} · 결제액보다 {won(Math.abs(s.difference))}
                {s.difference > 0 ? ' 많아요.' : ' 부족해요.'}
              </p>
            )}
          </>
        )}
        <button
          aria-live="polite"
          className="main-btn w-full"
          onClick={copy}
          disabled={s.total === 0 || !!s.issues.length}
        >
          {copied ? (
            <>
              <Check size={20} />
              복사 완료
            </>
          ) : (
            <>
              <Copy size={18} />
              정산 내역 복사
            </>
          )}
        </button>
        {fallback && (
          <label className="mt-4">
            자동 복사가 차단됐어요. 아래 내용을 길게 눌러 복사하세요.
            <textarea
              className="mt-2"
              readOnly
              rows={7}
              onFocus={(e) => e.target.select()}
              value={fallback}
            />
          </label>
        )}
      </div>
    </div>
  )
}
