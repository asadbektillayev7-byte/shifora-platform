import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

/**
 * Slide the handle to the end to confirm an action that is hard to take back, such as approving a care plan.
 * Keyboard and screen-reader users press Enter or Space on the handle instead.
 */
export function SlideToConfirm({ label, doneLabel, onConfirm, disabled }: {
  label: string; doneLabel: string; onConfirm: () => Promise<void> | void; disabled?: boolean
}) {
  const track = useRef<HTMLDivElement>(null)
  const [x, setX] = useState(0)
  const [drag, setDrag] = useState<{ start: number; base: number } | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const max = () => (track.current ? track.current.clientWidth - 52 : 200)
  const fire = async () => {
    setState('busy'); setX(max())
    try { await onConfirm(); setState('done') } catch { setState('idle'); setX(0) }
  }
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || state !== 'idle') return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ start: e.clientX, base: x })
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => { if (drag) setX(Math.min(max(), Math.max(0, drag.base + e.clientX - drag.start))) }
  const up = () => { if (!drag) return; setDrag(null); if (x >= max() * 0.9) void fire(); else setX(0) }
  const key = (e: KeyboardEvent<HTMLButtonElement>) => { if ((e.key === 'Enter' || e.key === ' ') && state === 'idle' && !disabled) { e.preventDefault(); void fire() } }
  const pct = Math.round((x / Math.max(1, max())) * 100)
  return (
    <div ref={track} className={`relative h-14 w-full max-w-[380px] select-none overflow-hidden rounded-full border border-line-strong bg-canvas ${disabled ? 'opacity-50' : ''}`}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-full bg-teal-soft" style={{ width: x + 52 }} />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-12 text-[15px] font-semibold text-ink-soft">{state === 'done' ? doneLabel : label}</span>
      <button type="button" disabled={disabled || state !== 'idle'}
        aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} role="slider"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className={`absolute top-1 left-1 grid h-12 w-12 cursor-grab touch-none place-items-center rounded-full border-0 text-white shadow-md active:cursor-grabbing ${state === 'done' ? 'bg-teal' : 'bg-[#173f36]'} ${drag ? '' : 'transition-transform duration-300 ease-out'}`}
        style={{ transform: `translateX(${x}px)` }}>
        {state === 'done'
          ? <svg width="20" height="20" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8.5 3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          : state === 'busy' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          : <svg width="20" height="20" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </button>
    </div>
  )
}
