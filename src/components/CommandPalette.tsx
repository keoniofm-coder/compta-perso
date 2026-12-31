import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  CalendarClock,
  CandlestickChart,
  CornerDownLeft,
  Eye,
  EyeOff,
  Gem,
  Landmark,
  Moon,
  Receipt,
  RefreshCw,
  Search,
  Split,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useDerived } from '../lib/calc'
import { formatMoney } from '../lib/currency'
import { ACCOUNT_TYPES, categoryMeta } from '../lib/meta'
import { navigate, openModal, useUI } from '../lib/ui'
import { useAccountColor } from './common'
import { NAV } from './nav'
import { cx } from './ui'

interface Item {
  id: string
  group: string
  label: string
  sub?: string
  keywords?: string
  icon: LucideIcon
  color: string
  right?: string
  run: () => void
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const d = useDerived()
  const color = useAccountColor()
  const privacy = useUI((s) => s.privacy)
  const isDark = useUI((s) => s.isDark)
  const setTheme = useUI((s) => s.setTheme)
  const setPrivacy = useUI((s) => s.setPrivacy)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const list = useRef<HTMLDivElement>(null)

  const items = useMemo<Item[]>(() => {
    const out: Item[] = []
    const firstAccount = d.accounts.find((s) => !s.account.archived && s.account.type === 'courant') ?? d.accounts.find((s) => !s.account.archived)
    const act = (id: string, label: string, sub: string, icon: LucideIcon, c: string, run: () => void, keywords = '') =>
      out.push({ id: `a:${id}`, group: 'Actions', label, sub, icon, color: c, run, keywords })
    act('in', 'Nouvelle entrée', 'Salaire, client, vente…', ArrowDownLeft, '#10b981', () => openModal({ type: 'tx', kind: 'income' }), 'revenu ajouter')
    act('out', 'Nouvelle sortie', 'Loyer, charge, gros achat…', ArrowUpRight, '#f43f5e', () => openModal({ type: 'tx', kind: 'expense' }), 'depense ajouter')
    act('tr', 'Virement', "D'un compte à l'autre", ArrowRightLeft, '#6366f1', () => openModal({ type: 'tx', kind: 'transfer' }), 'transfert')
    act('split', 'Répartir une rentrée', 'Ventiler un salaire, une facture…', Split, '#8b5cf6', () => openModal({ type: 'split' }))
    if (firstAccount) act('cp', 'Mettre à jour un solde', 'Il me reste…', RefreshCw, '#0ea5e9', () => openModal({ type: 'checkpoint', accountId: firstAccount.account.id }), 'courant reste')
    act('acc', 'Nouveau compte', 'Banque, livret, crypto, pro…', Landmark, '#2a78d6', () => openModal({ type: 'account' }))
    act('rec', 'Nouveau flux fixe', 'Salaire, abonnement, loyer…', CalendarClock, '#f59e0b', () => openModal({ type: 'recurring' }), 'abonnement prelevement')
    act('hold', 'Nouveau placement', 'Action, ETF, crypto, assurance-vie…', CandlestickChart, '#8b5cf6', () => openModal({ type: 'holding' }), 'bourse')
    act('trade', 'Noter un achat ou une vente', 'Prix d’entrée, quantité, frais', Receipt, '#14b8a6', () => openModal({ type: 'trade' }), 'trade crypto action')
    act('asset', 'Nouveau bien', 'Voiture, matériel, immobilier…', Gem, '#ec4899', () => openModal({ type: 'asset' }))
    act('theme', isDark ? 'Passer en thème clair' : 'Passer en thème sombre', 'Apparence', isDark ? Sun : Moon, '#64748b', () => setTheme(isDark ? 'light' : 'dark'), 'dark light nuit')
    act('privacy', privacy ? 'Afficher les montants' : 'Masquer les montants', 'Mode discret', privacy ? Eye : EyeOff, '#64748b', () => setPrivacy(!privacy), 'cacher flou')

    for (const n of NAV) out.push({ id: `p:${n.path}`, group: 'Pages', label: n.label, sub: n.hint, icon: n.icon, color: n.color, run: () => navigate(n.path) })

    for (const s of d.accounts) {
      if (s.account.archived) continue
      const meta = ACCOUNT_TYPES[s.account.type]
      out.push({
        id: `c:${s.account.id}`,
        group: 'Comptes',
        label: s.account.name,
        sub: [meta.label, s.account.institution].filter(Boolean).join(' · '),
        keywords: s.account.institution ?? '',
        icon: meta.icon,
        color: color(s.account),
        right: formatMoney(s.total, s.account.currency, { compact: true }),
        run: () => navigate(`/comptes/${s.account.id}`),
      })
    }
    for (const h of d.holdings) {
      if (h.holding.archived) continue
      out.push({
        id: `h:${h.holding.id}`,
        group: 'Placements',
        label: h.holding.name,
        sub: [h.holding.symbol, d.db.accounts[h.holding.accountId]?.name].filter(Boolean).join(' · '),
        keywords: h.holding.symbol ?? '',
        icon: CandlestickChart,
        color: '#8b5cf6',
        right: formatMoney(h.value, h.holding.currency, { compact: true }),
        run: () => openModal({ type: 'holding', id: h.holding.id }),
      })
    }
    for (const r of Object.values(d.db.recurrings)) {
      const m = categoryMeta(r.category)
      out.push({
        id: `r:${r.id}`,
        group: 'Fixes',
        label: r.label,
        sub: `${r.kind === 'income' ? 'Revenu' : r.kind === 'expense' ? 'Charge' : 'Virement auto'} · le ${r.day}`,
        icon: m.icon,
        color: m.color,
        right: formatMoney(r.amount, d.db.accounts[r.accountId]?.currency ?? d.base, { compact: true }),
        run: () => openModal({ type: 'recurring', id: r.id }),
      })
    }
    return out
  }, [d, color, isDark, privacy, setTheme, setPrivacy])

  const results = useMemo(() => {
    const words = norm(q.trim()).split(/\s+/).filter(Boolean)
    if (!words.length) return items.filter((i) => i.group === 'Actions' || i.group === 'Pages')
    const scored: { item: Item; score: number }[] = []
    for (const item of items) {
      const label = norm(item.label)
      const hay = `${label} ${norm(item.sub ?? '')} ${norm(item.keywords ?? '')} ${norm(item.group)}`
      if (!words.every((w) => hay.includes(w))) continue
      const score = (label.startsWith(words[0]) ? 0 : label.includes(words[0]) ? 1 : 2) + (item.group === 'Actions' ? 0.5 : 0)
      scored.push({ item, score })
    }
    scored.sort((a, b) => a.score - b.score)
    // On garde l'ordre des groupes du premier résultat de chacun
    const groups: string[] = []
    for (const s of scored) if (!groups.includes(s.item.group)) groups.push(s.item.group)
    return groups.flatMap((g) => scored.filter((s) => s.item.group === g).slice(0, 6).map((s) => s.item))
  }, [items, q])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [sel])
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const run = (i: Item | undefined) => {
    if (!i) return
    onClose()
    setTimeout(i.run, 10)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSel((s) => Math.min(results.length - 1, s + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSel((s) => Math.max(0, s - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(results[sel])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  let lastGroup = ''
  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-start justify-center px-3 pt-[9vh] sm:pt-[14vh]">
      <div className="absolute inset-0 bg-[#05060c]/55 backdrop-blur-[3px] anim-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-xl rounded-[24px] bg-surface border border-line shadow-[var(--shadow-pop)] overflow-hidden anim-drop" role="dialog" aria-modal="true" aria-label="Recherche">
        <div className="flex items-center gap-3 px-5 h-[60px] border-b border-line">
          <Search className="size-5 text-muted shrink-0" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Rechercher un compte, un placement, une action…"
            className="flex-1 bg-transparent outline-none text-[16px] text-ink placeholder:text-muted min-w-0"
          />
          <kbd className="hidden sm:inline-flex h-6 items-center rounded-md border border-line-strong px-1.5 font-sans text-[11px] font-semibold text-muted">Échap</kbd>
        </div>
        <div ref={list} className="max-h-[min(60vh,460px)] overflow-y-auto overscroll-contain p-2">
          {results.length === 0 && <div className="px-4 py-10 text-center text-sm text-muted">Rien trouvé pour « {q} »</div>}
          {results.map((it, i) => {
            const head = it.group !== lastGroup ? it.group : null
            lastGroup = it.group
            return (
              <div key={it.id}>
                {head && <div className="px-3 pt-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{head}</div>}
                <button
                  type="button"
                  data-i={i}
                  onMouseMove={() => sel !== i && setSel(i)}
                  onClick={() => run(it)}
                  className={cx('w-full flex items-center gap-3 rounded-xl px-3 h-12 text-left transition-colors', sel === i ? 'bg-surface-3' : '')}
                >
                  <span className="inline-flex size-8 rounded-[10px] items-center justify-center shrink-0" style={{ background: `${it.color}1f`, color: it.color }}>
                    <it.icon className="size-4" strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold text-ink truncate">{it.label}</span>
                    {it.sub && <span className="block text-[12px] text-muted truncate -mt-0.5">{it.sub}</span>}
                  </span>
                  {it.right && <span className={cx('text-[13px] font-semibold text-ink-2 tnum', privacy && 'blurred')}>{it.right}</span>}
                  {sel === i && <CornerDownLeft className="size-4 text-muted shrink-0" />}
                </button>
              </div>
            )
          })}
        </div>
        <div className="hidden sm:flex items-center gap-4 px-5 h-10 border-t border-line text-[11.5px] text-muted bg-surface-2/60">
          <span>
            <kbd className="font-sans font-semibold">↑ ↓</kbd> naviguer
          </span>
          <span>
            <kbd className="font-sans font-semibold">Entrée</kbd> ouvrir
          </span>
          <span className="ml-auto">
            Astuce : <kbd className="font-sans font-semibold">Ctrl K</kbd> depuis n'importe où
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
