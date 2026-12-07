import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useApi } from '../../lib/hooks'
import { useLanguage } from '../../lib/i18n'
import { formatDate, initials } from '../../lib/format'
import { SlideToConfirm } from './SlideToConfirm'
import { EmptyState } from './EmptyState'

type Draft = { id: number; version: number; patient_id: number; first_name: string; last_name: string; start_date: string | null; medication_count: number; monitoring_count: number }

/** Care-plan drafts waiting for a clinician. Nothing becomes active until someone signs it off with a reason. */
export function ApprovalQueue({ onChanged }: { onChanged: () => void }) {
  const { t } = useLanguage()
  const { session } = useAuth()
  const canApprove = ['doctor', 'nurse'].includes(session?.user.role ?? '')
  const { data, reload } = useApi<{ plans: Draft[] }>('/care-plans?status=draft')
  const [picked, setPicked] = useState<number[]>([])
  const [reason, setReason] = useState('')
  const [key, setKey] = useState(0)
  const drafts = data?.plans ?? []
  const all = drafts.length > 0 && picked.length === drafts.length
  const toggle = (id: number) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const approve = async () => {
    let ok = 0
    for (const id of picked) {
      try { await api.post(`/care-plans/${id}/approve`, { change_reason: reason.trim() }); ok++ }
      catch (e) { toast.error(e instanceof Error ? e.message : t('Rejani tasdiqlab bo‘lmadi.', 'Не удалось утвердить план.')) }
    }
    if (ok) toast.success(t(`${ok} ta reja tasdiqlandi va faollashdi.`, `Утверждено и активировано планов: ${ok}.`))
    setPicked([]); setReason(''); setKey(k => k + 1)
    await reload(); onChanged()
    if (!ok) throw new Error('none')
  }
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface" aria-labelledby="queue-h">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id="queue-h" className="m-0 text-lg font-semibold text-ink">{t('Tasdiq kutayotgan rejalar', 'Планы на утверждение')}<span className="ml-2 rounded-full bg-amber-soft px-2.5 py-0.5 align-middle text-sm text-warn">{drafts.length}</span></h2>
          <p className="m-0 mt-1 text-sm text-ink-faint">{t('Loyiha reja tasdiqlanmaguncha bemorga ko‘rinmaydi.', 'Черновик не виден пациенту, пока его не утвердят.')}</p>
        </div>
        {drafts.length > 1 && canApprove ? <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-ink-soft"><input type="checkbox" className="h-[18px] w-[18px] accent-[var(--teal-700)]" checked={all} onChange={() => setPicked(all ? [] : drafts.map(d => d.id))} />{t('Hammasini tanlash', 'Выбрать все')}</label> : null}
      </header>
      {drafts.length === 0 ? <EmptyState icon="checks" title={t('Tasdiq kutayotgan reja yo‘q', 'Нет планов на утверждение')}>{t('Yangi loyiha reja yaratilganda u shu yerda paydo bo‘ladi.', 'Новые черновики планов появятся здесь.')}</EmptyState> : (
        <>
          <ul className="m-0 list-none p-0">
            {drafts.map(d => (
              <li key={d.id} className={`flex items-center gap-3 border-b border-line px-5 py-3 last:border-0 ${picked.includes(d.id) ? 'bg-amber-soft/50' : ''}`}>
                {canApprove ? <input type="checkbox" aria-label={t(`${d.last_name} ${d.first_name} rejasini tanlash`, `Выбрать план: ${d.last_name} ${d.first_name}`)} className="h-[18px] w-[18px] shrink-0 accent-[var(--teal-700)]" checked={picked.includes(d.id)} onChange={() => toggle(d.id)} /> : null}
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-soft text-xs font-bold text-teal">{initials(d.first_name, d.last_name)}</span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-[15px] text-ink">{d.last_name} {d.first_name}</strong>
                  <span className="text-sm text-ink-faint">v{d.version} · {t('dorilar', 'лекарств')}: {d.medication_count} · {t('kuzatuv', 'наблюдение')}: {d.monitoring_count} · {t('boshlanish', 'начало')} {formatDate(d.start_date)}</span>
                </span>
                <Link to={`/shifoxona/bemorlar/${d.patient_id}`} className="shrink-0 text-sm font-semibold text-teal">{t('Rejani ko‘rish', 'Открыть план')}</Link>
              </li>
            ))}
          </ul>
          {canApprove ? (
            <footer className="grid gap-3 border-t border-line bg-canvas px-5 py-4">
              <label className="grid gap-1.5 text-sm font-semibold text-ink-soft">{t('Tasdiqlash sababi (majburiy, tarixda saqlanadi)', 'Основание утверждения (обязательно, сохраняется в истории)')}
                <textarea className="textarea min-h-16 font-normal" value={reason} onChange={e => setReason(e.target.value)} placeholder={t('Masalan: chiqarish xulosasi bilan solishtirildi, dozalar mos.', 'Например: сверено с выписным эпикризом, дозы совпадают.')} />
              </label>
              <SlideToConfirm key={key} disabled={!picked.length || !reason.trim()} onConfirm={approve}
                label={picked.length ? t(`${picked.length} ta rejani tasdiqlash uchun suring`, `Сдвиньте, чтобы утвердить: ${picked.length}`) : t('Avval rejani tanlang', 'Сначала выберите план')}
                doneLabel={t('Tasdiqlandi', 'Утверждено')} />
            </footer>
          ) : <p className="m-0 border-t border-line px-5 py-4 text-sm text-ink-faint">{t('Rejani faqat shifokor yoki hamshira tasdiqlaydi.', 'План утверждает только врач или медсестра.')}</p>}
        </>
      )}
    </section>
  )
}
