import { useRef } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

/** Six separate digit boxes that behave like one field: typing moves forward, Backspace moves back, paste fills all. */
export function OtpField({ value, onChange, length = 6, label, invalid }: { value: string; onChange: (v: string) => void; length?: number; label: string; invalid?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const set = (i: number, d: string) => {
    const chars = value.padEnd(length, ' ').split('')
    chars[i] = d || ' '
    onChange(chars.join('').replace(/\s+$/, ''))
  }
  const key = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) { refs.current[i - 1]?.focus(); set(i - 1, '') }
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
    if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus()
  }
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!digits) return
    e.preventDefault(); onChange(digits); refs.current[Math.min(digits.length, length - 1)]?.focus()
  }
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {Array.from({ length }).map((_, i) => (
        <input key={i} ref={el => { refs.current[i] = el }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1}
          aria-label={`${label} ${i + 1}`} value={value[i]?.trim() ?? ''} aria-invalid={invalid || undefined}
          onChange={e => { const d = e.target.value.replace(/\D/g, '').slice(-1); set(i, d); if (d && i < length - 1) refs.current[i + 1]?.focus() }}
          onKeyDown={e => key(i, e)} onPaste={paste} onFocus={e => e.target.select()}
          className={`h-14 w-12 rounded-xl border bg-surface text-center text-2xl font-semibold tabular-nums text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal-soft ${invalid ? 'border-danger' : 'border-line-strong'}`} />
      ))}
    </div>
  )
}
