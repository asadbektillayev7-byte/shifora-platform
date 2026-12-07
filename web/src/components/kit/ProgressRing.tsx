/** Circular progress with the value written in the middle for everyone, including screen readers. */
export function ProgressRing({ value, max = 100, size = 88, label, caption, tone = 'teal' }: {
  value: number; max?: number; size?: number; label: string; caption?: string; tone?: 'teal' | 'amber'
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  const r = 42, c = 2 * Math.PI * r
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${value}/${max}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={tone === 'teal' ? 'var(--teal-700)' : 'var(--yellow)'} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none" />
      </svg>
      <span className="relative text-center" aria-hidden="true" style={{ lineHeight: 1 }}>
        <span className="block font-bold tabular-nums text-ink" style={{ fontSize: Math.round(size * 0.27), lineHeight: 1, letterSpacing: '-0.02em' }}>{value}<span className="font-medium text-ink-faint" style={{ fontSize: Math.round(size * 0.16) }}>/{max}</span></span>
        {caption ? <span className="mt-1 block text-ink-faint" style={{ fontSize: 11 }}>{caption}</span> : null}
      </span>
    </div>
  )
}
