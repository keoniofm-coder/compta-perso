import { useMemo, useState } from 'react'
import { Archive, ChevronRight, Plus, Scale, Wallet } from 'lucide-react'
import { MiniSpark, SegmentBar } from '../components/charts'
import { AccountIcon, useAccountColor } from '../components/common'
import { Badge, Button, Card, EmptyState, Money, PageHeader, cx } from '../components/ui'
import { useDerived, type AccountStat } from '../lib/calc'
import { currencyDef, formatPct } from '../lib/currency'
import { addMonths, currentMonth, dateLabel, lastDayOf, today } from '../lib/dates'
import { ACCOUNT_TYPE_ORDER, ACCOUNT_TYPES } from '../lib/meta'
import { openModal } from '../lib/ui'

function AccountRow({ s, spark }: { s: AccountStat; spark: number[] }) {
  const d = useDerived()
  const color = useAccountColor()(s.account)
  const last = s.events[s.events.length - 1]
  const meta: string[] = []
  if (s.account.institution) meta.push(s.account.institution)
  if (last) meta.push(`maj ${dateLabel(last.date, { day: 'numeric', month: 'short' })}`)
  return (
    <a
      href={`#/comptes/${s.account.id}`}
      className={cx('group flex items-center gap-3 rounded-2xl px-3 py-3 -mx-1 hover:bg-surface-2 active:scale-[0.99] transition-all', s.account.archived && 'opacity-60')}
    >
      <AccountIcon account={s.account} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-[14.5px] text-ink truncate">{s.account.name}</span>
          {s.account.scope === 'pro' && <Badge tone="brand" className="!text-[10px] !px-1.5">PRO</Badge>}
          {currencyDef(s.account.currency).crypto && <Badge tone="warn" className="!text-[10px] !px-1.5">{s.account.currency}</Badge>}
        </div>
        <div className="text-[12.5px] text-muted truncate">
          {meta.join(' · ')}
          {s.holdings.length > 0 && ` · ${s.holdings.length} position${s.holdings.length > 1 ? 's' : ''}`}
          {s.account.excludeFromNetWorth && ' · hors patrimoine'}
          {s.account.archived && ' · archivé'}
        </div>
      </div>
      <MiniSpark values={spark} color={color} className="hidden sm:block shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
      <div className="text-right shrink-0 min-w-[6.5rem]">
        <Money value={s.total} currency={s.account.currency} className="font-display text-[16px] font-bold text-ink" />
        {s.account.currency !== d.base && (
          <div className="text-[12px] text-muted">
            ≈ <Money value={s.totalBase} currency={d.base} />
          </div>
        )}
      </div>
      <ChevronRight className="size-4 text-muted shrink-0 transition-transform group-hover:translate-x-0.5" />
    </a>
  )
}

export function Accounts() {
  const d = useDerived()
  const colorOf = useAccountColor()
  const [showArchived, setShowArchived] = useState(false)
  const list = d.accounts.filter((s) => showArchived || !s.account.archived)
  const updateTarget = d.accounts.find((s) => !s.account.archived && s.account.type === 'courant') ?? d.accounts.find((s) => !s.account.archived)
  const archivedCount = d.accounts.filter((s) => s.account.archived).length
  const total = list.filter((s) => !s.account.excludeFromNetWorth).reduce((sum, s) => sum + s.totalBase, 0)

  // Évolution sur 6 mois de chaque compte, pour les mini-courbes
  const sparks = useMemo(() => {
    const end = currentMonth()
    const months = Array.from({ length: 6 }, (_, i) => addMonths(end, i - 5))
    const out = new Map<string, number[]>()
    for (const s of d.accounts) {
      const start = s.account.initialDate.slice(0, 7)
      out.set(
        s.account.id,
        months.filter((m) => m >= start).map((m) => d.accountValueAt(s.account.id, m === end ? today() : lastDayOf(m))),
      )
    }
    return out
  }, [d])

  const groups = ACCOUNT_TYPE_ORDER.map((t) => ({ type: t, items: list.filter((s) => s.account.type === t) })).filter((g) => g.items.length)
  const parts = groups.map((g) => ({
    key: g.type,
    label: ACCOUNT_TYPES[g.type].plural,
    value: g.items.filter((s) => !s.account.excludeFromNetWorth).reduce((sum, s) => sum + s.totalBase, 0),
    color: colorOf({ type: g.type }),
  }))

  return (
    <div>
      <PageHeader
        eyebrow={`${list.length} compte${list.length > 1 ? 's' : ''}`}
        title={<Money value={total} currency={d.base} animate className="num-display" />}
        subtitle={`Total de tes comptes, converti en ${d.base}`}
        actions={
          <>
            {archivedCount > 0 && (
              <Button variant="ghost" size="sm" icon={Archive} onClick={() => setShowArchived(!showArchived)}>
                {showArchived ? 'Masquer' : 'Voir'} les archivés ({archivedCount})
              </Button>
            )}
            {updateTarget && (
              <Button icon={Scale} onClick={() => openModal({ type: 'checkpoint', accountId: updateTarget.account.id })}>
                Mettre à jour un solde
              </Button>
            )}
            <Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'account' })}>
              Nouveau compte
            </Button>
          </>
        }
      />
      {list.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Wallet}
            title="Aucun compte"
            text="Ajoute tes comptes bancaires, livrets, wallets crypto, compte pro…"
            action={
              <Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'account' })}>
                Ajouter un compte
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="p-5 mb-6">
            <SegmentBar parts={parts} className="h-3" />
            <div className="mt-4 flex flex-wrap gap-2">
              {parts.map((p) => (
                <a
                  key={p.key}
                  href={`#/comptes`}
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById(`grp-${p.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                  className="inline-flex items-center gap-2 text-[13px] rounded-full border border-line bg-surface-2 pl-2.5 pr-3 py-1.5 hover:border-line-strong hover:bg-surface transition"
                >
                  <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                  <span className="text-ink-2">{p.label}</span>
                  <Money value={p.value} currency={d.base} compact className="font-semibold text-ink" />
                  <span className="text-muted text-xs">{total ? formatPct(p.value / total, false) : ''}</span>
                </a>
              ))}
            </div>
          </Card>
          <div className="grid lg:grid-cols-2 gap-5 lg:gap-6 items-start">
            {groups.map((g) => {
              const m = ACCOUNT_TYPES[g.type]
              const c = colorOf({ type: g.type })
              const sum = g.items.reduce((s, x) => s + x.totalBase, 0)
              return (
                <Card key={g.type} className="p-4 sm:p-5 scroll-mt-24">
                  <div id={`grp-${g.type}`} className="flex items-center justify-between gap-3 px-1 mb-2 scroll-mt-24">
                    <h2 className="font-semibold text-[16px] text-ink flex items-center gap-2.5">
                      <span className="inline-flex size-7 rounded-lg items-center justify-center" style={{ background: `${c}1c`, color: c }}>
                        <m.icon className="size-4" />
                      </span>
                      {m.plural}
                      <span className="text-muted font-sans font-medium text-[13px]">{g.items.length}</span>
                    </h2>
                    <Money value={sum} currency={d.base} className="text-[14px] font-semibold text-ink-2" />
                  </div>
                  <div className="divide-y divide-line">
                    {g.items.map((s) => (
                      <AccountRow key={s.account.id} s={s} spark={sparks.get(s.account.id) ?? []} />
                    ))}
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
