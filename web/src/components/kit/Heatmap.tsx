type Day = { date: string; total: number; taken: number; rate: number | null }

/** Days as squares, darker teal for more confirmed doses; days with nothing planned stay blank. */
export function AdherenceHeatmap({ days, t }: { days: Day[]; t: (uz: string, ru: string) => string }) {
  const color = (d: Day) => d.rate == null ? 'transparent' : d.rate >= 100 ? '#17645b' : d.rate >= 75 ? '#3f8f80' : d.rate >= 50 ? '#9cc7b8' : d.rate > 0 ? '#f1cd6d' : '#e4a39b'
  const first = days.length ? new Date(days[0].date + 'T12:00:00').getDay() : 1
  const pad = (first + 6) % 7
  const week = [t('Du', 'Пн'), '', t('Ch', 'Ср'), '', t('Ju', 'Пт'), '', t('Ya', 'Вс')]
  return (
    <figure className="m-0">
      <div className="flex gap-2">
        <div className="grid grid-rows-7 gap-1 pt-px text-[10px] leading-[14px] text-ink-faint" aria-hidden="true">{week.map((w, i) => <span key={i} className="h-[14px]">{w}</span>)}</div>
        <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={t('Dori qabul qilish xaritasi', 'Карта приёма лекарств')}>
          {Array.from({ length: pad }).map((_, i) => <span key={'p' + i} className="h-[14px] w-[14px]" />)}
          {days.map(d => (
            <span key={d.date} title={`${d.date}: ${d.rate == null ? t('reja yo‘q', 'нет плана') : `${d.taken}/${d.total}`}`}
              className="h-[14px] w-[14px] rounded-[3px] ring-1 ring-line ring-inset" style={{ background: color(d) }} />
          ))}
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
        {[['#e4a39b', '0 %'], ['#f1cd6d', '1–49 %'], ['#9cc7b8', '50–74 %'], ['#3f8f80', '75–99 %'], ['#17645b', '100 %']].map(([c, l]) => <span key={l} className="inline-flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-[3px]" style={{ background: c }} />{l}</span>)}
      </figcaption>
    </figure>
  )
}
