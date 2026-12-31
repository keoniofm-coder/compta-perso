import { useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronRight,
  CloudOff,
  Eye,
  EyeOff,
  Loader2,
  Menu,
  Moon,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Split,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useData, useSettings } from '../lib/store'
import { navigate, openModal, useUI } from '../lib/ui'
import { cx, IconButton, Modal, ToneContext } from './ui'
import { CommandPalette } from './CommandPalette'
import { NAV, NAV_GROUPS, isActive, navFor } from './nav'
import { Dashboard } from '../pages/Dashboard'
import { Accounts } from '../pages/Accounts'
import { AccountDetail } from '../pages/AccountDetail'
import { Courant } from '../pages/Courant'
import { Trades } from '../pages/Trades'
import { Movements } from '../pages/Movements'
import { Recurrings } from '../pages/Recurrings'
import { Investments } from '../pages/Investments'
import { Patrimoine } from '../pages/Patrimoine'
import { Business } from '../pages/Business'
import { SettingsPage } from '../pages/Settings'

export { NAV }

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function SyncBadge({ compact }: { compact?: boolean }) {
  const sync = useData((s) => s.sync)
  const pending = useData((s) => s.pending)
  const userId = useData((s) => s.userId)
  if (userId === 'local')
    return (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-amber-600 dark:text-amber-400">
        <span className="size-1.5 rounded-full bg-current" />
        {!compact && 'Mode local'}
      </span>
    )
  const map = {
    idle: { icon: Check, text: 'Synchronisé', cls: 'text-emerald-600 dark:text-emerald-400' },
    synced: { icon: Check, text: 'Synchronisé', cls: 'text-emerald-600 dark:text-emerald-400' },
    syncing: { icon: Loader2, text: 'Synchronisation…', cls: 'text-ink-2' },
    offline: { icon: CloudOff, text: `Hors ligne${pending ? ` · ${pending} en attente` : ''}`, cls: 'text-amber-600 dark:text-amber-400' },
    error: { icon: CloudOff, text: `Non synchronisé${pending ? ` · ${pending}` : ''}`, cls: 'text-rose-600 dark:text-rose-400' },
  }[sync]
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[11.5px] font-semibold', map.cls)} title={map.text}>
      <map.icon className={cx('size-3.5', sync === 'syncing' && 'animate-spin')} strokeWidth={2.5} />
      {!compact && map.text}
    </span>
  )
}

/** Bascule clair/sombre avec un cercle qui s'ouvre depuis le bouton. */
function useThemeSwitch() {
  const isDark = useUI((s) => s.isDark)
  const setTheme = useUI((s) => s.setTheme)
  return {
    isDark,
    toggle: (e?: MouseEvent) => {
      const next = isDark ? 'light' : 'dark'
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!doc.startViewTransition || reduce || !e) return setTheme(next)
      const x = e.clientX
      const y = e.clientY
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
      const t = doc.startViewTransition(() => flushSync(() => setTheme(next)))
      t.ready
        .then(() =>
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
            { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
          ),
        )
        .catch(() => {})
    },
  }
}

function ThemeToggle() {
  const { isDark, toggle } = useThemeSwitch()
  return <IconButton icon={isDark ? Sun : Moon} label={isDark ? 'Thème clair' : 'Thème sombre'} onClick={toggle} />
}

function PrivacyToggle() {
  const privacy = useUI((s) => s.privacy)
  const setPrivacy = useUI((s) => s.setPrivacy)
  return <IconButton icon={privacy ? EyeOff : Eye} label={privacy ? 'Afficher les montants' : 'Masquer les montants'} onClick={() => setPrivacy(!privacy)} />
}

function QuickActions({ onClose }: { onClose: () => void }) {
  const accounts = useData((s) => s.db.accounts)
  const active = Object.values(accounts).filter((a) => !a.archived)
  const firstAccount = active.find((a) => a.type === 'courant') ?? active.sort((x, y) => (x.order ?? 0) - (y.order ?? 0))[0]
  const go = (fn: () => void) => {
    onClose()
    setTimeout(fn, 10)
  }
  const items: { label: string; sub: string; icon: LucideIcon; color: string; fn: () => void }[] = [
    { label: 'Entrée', sub: 'Salaire, client, vente…', icon: ArrowDownLeft, color: '#10b981', fn: () => openModal({ type: 'tx', kind: 'income' }) },
    { label: 'Sortie', sub: 'Loyer, charge, gros achat…', icon: ArrowUpRight, color: '#f43f5e', fn: () => openModal({ type: 'tx', kind: 'expense' }) },
    { label: 'Virement', sub: "D'un compte à l'autre", icon: ArrowRightLeft, color: '#6366f1', fn: () => openModal({ type: 'tx', kind: 'transfer' }) },
    { label: 'Répartir', sub: 'Ventiler une rentrée', icon: Split, color: '#8b5cf6', fn: () => openModal({ type: 'split' }) },
  ]
  if (firstAccount) items.push({ label: 'Mettre à jour un solde', sub: 'Il me reste…', icon: RefreshCw, color: '#0ea5e9', fn: () => openModal({ type: 'checkpoint', accountId: firstAccount.id }) })
  items.push({ label: 'Achat / vente', sub: 'Crypto, action, ETF…', icon: Receipt, color: '#14b8a6', fn: () => openModal({ type: 'trade' }) })
  items.push({ label: 'Valider les fixes', sub: 'Échéancier du mois', icon: CalendarClock, color: '#f59e0b', fn: () => navigate('/fixes') })
  return (
    <Modal title="Ajouter" subtitle="Qu'est-ce qui s'est passé ?" onClose={onClose} size="sm">
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((it, i) => (
          <button
            key={it.label}
            type="button"
            onClick={() => go(it.fn)}
            style={{ animationDelay: `${i * 30}ms` }}
            className={cx(
              'group anim-fade-up rounded-2xl border border-line bg-surface-2 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface hover:shadow-[var(--shadow-card)] active:scale-[0.98]',
              i === items.length - 1 && items.length % 2 === 1 && 'col-span-2',
            )}
          >
            <span
              className="inline-flex size-10 rounded-xl items-center justify-center mb-2.5 transition-transform group-hover:scale-110"
              style={{ background: `${it.color}1f`, color: it.color }}
            >
              <it.icon className="size-5" strokeWidth={2.2} />
            </span>
            <div className="font-semibold text-[14px] text-ink">{it.label}</div>
            <div className="text-xs text-muted mt-0.5">{it.sub}</div>
          </button>
        ))}
      </div>
    </Modal>
  )
}

function MobileMenu({ route, onClose, onSearch }: { route: string; onClose: () => void; onSearch: () => void }) {
  const { isDark, toggle } = useThemeSwitch()
  const privacy = useUI((s) => s.privacy)
  const setPrivacy = useUI((s) => s.setPrivacy)
  const go = (path: string) => {
    onClose()
    navigate(path)
  }
  return (
    <Modal title="Menu" onClose={onClose} size="sm">
      <button
        type="button"
        onClick={() => {
          onClose()
          setTimeout(onSearch, 30)
        }}
        className="w-full h-11 mb-4 rounded-xl bg-surface-2 border border-line-strong px-3.5 flex items-center gap-2.5 text-[14px] text-muted"
      >
        <Search className="size-4" /> Rechercher un compte, une action…
      </button>
      <div className="space-y-4">
        {[...NAV_GROUPS, { id: 'settings' as const, label: null }].map((g) => {
          const items = NAV.filter((n) => n.group === g.id)
          return (
            <div key={g.id}>
              {g.label && <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted mb-1.5 px-1">{g.label}</div>}
              <div className="rounded-2xl border border-line bg-surface-2 overflow-hidden divide-y divide-line">
                {items.map((n) => {
                  const on = isActive(route, n.path)
                  return (
                    <button
                      key={n.path}
                      type="button"
                      onClick={() => go(n.path)}
                      className={cx('w-full flex items-center gap-3 px-3.5 h-[56px] text-left transition-colors active:bg-surface-3', on && 'bg-surface')}
                    >
                      <span
                        className="inline-flex size-9 rounded-[11px] items-center justify-center shrink-0"
                        style={on ? { background: n.color, color: '#fff', boxShadow: `0 6px 14px -6px ${n.color}` } : { background: `${n.color}1f`, color: n.color }}
                      >
                        <n.icon className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-semibold text-ink leading-tight">{n.label}</span>
                        <span className="block text-[12px] text-muted truncate">{n.hint}</span>
                      </span>
                      {on ? <span className="size-2 rounded-full bg-brand" /> : <ChevronRight className="size-4 text-muted" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={(e) => toggle(e)} className="h-11 rounded-xl border border-line bg-surface-2 inline-flex items-center justify-center gap-2 text-[13px] font-semibold text-ink">
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />} {isDark ? 'Thème clair' : 'Thème sombre'}
          </button>
          <button type="button" onClick={() => setPrivacy(!privacy)} className="h-11 rounded-xl border border-line bg-surface-2 inline-flex items-center justify-center gap-2 text-[13px] font-semibold text-ink">
            {privacy ? <Eye className="size-4" /> : <EyeOff className="size-4" />} {privacy ? 'Afficher' : 'Masquer'} les montants
          </button>
        </div>
      </div>
    </Modal>
  )
}

function Page({ route }: { route: string }) {
  if (route.startsWith('/comptes/')) return <AccountDetail id={route.split('/')[2]} />
  switch (route) {
    case '/comptes':
      return <Accounts />
    case '/courant':
      return <Courant />
    case '/mouvements':
      return <Movements />
    case '/fixes':
      return <Recurrings />
    case '/placements':
      return <Investments />
    case '/achats':
      return <Trades />
    case '/patrimoine':
      return <Patrimoine />
    case '/agence':
      return <Business />
    case '/reglages':
      return <SettingsPage />
    default:
      return <Dashboard />
  }
}

function Logo({ className }: { className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className={cx('rounded-[11px] shadow-[0_6px_18px_-6px_rgba(124,92,255,0.6)]', className)} />
}

export function Layout({ route, email }: { route: string; email: string }) {
  const settings = useSettings()
  const [quick, setQuick] = useState(false)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const name = settings.displayName || email.split('@')[0]
  const current = navFor(route)

  // Ctrl/⌘ K : recherche · N : nouveau mouvement
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea, select, [contenteditable]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((s) => !s)
      } else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === '/' && !useUI.getState().modals.length) {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <ToneContext.Provider value={current.color}>
      <div className="min-h-dvh lg:pl-[260px]">
        {/* Barre latérale (ordinateur) */}
        <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[260px] flex-col border-r border-line bg-surface/60 backdrop-blur-xl z-30">
          <div className="flex items-center gap-3 px-5 h-[72px]">
            <Logo className="size-10" />
            <div>
              <div className="font-display font-bold text-[20px] tracking-tight text-ink leading-none">Trezo</div>
              <div className="text-[11.5px] text-muted mt-1">Compta & patrimoine</div>
            </div>
          </div>
          <div className="px-4 pt-1">
            <button
              type="button"
              onClick={() => setQuick(true)}
              className="group w-full h-11 rounded-xl bg-brand text-white dark:text-[#0d0a24] font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-10px_var(--brand)] hover:brightness-110 active:scale-[0.98] transition"
            >
              <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.6} /> Nouveau mouvement
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
            {NAV_GROUPS.map((g) => (
              <div key={g.id}>
                {g.label && <div className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted/80">{g.label}</div>}
                <div className="space-y-0.5">
                  {NAV.filter((n) => n.group === g.id).map((n) => (
                    <NavLink key={n.path} item={n} active={isActive(route, n.path)} />
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="p-3 space-y-1 border-t border-line">
            <NavLink item={NAV[NAV.length - 1]} active={isActive(route, '/reglages')} />
            <div className="flex items-center gap-3 rounded-xl px-2.5 py-2">
              <span className="size-9 rounded-full text-white font-display font-bold flex items-center justify-center text-[15px] uppercase shrink-0 bg-[conic-gradient(from_200deg,#7c5cff,#22d3ee,#f472b6,#7c5cff)] ring-2 ring-surface shadow">
                {name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-ink truncate">{name}</div>
                <SyncBadge />
              </div>
            </div>
          </div>
        </aside>

        {/* En-tête */}
        <header className="sticky top-0 z-20 bg-page/75 backdrop-blur-xl border-b border-line lg:border-transparent safe-top">
          <div className="flex items-center gap-2 h-14 lg:h-16 px-4 sm:px-6 lg:px-10 max-w-[1400px] mx-auto">
            <Logo className="size-8 lg:hidden" />
            <div className="min-w-0 flex-1 lg:hidden pl-1">
              <div className="font-sans font-semibold tracking-tight text-[16px] text-ink truncate leading-tight">{current.label}</div>
              <SyncBadge />
            </div>
            <button
              type="button"
              onClick={() => setSearch(true)}
              className="hidden lg:flex items-center gap-2.5 h-10 w-[340px] rounded-xl border border-line-strong bg-surface/80 px-3.5 text-[13.5px] text-muted hover:border-ink/20 hover:text-ink-2 transition shadow-[0_1px_2px_rgba(16,22,40,0.04)]"
            >
              <Search className="size-4" />
              Rechercher un compte, une action…
              <kbd className="ml-auto inline-flex h-6 items-center rounded-md border border-line-strong bg-surface-2 px-1.5 font-sans text-[11px] font-semibold">{isMac ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            <div className="hidden lg:block flex-1" />
            <IconButton icon={Search} label="Rechercher" className="lg:hidden" onClick={() => setSearch(true)} />
            <PrivacyToggle />
            <ThemeToggle />
          </div>
        </header>

        <main className="px-4 sm:px-6 lg:px-10 pt-5 lg:pt-3 pb-36 lg:pb-16 max-w-[1400px] mx-auto">
          <div key={route} className="page-enter">
            <Page route={route} />
          </div>
        </main>

        {/* Navigation mobile : barre flottante */}
        <nav className="lg:hidden fixed z-30 inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-5 items-center h-[66px] rounded-[24px] bg-surface/85 backdrop-blur-xl border border-line shadow-[var(--shadow-pop)] px-1.5">
            <MobileTab item={NAV[0]} active={route === '/'} />
            <MobileTab item={NAV[2]} active={isActive(route, '/courant')} />
            <div className="flex justify-center">
              <button
                type="button"
                aria-label="Ajouter"
                onClick={() => setQuick(true)}
                className="size-[52px] rounded-[18px] bg-brand text-white dark:text-[#0d0a24] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_24px_-8px_var(--brand)] flex items-center justify-center active:scale-90 transition"
              >
                <Plus className="size-7" strokeWidth={2.4} />
              </button>
            </div>
            <MobileTab item={NAV[3]} active={isActive(route, '/mouvements')} />
            <button type="button" onClick={() => setMenu(true)} className="flex flex-col items-center gap-1 text-[10.5px] font-semibold text-muted active:scale-95 transition">
              <span className={cx('inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors', !['/', '/courant', '/mouvements'].includes(route) && 'bg-brand-soft text-brand-ink')}>
                <Menu className="size-[21px]" strokeWidth={2} />
              </span>
              <span className={cx(!['/', '/courant', '/mouvements'].includes(route) && 'text-brand-ink')}>Menu</span>
            </button>
          </div>
        </nav>

        {quick && <QuickActions onClose={() => setQuick(false)} />}
        {menu && <MobileMenu route={route} onClose={() => setMenu(false)} onSearch={() => setSearch(true)} />}
        {search && <CommandPalette onClose={() => setSearch(false)} />}
      </div>
    </ToneContext.Provider>
  )
}

function NavLink({ item: n, active }: { item: (typeof NAV)[number]; active: boolean }) {
  return (
    <a
      href={`#${n.path}`}
      className={cx(
        'group relative flex items-center gap-3 rounded-xl px-2.5 h-10 text-[14px] font-medium transition-all',
        active ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(16,22,40,0.06),0_6px_16px_-10px_rgba(16,22,40,0.25)] ring-1 ring-line' : 'text-ink-2 hover:text-ink hover:bg-surface-3/70',
      )}
    >
      <span
        className={cx('inline-flex size-7 rounded-lg items-center justify-center transition-all duration-300', !active && 'group-hover:scale-110')}
        style={active ? { background: n.color, color: '#fff', boxShadow: `0 6px 14px -6px ${n.color}` } : { color: n.color }}
      >
        <n.icon className="size-[17px]" strokeWidth={2.1} />
      </span>
      {n.label}
    </a>
  )
}

function MobileTab({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  return (
    <button
      type="button"
      onClick={() => navigate(item.path)}
      className={cx('flex flex-col items-center gap-1 text-[10.5px] font-semibold transition-colors active:scale-95', active ? 'text-brand-ink' : 'text-muted')}
    >
      <span className={cx('inline-flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300', active && 'bg-brand-soft')}>
        <item.icon className="size-[21px]" strokeWidth={active ? 2.3 : 1.9} />
      </span>
      {item.short}
    </button>
  )
}
