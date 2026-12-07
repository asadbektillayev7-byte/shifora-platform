export type TimelineEvent = { at: string; title: string; detail?: string | null; tone?: 'new' | 'work' | 'done' | 'note' }

const DOT: Record<string, string> = { new: 'bg-danger', work: 'bg-amber', done: 'bg-teal', note: 'bg-line-strong' }

/** What happened to an alert, oldest first: raised, picked up, notes, closed. */
export function StatusTimeline({ events, format }: { events: TimelineEvent[]; format: (iso: string) => string }) {
  return (
    <ol className="relative m-0 list-none border-l border-line p-0 pl-6">
      {events.map((e, i) => (
        <li key={i} className="relative pb-5 last:pb-0">
          <span className={`absolute top-1.5 -left-[31px] h-3 w-3 rounded-full ring-4 ring-surface ${DOT[e.tone ?? 'note']}`} aria-hidden="true" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <strong className="text-[15px] text-ink">{e.title}</strong>
            <time className="text-xs tabular-nums text-ink-faint" dateTime={e.at}>{format(e.at)}</time>
          </div>
          {e.detail ? <p className="mt-1 text-sm text-ink-soft">{e.detail}</p> : null}
        </li>
      ))}
    </ol>
  )
}
