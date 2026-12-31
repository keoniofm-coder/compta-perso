import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Inbox, Search, SlidersHorizontal } from 'lucide-react'
import { Donut } from '../components/charts'
import { AccountSelect, TxRow } from '../components/common'
import { PendingCard } from '../components/Pending'
import { Button, Card, CardHeader, EmptyState, Input, Money, MonthPicker, PageHeader, Segmented, cx } from '../components/ui'
import { flowKind, monthlyFlows, useDerived } from '../lib/calc'
import { currentMonth, monthOf, relativeDay } from '../lib/dates'
import { categoryMeta } from '../lib/meta'
import type { Transaction } from '../lib/types'
import { openModal } from '../lib/ui'
import { useAllAccounts } from '../forms/shared'

type KindFilter = 'all' | 'income' | 'expense' | 'transfer'
type ScopeFilter = 'all' | 'perso' | 'pro'

export function Movements() {
  const d = useDerived()
  const accounts = useAllAccounts()
  const [month, setMonth] = useState(currentMonth())
  const [allTime, setAllTime] = useState(false)
  const [kind, setKind] = useState<KindFilter>('all')
  const [scope, setScope] = useState<ScopeFilter>('all')
  const [accountId, setAccountId] = useState('')
  const [q, setQ] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return d.transactions
      .filter((t) => allTime || monthOf(t.date) === month)
      .filter((t) => {
        if (kind === 'all') return true
        return flowKind(d, t) === kind
      })
      .filter((t) => scope === 'all' || t.scope === scope)
      .filter((t) => !accountId || t.accountId === accountId || t.toAccountId === accountId)
      .filter((t) => !ql || `${t.label} ${t.counterparty ?? ''} ${t.note ?? ''} ${categoryMeta(t.category).label}`.toLowerCase().includes(ql))
      .reverse()
  }, [d, month, allTime, kind, scope, accountId, q])

  const flow = useMemo(() => {
    const f = monthlyFlows(d, [month], scope === 'all' ? undefined : scope)[0]
    return f
  }, [d, month, scope])

  const byDay = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const t of list.slice(0, 400)) map.set(t.date, [...(map.get(t.date) ?? []), t])
    return [...map.entries()]
  }, [list])

  const expenseSlices = Object.entries(flow.byCategory).map(([k, v]) => {
    const m = categoryMeta(k)
    return { key: k, label: m.label, value: v, color: m.color }
  })
  const incomeSlices = Object.entries(flow.incomeByCategory).map(([k, v]) => {
    const m = categoryMeta(k)
    return { key: k, label: m.label, value: v, color: m.color }
  })

  const filterCount = (scope !== 'all' ? 1 : 0) + (accountId ? 1 : 0)

  return (
    <div>
      <PageHeader
        eyebrow="Entrées & sorties"
        title="Mouvements"
        subtitle="Salaires, loyers, charges, gros achats, factures clients… (pas les petites dépenses du quotidien)"
        actions={
          <>
            <Button icon={ArrowDownLeft} onClick={() => openModal({ type: 'tx', kind: 'income' })} className="max-sm:!hidden">
              Entrée
            </Button>
            <Button variant="primary" icon={ArrowUpRight} onClick={() => openModal({ type: 'tx', kind: 'expense' })} className="max-sm:!hidden">
              Sortie
            </Button>
          </>
        }
      />

      <PendingCard />

      {/* Période + résumé, dans un seul bloc */}
      <Card className="p-3 sm:p-4 mb-4">
        <div className="flex items-center gap-2">
          {allTime ? (
            <div className="flex-1 font-display text-[16px] font-semibold text-ink px-2">Tous les mouvements</div>
          ) : (
            <MonthPicker value={month} onChange={setMonth} className="flex-1 sm:flex-none justify-between !border-0 !shadow-none !bg-transparent !p-0" />
          )}
          <Button variant={allTime ? 'soft' : 'ghost'} size="sm" onClick={() => setAllTime(!allTime)} className="shrink-0 sm:ml-auto">
            {allTime ? 'Par mois' : 'Tout'}
          </Button>
        </div>
        {!allTime && (
          <div className="grid grid-cols-3 mt-3 rounded-2xl bg-surface-2 border border-line divide-x divide-line">
            {[
              { l: 'Entrées', v: flow.income, c: 'text-pos', k: 'income' as const },
              { l: 'Sorties', v: flow.expense, c: 'text-neg', k: 'expense' as const },
              { l: 'Solde', v: flow.net, c: flow.net >= 0 ? 'text-pos' : 'text-neg', k: 'all' as const },
            ].map((x) => (
              <button
                key={x.l}
                type="button"
                onClick={() => setKind(x.k)}
                className={cx('min-w-0 px-2.5 sm:px-4 py-2.5 sm:py-3 text-left transition-colors first:rounded-l-2xl last:rounded-r-2xl', kind === x.k && x.k !== 'all' && 'bg-surface')}
              >
                <div className="text-[11.5px] sm:text-[12.5px] font-medium text-muted">{x.l}</div>
                <Money
                  value={x.v}
                  currency={d.base}
                  sign={x.k === 'all'}
                  decimals={Math.abs(x.v) >= 100_000 ? 0 : undefined}
                  animate
                  className={cx('block font-display font-bold leading-tight mt-0.5 text-[15px] sm:text-[22px]', x.k === 'all' ? x.c : 'text-ink')}
                />
                {x.k === 'expense' && flow.vieCourante > 0 && (
                  <div className="text-[11px] text-muted truncate">
                    dont <Money value={flow.vieCourante} currency={d.base} decimals={0} /> courantes
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Recherche + filtres */}
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1 min-w-0">
          <Search className="size-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input className="pl-10" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button onClick={() => setShowFilters(!showFilters)} className={cx('h-11 shrink-0', (showFilters || filterCount > 0) && '!border-brand/50 !text-brand-ink')}>
          <SlidersHorizontal className="size-4" />
          <span className="max-sm:hidden">Filtres</span>
          {filterCount > 0 && <span className="inline-flex size-5 items-center justify-center rounded-full bg-brand text-white text-[11px]">{filterCount}</span>}
        </Button>
      </div>
      {showFilters && (
        <Card className="p-4 mb-3 anim-drop space-y-3">
          <Segmented
            size="sm"
            className="w-full"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: 'Perso + pro' },
              { value: 'perso', label: 'Perso' },
              { value: 'pro', label: 'Pro' },
            ]}
          />
          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} placeholder="Tous les comptes" />
            </div>
            {accountId && (
              <Button variant="ghost" className="h-11" onClick={() => setAccountId('')}>
                Tous
              </Button>
            )}
          </div>
        </Card>
      )}
      <div className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 mb-4">
        {(
          [
            { value: 'all', label: 'Tout' },
            { value: 'income', label: 'Entrées' },
            { value: 'expense', label: 'Sorties' },
            { value: 'transfer', label: 'Virements' },
          ] as { value: KindFilter; label: string }[]
        ).map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => setKind(o.value)}
            className={cx(
              'h-8 px-3.5 rounded-full text-[13px] font-semibold border whitespace-nowrap transition-all active:scale-95',
              kind === o.value ? 'bg-ink text-page border-transparent' : 'bg-surface border-line-strong text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 lg:gap-6 items-start">
        <Card className={cx('p-3 sm:p-4', allTime ? 'lg:col-span-3' : 'lg:col-span-2')}>
          {byDay.length === 0 ? (
            <EmptyState icon={Inbox} title="Aucun mouvement" text={allTime ? 'Ajoute ta première entrée ou sortie.' : 'Rien sur cette période avec ces filtres.'} />
          ) : (
            <div className="space-y-4">
              {byDay.map(([date, txs]) => (
                <div key={date}>
                  <div className="sticky top-14 lg:top-16 z-[5] -mx-1 px-4 pt-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted bg-surface/90 backdrop-blur-md rounded-lg">{relativeDay(date)}</div>
                  {txs.map((t) => (
                    <TxRow key={t.id} t={t} contextAccountId={accountId || undefined} />
                  ))}
                </div>
              ))}
              {list.length > 400 && <p className="text-center text-xs text-muted py-2">Affichage limité aux 400 derniers mouvements, affine avec les filtres.</p>}
            </div>
          )}
        </Card>
        {!allTime && (
          <div className="space-y-5 lg:space-y-6">
            <Card className="p-5">
              <CardHeader title="Sorties par catégorie" />
              <Donut slices={expenseSlices} currency={d.base} centerLabel="Sorties" size={150} />
            </Card>
            <Card className="p-5">
              <CardHeader title="Entrées par catégorie" />
              <Donut slices={incomeSlices} currency={d.base} centerLabel="Entrées" size={150} />
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
