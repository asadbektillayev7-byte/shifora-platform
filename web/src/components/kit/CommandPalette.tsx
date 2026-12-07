import { useEffect, useState } from 'react'
import { Command } from 'cmdk'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useLanguage } from '../../lib/i18n'
import type { PatientListItem } from '../../lib/types'
import { Icon } from '../Icon'

type NavItem = { to: string; label: string; icon: string }

/** Ctrl+K / ⌘K: find a patient by name or phone, jump to a section, or start a registration. */
export function CommandPalette({ open, onOpenChange, items }: { open: boolean; onOpenChange: (v: boolean) => void; items: NavItem[] }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [patients, setPatients] = useState<PatientListItem[] | null>(null)
  useEffect(() => {
    if (!open || patients) return
    api.get<{ patients: PatientListItem[] }>('/patients').then(r => setPatients(r.patients)).catch(() => setPatients([]))
  }, [open, patients])
  const go = (to: string) => { onOpenChange(false); navigate(to) }
  const item = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] text-ink data-[selected=true]:bg-amber-soft'
  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} label={t('Buyruqlar va qidiruv', 'Команды и поиск')}
      overlayClassName="fixed inset-0 z-[90] bg-[#173f36]/30 backdrop-blur-[2px]"
      contentClassName="fixed left-1/2 top-[12vh] z-[91] w-[min(640px,92vw)] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Icon name="search" size={20} />
        <Command.Input autoFocus placeholder={t('Bemor ismi, telefon yoki bo‘lim…', 'Имя пациента, телефон или раздел…')}
          className="h-14 w-full border-0 bg-transparent text-base text-ink outline-none placeholder:text-ink-faint focus-visible:outline-none" />
        <kbd className="rounded-md border border-line px-1.5 py-0.5 text-xs text-ink-faint">Esc</kbd>
      </div>
      <Command.List className="max-h-[min(60vh,460px)] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-ink-faint">{t('Hech narsa topilmadi.', 'Ничего не найдено.')}</Command.Empty>
        <Command.Group heading={t('Amallar', 'Действия')} className="text-xs text-ink-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
          <Command.Item className={item} onSelect={() => go('/shifoxona/royxat')}><Icon name="plus" size={18} />{t('Yangi bemorni ro‘yxatdan o‘tkazish', 'Зарегистрировать пациента')}</Command.Item>
          <Command.Item className={item} onSelect={() => go('/shifoxona/ogohlantirishlar')}><Icon name="warning" size={18} />{t('Ochiq ogohlantirishlar', 'Открытые оповещения')}</Command.Item>
        </Command.Group>
        <Command.Group heading={t('Bo‘limlar', 'Разделы')} className="text-xs text-ink-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
          {items.map(i => <Command.Item key={i.to} value={`nav ${i.label}`} className={item} onSelect={() => go(i.to)}><Icon name={i.icon} size={18} />{i.label}</Command.Item>)}
        </Command.Group>
        <Command.Group heading={t('Bemorlar', 'Пациенты')} className="text-xs text-ink-faint [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
          {patients === null ? <Command.Loading><div className="px-3 py-3 text-sm text-ink-faint">{t('Yuklanmoqda…', 'Загрузка…')}</div></Command.Loading> : null}
          {(patients ?? []).map(p => (
            <Command.Item key={p.id} value={`patient ${p.last_name} ${p.first_name} ${p.phone}`} className={item} onSelect={() => go(`/shifoxona/bemorlar/${p.id}`)}>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-soft text-xs font-bold text-teal">{p.first_name[0]}{p.last_name[0]}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{p.last_name} {p.first_name}</span><span className="block text-xs text-ink-faint">{p.phone}</span></span>
              {p.status !== 'stable' ? <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.status === 'urgent' ? 'bg-danger-soft text-danger' : 'bg-amber-soft text-warn'}`}>{p.status === 'urgent' ? t('Shoshilinch', 'Срочно') : t('E’tibor', 'Внимание')}</span> : null}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  )
}
