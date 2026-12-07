import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { uz } from '../lib/uz'
import { useAuth } from '../lib/auth'
import { useNotifications } from '../lib/hooks'
import { Button } from './ui'
import { timeAgo } from '../lib/format'
import { Icon, Brand } from './Icon'
import { LanguageSwitch, useLanguage } from '../lib/i18n'
import { tokenStore } from '../lib/api'
import { isDemoToken } from '../lib/demo'
import { CommandPalette } from './kit/CommandPalette'

interface NavItem { to: string; label: string; icon: string; badge?: number }

function NotificationBell() {
  const [open, setOpen] = useState(false)
  const { t } = useLanguage()
  const { items, unread, markAllRead } = useNotifications(true)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', outside); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', esc) }
  }, [open])
  return <div className="relative" ref={wrap}>
    <Button variant="ghost" className="notification-bell" onClick={() => setOpen(!open)} aria-label={uz.notifications.title} aria-expanded={open} aria-haspopup="dialog">
      <Icon name="bell" />{unread > 0 ? <span className="notification-count">{unread}</span> : null}
    </Button>
    {open ? <div role="dialog" aria-label={uz.notifications.title} className="absolute right-0 top-[calc(100%+10px)] z-[60] w-[min(400px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <strong className="text-[15px]">{uz.notifications.title}{unread ? <span className="ml-2 rounded-full bg-teal px-2 py-0.5 text-xs text-white">{unread}</span> : null}</strong>
        <button type="button" className="min-h-9 cursor-pointer rounded-lg border-0 bg-transparent px-2 text-sm font-semibold text-teal hover:bg-teal-soft disabled:cursor-default disabled:bg-transparent disabled:text-ink-faint" disabled={!unread} onClick={() => void markAllRead()}>{uz.notifications.markAllRead}</button>
      </div>
      <div className="max-h-[min(60vh,440px)] overflow-y-auto">
        {items.length ? items.slice(0, 20).map(item => <article key={item.id} className={`flex gap-3 border-b border-line px-4 py-3 last:border-0 ${item.read_at ? 'opacity-70' : 'bg-amber-soft/40'}`}>
          <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${item.type.includes('alert') ? 'bg-danger-soft text-danger' : 'bg-teal-soft text-teal'}`}><Icon name={item.type.includes('alert') ? 'warning' : 'pill'} size={16} /></span>
          <div className="min-w-0"><strong className="block text-sm">{item.title}</strong><p className="m-0 mt-0.5 text-sm text-ink-soft">{item.body}</p><span className="mt-1 block text-xs text-ink-faint">{timeAgo(item.created_at)}</span></div>
        </article>) : <p className="m-0 px-4 py-10 text-center text-sm text-ink-faint">{uz.notifications.empty}</p>}
      </div>
      <div className="border-t border-line px-4 py-2 text-right"><button type="button" className="min-h-9 cursor-pointer rounded-lg border-0 bg-transparent px-3 text-sm font-semibold text-ink-soft hover:bg-canvas" onClick={() => setOpen(false)}>{t('Yopish', 'Закрыть')}</button></div>
    </div> : null}
  </div>
}

export function DemoBar() {
  const { session, demo } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  if (!isDemoToken(tokenStore.get())) return null
  return <div className="demo-bar">
    <span><span className="demo-dot" /><strong>{t('Namuna klinika', 'Демо-клиника')}</strong><span className="demo-bar__explanation"> · {t('Barcha bemorlar va retseptlar uydirma', 'Все пациенты и назначения вымышлены')}</span></span>
    <label className="demo-role">{t('Ko‘rinish', 'Роль')}
      <select value={session?.user.role} onChange={event => {
        const role = event.target.value
        demo(role === 'patient' ? 'patient' : role === 'caregiver' ? 'caregiver' : 'hospital', role === 'doctor' ? 'doctor' : 'nurse')
        navigate(role === 'patient' ? '/bemor' : role === 'caregiver' ? '/yaqin' : '/shifoxona')
      }} aria-label={t('Namuna rolini tanlash', 'Выбрать демо-роль')}>
        <option value="nurse">{uz.roles.nurse}</option><option value="doctor">{uz.roles.doctor}</option>
        <option value="patient">{uz.roles.patient}</option><option value="caregiver">{t('Yaqin kishi', 'Близкий')}</option>
      </select>
    </label>
  </div>
}

export function SidebarLayout({ items, title, subtitle, actions, children }: {
  items: NavItem[]; title: string; subtitle?: string; actions?: ReactNode; children: ReactNode
}) {
  const { session, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('shifora.sidebar') === 'collapsed' } catch { return false } })
  const toggleCollapsed = () => setCollapsed(c => { const next = !c; try { localStorage.setItem('shifora.sidebar', next ? 'collapsed' : 'open') } catch { /* private mode */ } return next })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(o => !o) }
      if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); toggleCollapsed() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { setMenuOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [menuOpen])
  const roleLabel = session ? uz.roles[session.user.role as keyof typeof uz.roles] : ''
  return <div className={`shell ${collapsed ? 'shell--collapsed' : ''}`}>
    <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={items} />
    {menuOpen ? <button className="sidebar-scrim" aria-label={uz.app.close} onClick={() => setMenuOpen(false)} /> : null}
    <aside id="primary-navigation" className={`sidebar ${menuOpen ? 'sidebar--open' : ''} ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <button type="button" className="sidebar__collapse" onClick={toggleCollapsed} aria-pressed={collapsed} aria-label={collapsed ? t('Menyuni kengaytirish', 'Развернуть меню') : t('Menyuni yig‘ish', 'Свернуть меню')} title="Ctrl/⌘ + B">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" /><path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      <Link className="sidebar__brand" to="/shifoxona" aria-label="Shifora"><Brand /><span className="sidebar__tagline">{t('Birgalikda, yaxshiroq parvarish.', 'Вместе — забота лучше.')}</span></Link>
      <div className="sidebar__section-label">{t('ISH JOYI', 'РАБОЧЕЕ ПРОСТРАНСТВО')}</div>
      <nav className="sidebar__nav" aria-label={t('Asosiy bo‘limlar', 'Главные разделы')}>
        {items.map(item => <NavLink key={item.to} to={item.to} title={collapsed ? item.label : undefined} end={item.to.split('/').length <= 2} className={({ isActive }) => `navlink ${isActive ? 'navlink--active' : ''}`}>
          <Icon name={item.icon} /><span className="navlink__label">{item.label}</span>{item.badge ? <span className="navlink__badge">{item.badge}</span> : null}
        </NavLink>)}
      </nav>
      <div className="sidebar__help"><Icon name="shield" size={20} /><div><strong>{t('Parvarish davom etadi', 'Забота продолжается')}</strong><span>{t('Bemor, yaqin kishi va tibbiy jamoa.', 'Пациент, близкие и медицинская команда.')}</span></div></div>
      <div className="sidebar__user"><span className="avatar">{session?.user.full_name.split(' ').slice(0, 2).map(word => word[0]).join('')}</span><div><strong>{session?.user.full_name}</strong><span>{roleLabel}</span></div><Button variant="ghost" className="icon-button" onClick={async () => { await logout(); navigate('/') }} aria-label={uz.app.logout}><Icon name="logout" size={19} /></Button></div>
    </aside>
    <div className="main">
      <header className="topbar">
        <div className="topbar__identity"><Button className="mobile-menu icon-button" variant="ghost" aria-label={t('Menyuni ochish', 'Открыть меню')} aria-controls="primary-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'} /></Button><div><div className="topbar__title">{title}</div>{subtitle ? <div className="topbar__sub">{subtitle}</div> : null}</div></div>
        <div className="topbar__actions"><button type="button" className="search-trigger" onClick={() => setPaletteOpen(true)} aria-label={t('Qidirish', 'Поиск')}><Icon name="search" size={18} /><span>{t('Bemor yoki bo‘lim…', 'Пациент или раздел…')}</span><kbd>Ctrl K</kbd></button><LanguageSwitch />{actions}<NotificationBell /></div>
      </header>
      <DemoBar />
      <main id="main-content" className="content">{children}</main>
    </div>
  </div>
}

export function PatientLayout({ items, children }: { items: NavItem[]; children: ReactNode }) {
  const { session, logout } = useAuth()
  const location = useLocation()
  const bar = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => { const el = bar.current?.querySelector<HTMLElement>('.tabbar__item--active'); setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null) }
    measure()
    const ro = new ResizeObserver(measure); if (bar.current) ro.observe(bar.current)
    return () => ro.disconnect()
  }, [location.pathname])
  const { t } = useLanguage()
  const navigate = useNavigate()
  const patient = session?.user.role === 'patient'
  return <div className="patient-app">
    <header className="patient-topbar"><Link to={patient ? '/bemor' : '/yaqin'} aria-label="Shifora"><Brand compact /></Link><div className="row"><LanguageSwitch />{patient ? <Link className="profile-link" to="/bemor/profil" aria-label={uz.nav.patient.profile}><Icon name="user" /></Link> : <Button variant="ghost" className="icon-button" onClick={async () => { await logout(); navigate('/') }} aria-label={uz.app.logout}><Icon name="logout" /></Button>}</div></header>
    <DemoBar />
    <main className="patient-main">{children}</main>
    <nav className="tabbar" ref={bar} aria-label={t('Asosiy bo‘limlar', 'Главные разделы')}>
      {pill ? <span className="tabbar__pill" aria-hidden="true" style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} /> : null}
      {items.map(item => <NavLink key={item.to} to={item.to} end={item.to.split('/').length <= 2} className={({ isActive }) => `tabbar__item ${isActive ? 'tabbar__item--active' : ''}`}><Icon name={item.icon} size={23} /><span>{item.label}</span>{item.badge ? <span className="tabbar__dot">{item.badge}</span> : null}</NavLink>)}
    </nav>
  </div>
}
