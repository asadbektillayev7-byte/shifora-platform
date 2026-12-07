import type { ReactNode } from 'react'
import { Icon } from '../Icon'

/** A calm placeholder for an empty list: what is missing, why that is fine, and what to do next. */
export function EmptyState({ icon = 'checks', title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="relative mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-teal-soft text-teal">
        <span aria-hidden="true" className="absolute -inset-2 rounded-3xl border border-dashed border-line-strong" />
        <Icon name={icon} size={28} />
      </span>
      <h3 className="m-0 text-lg font-semibold text-ink">{title}</h3>
      {children ? <p className="mt-2 max-w-sm text-[15px] text-ink-soft">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
