import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { uz } from '../../lib/uz'
import { useLanguage } from '../../lib/i18n'
import { useApi } from '../../lib/hooks'
import { Button, Card, ErrorState, Input, Loading, Meter, StatusBadge } from '../../components/ui'
import { Segmented } from '../../components/kit/Segmented'
import { EmptyState } from '../../components/kit/EmptyState'
import { Icon } from '../../components/Icon'
import type { PatientListItem, PatientStatus } from '../../lib/types'
import { initials, timeAgo } from '../../lib/format'

type SortKey = 'name' | 'status' | 'adherence' | 'glucose' | 'activity' | 'alerts'

export function PatientListPage() {
  const { t } = useLanguage()
  const FILTERS: { key: PatientStatus | 'all'; label: string }[] = [
    { key: 'all', label: uz.app.all },
    { key: 'urgent', label: uz.status.urgentShort },
    { key: 'attention', label: uz.status.attention },
    { key: 'stable', label: uz.status.stable },
  ]
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<PatientStatus | 'all'>('all')

  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'status', dir: 1 })
  const { data, loading, error, reload } = useApi<{ patients: PatientListItem[] }>(
    `/patients?status=${status}&query=${encodeURIComponent(query)}`,
    [status, query],
  )

  const rows = useMemo(() => {
    const order = ['urgent', 'attention', 'stable']
    const val = (p: PatientListItem): number | string => {
      switch (sort.key) {
        case 'name': return `${p.last_name} ${p.first_name}`
        case 'status': return order.indexOf(p.status)
        case 'adherence': return p.adherence ?? -1
        case 'glucose': return p.last_glucose?.value ?? -1
        case 'activity': return p.last_activity ? new Date(p.last_activity).getTime() : 0
        case 'alerts': return p.open_alerts
      }
    }
    return [...(data?.patients ?? [])].sort((a, b) => {
      const x = val(a), y = val(b)
      return (typeof x === 'string' ? x.localeCompare(String(y)) : x - (y as number)) * sort.dir
    })
  }, [data, sort])
  const head = (key: SortKey, label: string) => {
    const on = sort.key === key
    return <th aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="inline-flex min-h-8 items-center gap-1 border-0 bg-transparent p-0 font-[inherit] text-[inherit] hover:text-ink" onClick={() => setSort(on ? { key, dir: sort.dir === 1 ? -1 : 1 } : { key, dir: key === 'name' || key === 'status' ? 1 : -1 })}>
        {label}<span aria-hidden="true" className={on ? 'text-teal' : 'opacity-30'}>{on && sort.dir === -1 ? '↓' : '↑'}</span>
      </button>
    </th>
  }

  return (
    <div className="stack">
      <div className="row--between">
        <div className="row" style={{ flex: 1, minWidth: 240 }}>
          <Input
            aria-label={uz.patients.searchPlaceholder}
            placeholder={uz.patients.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 380 }}
          />
        </div>
        <Segmented label={t('Holat bo‘yicha saralash', 'Фильтр по состоянию')} value={status} onChange={v => setStatus(v)} options={FILTERS.map(f => ({ value: f.key, label: f.label }))} />
      </div>

      <Card
        title={uz.patients.title}
        subtitle={data ? uz.patients.count(data.patients.length) : undefined}
        action={
          <Button variant="primary" size="sm" onClick={() => navigate('/shifoxona/royxat')}>
            <Icon name="plus" size={18} />{uz.nav.hospital.register}
          </Button>
        }
        flush
      >
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={() => void reload()} />
        ) : !data || data.patients.length === 0 ? (
          <EmptyState icon="search" title={uz.patients.empty} action={query || status !== 'all' ? <Button onClick={() => { setQuery(''); setStatus('all') }}>{t('Filtrlarni tozalash', 'Сбросить фильтры')}</Button> : <Button variant="primary" onClick={() => navigate('/shifoxona/royxat')}>{uz.nav.hospital.register}</Button>}>
            {query || status !== 'all' ? t('Qidiruv yoki holat filtrini o‘zgartirib ko‘ring.', 'Попробуйте изменить поиск или фильтр.') : t('Chiqarilayotgan birinchi bemorni ro‘yxatdan o‘tkazing.', 'Зарегистрируйте первого выписываемого пациента.')}
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {head('name', uz.patients.columns.patient)}
                  <th>{uz.patients.columns.diabetesType}</th>
                  {head('status', uz.patients.columns.status)}
                  {head('adherence', uz.patients.columns.adherence)}
                  {head('glucose', uz.patients.columns.glucose)}
                  {head('activity', uz.patients.columns.lastActivity)}
                  {head('alerts', uz.patients.columns.alert)}
                </tr>
              </thead>
              <tbody>
                {rows.map((patient) => (
                  <tr
                    key={patient.id}
                    onClick={() => navigate(`/shifoxona/bemorlar/${patient.id}`)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') navigate(`/shifoxona/bemorlar/${patient.id}`)
                    }}
                  >
                    <td>
                      <div className="person">
                        <span className="avatar" aria-hidden>
                          {initials(patient.first_name, patient.last_name)}
                        </span>
                        <span>
                          <span className="person__name" style={{ display: 'block' }}>
                            {patient.last_name} {patient.first_name}
                          </span>
                          <span className="person__meta">{patient.phone}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      {patient.diabetes_type
                        ? uz.diabetesType[patient.diabetes_type]
                        : uz.app.notSpecified}
                    </td>
                    <td><StatusBadge status={patient.status} /></td>
                    <td>
                      <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                        <Meter value={patient.adherence} />
                        <span className="strong" style={{ minWidth: 42 }}>
                          {patient.adherence === null ? '—' : `${patient.adherence}%`}
                        </span>
                      </div>
                    </td>
                    <td>
                      {patient.last_glucose ? (
                        <span>
                          <span className="strong">{patient.last_glucose.value}</span>
                          <span className="muted small"> mg/dL</span>
                        </span>
                      ) : (
                        <span className="muted">{uz.patients.noData}</span>
                      )}
                    </td>
                    <td className="small muted">{timeAgo(patient.last_activity)}</td>
                    <td>
                      {patient.open_alerts > 0 ? (
                        <span className={`badge badge--${patient.has_urgent_alert ? 'urgent' : 'attention'}`}>
                          {patient.open_alerts}
                        </span>
                      ) : (
                        <span className="muted small">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
