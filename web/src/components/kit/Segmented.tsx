import { useLayoutEffect, useRef, useState } from 'react'

type Option<T extends string> = { value: T; label: string; count?: number }

/** Pill switch built as a radio group; the active pill slides between options. */
export function Segmented<T extends string>({ options, value, onChange, label, size = 'md' }: {
  options: Option<T>[]; value: T; onChange: (value: T) => void; label: string; size?: 'sm' | 'md'
}) {
  const root = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const el = root.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`)
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth })
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (root.current) ro.observe(root.current)
    return () => ro.disconnect()
  }, [value, options.length])
  const move = (dir: number) => {
    const i = options.findIndex(o => o.value === value)
    const next = options[(i + dir + options.length) % options.length]
    onChange(next.value)
    root.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus()
  }
  return (
    <div ref={root} role="radiogroup" aria-label={label} className="relative inline-flex max-w-full flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
      {pill ? <span aria-hidden="true" className="absolute top-1 bottom-1 rounded-full bg-amber-soft ring-1 ring-amber transition-[transform,width] duration-300 ease-out motion-reduce:transition-none" style={{ left: 0, width: pill.w, transform: `translateX(${pill.x}px)` }} /> : null}
      {options.map(o => {
        const on = o.value === value
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} data-value={o.value}
            onClick={() => onChange(o.value)}
            onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(1) } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(-1) } }}
            className={`relative z-[1] inline-flex items-center gap-2 rounded-full border-0 bg-transparent font-semibold whitespace-nowrap transition-colors ${size === 'sm' ? 'min-h-9 px-3 text-sm' : 'min-h-10 px-4 text-[15px]'} ${on ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}>
            {o.label}
            {o.count != null ? <span className="rounded-full bg-canvas px-2 py-px text-xs tabular-nums text-ink-soft">{o.count}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
