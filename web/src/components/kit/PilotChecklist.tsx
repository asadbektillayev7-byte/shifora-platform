import { Link } from 'react-router-dom'
import { useApi } from '../../lib/hooks'
import { useLanguage } from '../../lib/i18n'
import { ProgressRing } from './ProgressRing'

/** Where a new clinic is in its pilot set-up, worked out from its own data — nothing to tick by hand. */
export function PilotChecklist({ totalPatients }: { totalPatients: number }) {
  const { t } = useLanguage()
  const { data: meds } = useApi<{ medications: unknown[] }>('/medications')
  const { data: plans } = useApi<{ plans: unknown[] }>('/care-plans?status=active')
  const { data: closed } = useApi<{ alerts: unknown[] }>('/alerts?status=closed&limit=1')
  const steps = [
    { done: (meds?.medications.length ?? 0) > 0, label: t('Dori kutubxonasi to‘ldirildi', 'Справочник лекарств заполнен'), to: '/shifoxona/dorilar' },
    { done: totalPatients > 0, label: t('Birinchi bemor ro‘yxatdan o‘tdi', 'Первый пациент зарегистрирован'), to: '/shifoxona/royxat' },
    { done: (plans?.plans.length ?? 0) > 0, label: t('Birinchi reja tasdiqlandi', 'Первый план утверждён'), to: '/shifoxona/rejalar' },
    { done: (closed?.alerts.length ?? 0) > 0, label: t('Birinchi ogohlantirish yopildi', 'Первое оповещение закрыто'), to: '/shifoxona/ogohlantirishlar' },
    { done: totalPatients >= 10, label: t('10 bemor kuzatuvda', '10 пациентов под наблюдением'), to: '/shifoxona/bemorlar' },
  ]
  const done = steps.filter(s => s.done).length
  return (
    <details className="rounded-2xl border border-line bg-surface p-5" open={done < steps.length}>
      <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
        <ProgressRing value={done} max={steps.length} size={58} label={t('Pilot tayyorligi', 'Готовность пилота')} />
        <span className="min-w-0 flex-1"><strong className="block text-[15px] text-ink">{t('Pilot tayyorligi', 'Готовность пилота')}</strong><span className="text-sm text-ink-faint">{done === steps.length ? t('Hamma qadamlar bajarildi', 'Все шаги выполнены') : t(`${steps.length - done} ta qadam qoldi`, `Осталось шагов: ${steps.length - done}`)}</span></span>
      </summary>
      <ol className="m-0 mt-4 grid list-none gap-1 p-0">
        {steps.map(s => (
          <li key={s.label}>
            <Link to={s.to} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm text-ink no-underline hover:bg-canvas">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${s.done ? 'bg-teal text-white' : 'border-2 border-dashed border-line-strong'}`} aria-hidden="true">
                {s.done ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="m3 8.5 3 3 7-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
              </span>
              <span className={s.done ? 'text-ink-soft line-through decoration-line-strong' : 'font-semibold'}>{s.label}</span>
              <span className="sr-only">{s.done ? t('bajarildi', 'выполнено') : t('bajarilmagan', 'не выполнено')}</span>
            </Link>
          </li>
        ))}
      </ol>
    </details>
  )
}
