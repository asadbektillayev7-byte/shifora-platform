import { useMemo, useState } from 'react'
import { useApi } from '../../lib/hooks'
import { useLanguage } from '../../lib/i18n'
import { formatDate } from '../../lib/format'
import { ErrorState, Input, Loading } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { Segmented } from '../../components/kit/Segmented'
import { EmptyState } from '../../components/kit/EmptyState'

type Entry = { id: number; action: string; entity_type: string | null; entity_id: number | null; created_at: string; full_name: string | null; role: string | null; meta: Record<string, unknown> | null }
type Group = 'all' | 'plans' | 'alerts' | 'records' | 'access'

/** Who did what, and when: the clinic's audit trail, read-only. */
export function AuditPage() {
  const { t } = useLanguage()
  const [group, setGroup] = useState<Group>('all')
  const [query, setQuery] = useState('')
  const { data, loading, error, reload } = useApi<{ entries: Entry[] }>('/audit?limit=300')
  const LABEL: Record<string, [string, string, string, Group]> = {
    'care_plan.approve': [t('Reja tasdiqlandi', 'План утверждён'), 'checks', 'teal', 'plans'],
    'care_plan.create_draft': [t('Reja loyihasi yaratildi', 'Создан черновик плана'), 'clipboard', 'amber', 'plans'],
    'patient.register': [t('Bemor ro‘yxatdan o‘tkazildi', 'Пациент зарегистрирован'), 'user', 'teal', 'records'],
    'patient.view': [t('Bemor kartasi ko‘rildi', 'Просмотрена карта пациента'), 'file', 'grey', 'access'],
    'patient.report': [t('Hisobot ko‘rildi', 'Просмотрен отчёт'), 'chart', 'grey', 'access'],
    'alert.view': [t('Ogohlantirish ochildi', 'Открыто оповещение'), 'bell', 'grey', 'alerts'],
    'alert.update': [t('Ogohlantirish holati o‘zgardi', 'Изменён статус оповещения'), 'warning', 'red', 'alerts'],
    'alert.note': [t('Ogohlantirishga qayd', 'Запись к оповещению'), 'message', 'amber', 'alerts'],
    'glucose.create': [t('Glyukoza kiritildi', 'Внесена глюкоза'), 'droplet', 'teal', 'records'],
    'bp.create': [t('Qon bosimi kiritildi', 'Внесено давление'), 'heart', 'teal', 'records'],
    'symptom.create': [t('Holat qayd etildi', 'Отмечено самочувствие'), 'activity', 'teal', 'records'],
    'dose.taken': [t('Doza tasdiqlandi', 'Доза подтверждена'), 'pill', 'teal', 'records'],
    'dose.snoozed': [t('Doza kechiktirildi', 'Доза отложена'), 'clock', 'amber', 'records'],
    'dose.missed': [t('Doza o‘tkazib yuborildi', 'Доза пропущена'), 'pill', 'red', 'records'],
    'question.update': [t('Savolga javob berildi', 'Дан ответ на вопрос'), 'message', 'teal', 'records'],
    'question.note': [t('Savolga qayd', 'Запись к вопросу'), 'message', 'grey', 'records'],
    'auth.login': [t('Tizimga kirish', 'Вход в систему'), 'shield', 'grey', 'access'],
    'auth.logout': [t('Tizimdan chiqish', 'Выход из системы'), 'logout', 'grey', 'access'],
    'caregiver.view_patient': [t('Yaqin kishi ko‘rdi', 'Просмотр близким'), 'users', 'grey', 'access'],
    'caregiver.authorize': [t('Yaqin kishiga ruxsat berildi', 'Доступ близкому выдан'), 'users', 'amber', 'access'],
    'caregiver.update': [t('Yaqin kishi ruxsati o‘zgardi', 'Изменён доступ близкого'), 'users', 'amber', 'access'],
    'caregiver.contact_nurse': [t('Yaqin kishi hamshiraga yozdi', 'Близкий написал медсестре'), 'message', 'amber', 'records'],
    'medication_catalog.create': [t('Dori kutubxonaga qo‘shildi', 'Препарат добавлен в справочник'), 'pill', 'teal', 'plans'],
    'medication_catalog.update': [t('Dori kutubxonada o‘zgardi', 'Препарат изменён в справочнике'), 'pill', 'grey', 'plans'],
    'ai.summary': [t('AI xulosasi so‘raldi', 'Запрошена сводка ИИ'), 'book', 'amber', 'access'],
    'ai.review': [t('AI tavsiyasi ko‘rib chiqildi', 'Рекомендация ИИ рассмотрена'), 'book', 'amber', 'plans'],
    'ai.care_plan_suggestion': [t('AI reja taklifi so‘raldi', 'Запрошено предложение плана от ИИ'), 'book', 'amber', 'plans'],
  }
  const tone: Record<string, string> = { teal: 'bg-teal-soft text-teal', amber: 'bg-amber-soft text-warn', red: 'bg-danger-soft text-danger', grey: 'bg-canvas text-ink-soft' }
  const rows = useMemo(() => (data?.entries ?? []).filter(e => {
    const g = LABEL[e.action]?.[3] ?? 'access'
    const hay = `${e.full_name ?? ''} ${String(e.meta?.patient ?? '')} ${LABEL[e.action]?.[0] ?? e.action}`.toLowerCase()
    return (group === 'all' || g === group) && (!query || hay.includes(query.toLowerCase()))
  }), [data, group, query]) // eslint-disable-line react-hooks/exhaustive-deps
  const byDay = rows.reduce<Record<string, Entry[]>>((acc, e) => { const d = e.created_at.slice(0, 10); (acc[d] ||= []).push(e); return acc }, {})
  const time = (iso: string) => new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z').toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', hour12: false })
  if (error) return <ErrorState message={error} retry={() => void reload()} />
  if (loading || !data) return <Loading />
  return (
    <div className="stack">
      <div className="page-heading"><div><div className="eyebrow">{t('Faqat o‘qish uchun', 'Только чтение')}</div><h1>{t('Audit jurnali', 'Журнал аудита')}</h1><p>{t('Kim, nima qildi va qachon. Yozuvlarni o‘zgartirib yoki o‘chirib bo‘lmaydi.', 'Кто, что и когда сделал. Записи нельзя изменить или удалить.')}</p></div></div>
      <div className="row--between">
        <Input aria-label={t('Jurnaldan qidirish', 'Поиск в журнале')} placeholder={t('Xodim yoki bemor ismi…', 'Имя сотрудника или пациента…')} value={query} onChange={e => setQuery(e.target.value)} style={{ maxWidth: 360 }} />
        <Segmented label={t('Yozuv turi', 'Тип записи')} value={group} onChange={setGroup} options={[
          { value: 'all', label: t('Hammasi', 'Все') }, { value: 'plans', label: t('Rejalar', 'Планы') }, { value: 'alerts', label: t('Ogohlantirishlar', 'Оповещения') },
          { value: 'records', label: t('Qaydlar', 'Записи') }, { value: 'access', label: t('Kirish va ko‘rish', 'Доступ') }]} />
      </div>
      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        {rows.length === 0 ? <EmptyState icon="search" title={t('Yozuv topilmadi', 'Записей не найдено')}>{t('Filtr yoki qidiruvni o‘zgartiring.', 'Измените фильтр или поиск.')}</EmptyState> : Object.entries(byDay).map(([day, list]) => (
          <div key={day}>
            <h2 className="m-0 border-b border-line bg-canvas px-5 py-2 text-xs font-semibold tracking-wide text-ink-faint">{formatDate(day)}</h2>
            <ul className="m-0 list-none p-0">
              {list.map(e => {
                const [label, icon, c] = LABEL[e.action] ?? [e.action, 'file', 'grey']
                return (
                  <li key={e.id} className="flex items-start gap-3 border-b border-line px-5 py-3 last:border-0">
                    <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tone[c]}`}><Icon name={icon} size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <strong className="block text-[15px] text-ink">{label}{e.meta?.patient ? <span className="font-normal text-ink-soft"> · {String(e.meta.patient)}</span> : null}</strong>
                      <span className="text-sm text-ink-faint">{e.full_name ?? t('Tizim', 'Система')}{e.meta?.version ? ` · v${String(e.meta.version)}` : ''}{e.meta?.value ? ` · ${String(e.meta.value)} mg/dL` : ''}</span>
                    </div>
                    <time className="shrink-0 text-sm tabular-nums text-ink-faint" dateTime={e.created_at}>{time(e.created_at)}</time>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}
