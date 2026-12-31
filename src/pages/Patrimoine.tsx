import { useMemo, useState } from 'react'
import { ArrowRight, Gem, Landmark, Plus, Receipt, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react'
import { Donut, SegmentBar, TrendArea, useSeriesColor } from '../components/charts'
import { Badge, Button, Card, CardHeader, Delta, EmptyState, Hero, HeroDelta, IconChip, Money, PageHeader, Progress, cx } from '../components/ui'
import { netWorthHistory, useDerived, wealthComposition } from '../lib/calc'
import { formatMoney, formatPct, useRates } from '../lib/currency'
import { dateLabel, monthShortYear, yearsBetween, today } from '../lib/dates'
import { ASSET_CATEGORIES, ASSET_CLASS_ORDER, ASSET_CLASSES, LIABILITY_CATEGORIES } from '../lib/meta'
import { navigate, openModal, useUI } from '../lib/ui'
import { HoldingRow, HoldingTableHeader } from './Investments'

const TOP_POSITIONS = 6

/** Vue d'ensemble des placements, cours en direct : valeur, investi, plus-value, variation du jour. */
function PlacementsOverview() {
  const d = useDerived()
  const col = useSeriesColor()
  const privacy = useUI((s) => s.privacy)
  const refresh = useRates((s) => s.refresh)
  const loading = useRates((s) => s.loading)
  const fetchedAt = useRates((s) => s.fetchedAt)
  const [showAll, setShowAll] = useState(false)

  const list = d.holdings.filter((h) => !h.holding.archived && h.account && !h.account.excludeFromNetWorth).sort((a, b) => b.valueBase - a.valueBase)
  const value = list.reduce((s, h) => s + h.valueBase, 0)
  const cost = list.reduce((s, h) => s + h.costBase, 0)
  const pnl = value - cost
  const live = list.filter((h) => h.priceSource === 'live')
  const daily = list.filter((h) => h.dayDelta != null)
  const dayDelta = daily.reduce((s, h) => s + d.convert(h.dayDelta!, h.holding.currency), 0)
  const dayBase = value - dayDelta
  const share = d.totals.grossAssets > 0 ? value / d.totals.grossAssets : 0
  const parts = ASSET_CLASS_ORDER.map((c) => ({
    key: c,
    label: ASSET_CLASSES[c].label,
    value: list.filter((h) => h.holding.assetClass === c).reduce((s, h) => s + h.valueBase, 0),
    color: col(ASSET_CLASSES[c].series),
  })).filter((p) => p.value > 0)
  const shown = showAll ? list : list.slice(0, TOP_POSITIONS)

  return (
    <Card className="mb-6 overflow-hidden">
      <div className="p-5 sm:px-6 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[16.5px] text-ink flex items-center gap-2"><TrendingUp className="size-4.5 text-violet-500" /> Placements</h2>
          <div className="text-[13px] text-muted mt-0.5 flex items-center gap-1.5">
            {live.length > 0 ? (
              <>
                <span className="relative flex size-2"><span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75 animate-ping" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
                Cours en direct{fetchedAt ? ` · actualisés à ${new Date(fetchedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
              </>
            ) : (
              'Valeurs au dernier cours saisi'
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => void refresh(true)} disabled={loading} className={loading ? '[&_svg]:animate-spin' : ''}>Actualiser</Button>
          <Button size="sm" variant="soft" icon={Plus} onClick={() => openModal({ type: 'holding' })}>Ajouter</Button>
          <Button size="sm" variant="ghost" onClick={() => navigate('/placements')}>Détail <ArrowRight className="size-3.5" /></Button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="px-6 pb-6">
          <EmptyState
            icon={TrendingUp}
            title="Aucun placement"
            text="Ajoute tes actions, ETF, cryptos… Leur valeur au cours du jour est comptée dans ton patrimoine."
            action={<Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'holding' })}>Ajouter un placement</Button>}
          />
        </div>
      ) : (
        <>
          <div className="px-5 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { l: 'Valeur actuelle', v: <Money value={value} currency={d.base} className="text-ink" />, s: `${formatPct(share, false)} de ton patrimoine brut` },
              { l: 'Investi', v: <Money value={cost} currency={d.base} className="text-ink" />, s: 'Prix de revient' },
              {
                l: 'Plus-value latente',
                v: <Money value={pnl} currency={d.base} sign colored />,
                s: cost ? <Delta value={pnl / cost} /> : '—',
              },
              {
                l: 'Aujourd’hui',
                v: daily.length ? <Money value={dayDelta} currency={d.base} sign colored /> : <span className="text-muted">—</span>,
                s: daily.length ? <Delta value={dayBase ? dayDelta / dayBase : 0} /> : 'Relie un cours en direct pour la voir',
              },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-surface-2 border border-line px-4 py-3">
                <div className="text-xs text-muted">{x.l}</div>
                <div className={cx('text-lg font-bold tnum mt-0.5', privacy && 'blurred')}>{x.v}</div>
                <div className="text-[11.5px] text-muted mt-0.5">{x.s}</div>
              </div>
            ))}
          </div>

          {parts.length > 0 && (
            <div className="px-5 sm:px-6 mt-5">
              <SegmentBar parts={parts} />
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px]">
                {parts.map((p) => (
                  <span key={p.key} className="inline-flex items-center gap-1.5 text-ink-2">
                    <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                    {p.label}
                    <b className="text-ink tnum">{formatPct(value ? p.value / value : 0, false)}</b>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5">
            <HoldingTableHeader />
            {shown.map((h) => (
              <HoldingRow key={h.holding.id} h={h} />
            ))}
            {list.length > TOP_POSITIONS && (
              <button type="button" onClick={() => setShowAll(!showAll)} className="w-full border-t border-line py-3 text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:bg-surface-2/70">
                {showAll ? 'Voir moins' : `Voir les ${list.length - TOP_POSITIONS} autres placements`}
              </button>
            )}
          </div>
        </>
      )}
    </Card>
  )
}

export function Patrimoine() {
  const d = useDerived()
  const col = useSeriesColor()
  const privacy = useUI((s) => s.privacy)
  const [range, setRange] = useState<'12' | '24'>('12')
  const history = useMemo(() => netWorthHistory(d, Number(range)), [d, range])
  const first = history[0]?.netWorth ?? 0
  const change = d.totals.netWorth - first

  const assets = Object.values(d.db.assets).sort((a, b) => d.convert(d.assetValue(b), b.currency) - d.convert(d.assetValue(a), a.currency))
  const liabilities = Object.values(d.db.liabilities)

  const slices = wealthComposition(d.totals).map((s) => ({ ...s, color: col(s.series) }))

  return (
    <div>
      <PageHeader
        eyebrow="Patrimoine"
        title="Ce que tu possèdes"
        subtitle="Comptes + placements + biens − dettes"
        actions={
          <>
            <Button icon={Receipt} onClick={() => openModal({ type: 'liability' })}>Dette</Button>
            <Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'asset' })}>Bien</Button>
          </>
        }
      />

      <Hero tone="pink" className="mb-6">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-6 items-center">
          <div>
            <div className="text-[13px] font-semibold hero-muted">Patrimoine net</div>
            <div className={cx('num-display text-[44px] sm:text-[56px] leading-none mt-2', privacy && 'blurred')}>
              <Money value={d.totals.netWorth} currency={d.base} decimals={0} animate />
            </div>
            <div className="mt-3">
              <HeroDelta value={first ? change / Math.abs(first) : 0}>
                <span className={cx('font-semibold text-white/90', privacy && 'blurred')}>{formatMoney(change, d.base, { sign: true, decimals: 0 })}</span> sur {range} mois
              </HeroDelta>
            </div>
            <div className="mt-6 space-y-2.5 text-sm">
              {[
                { l: 'Actifs bruts', v: d.totals.grossAssets },
                { l: 'dont placements', v: d.totals.positions },
                { l: 'dont biens', v: d.totals.assets },
                { l: 'Dettes', v: -d.totals.liabilities },
              ].map((x) => (
                <div key={x.l} className="flex justify-between border-b border-white/10 pb-2">
                  <span className="hero-muted">{x.l}</span>
                  <span className={cx('font-semibold tnum', privacy && 'blurred')}>{formatMoney(x.v, d.base, { decimals: 0 })}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 inline-flex p-1 rounded-xl hero-glass gap-0.5">
              {(['12', '24'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={cx('h-7 px-3 rounded-lg text-[12px] font-semibold transition-all', range === r ? 'bg-white text-[#0d1120] shadow' : 'text-white/70 hover:text-white')}
                >
                  {r} mois
                </button>
              ))}
            </div>
          </div>
          <div className="-mx-2">
            <TrendArea data={history.map((h) => ({ label: monthShortYear(h.month), value: h.netWorth }))} dataKey="value" currency={d.base} white glow="#f9a8d4" height={260} label="Patrimoine net" />
          </div>
        </div>
      </Hero>

      <div className="grid lg:grid-cols-5 gap-5 lg:gap-6 mb-6">
        <Card className="p-5 sm:p-6 lg:col-span-3">
          <CardHeader title="Composition" subtitle="Actifs bruts par catégorie" />
          <Donut slices={slices} currency={d.base} centerLabel="Actifs bruts" centerValue={d.totals.grossAssets} size={190} />
        </Card>
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <CardHeader title="Dettes & crédits" icon={Landmark} action={<Button size="sm" variant="soft" icon={Plus} onClick={() => openModal({ type: 'liability' })}>Ajouter</Button>} />
          {liabilities.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">Aucune dette enregistrée 🎉</p>
          ) : (
            <div className="space-y-4">
              {liabilities.map((l) => {
                const m = LIABILITY_CATEGORIES[l.category]
                const repaid = l.initialAmount ? 1 - l.remaining / l.initialAmount : 0
                const monthsLeft = l.monthlyPayment ? Math.ceil(l.remaining / l.monthlyPayment) : undefined
                return (
                  <button key={l.id} type="button" onClick={() => openModal({ type: 'liability', id: l.id })} className="w-full text-left rounded-xl hover:bg-surface-2 p-2 -m-2">
                    <div className="flex items-center gap-3">
                      <IconChip icon={m.icon} color="#e34948" size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-ink truncate">{l.name}</div>
                        <div className="text-xs text-muted">
                          {l.monthlyPayment ? `${formatMoney(l.monthlyPayment, l.currency)}/mois` : m.label}
                          {monthsLeft ? ` · encore ~${monthsLeft} mois` : ''}
                          {l.rate ? ` · ${l.rate} %` : ''}
                        </div>
                      </div>
                      <Money value={-l.remaining} currency={l.currency} className="text-sm font-semibold text-neg" />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={repaid} color="#10b981" className="flex-1" />
                      <span className="text-[11px] text-muted w-20 text-right">{formatPct(repaid, false)} remboursé</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      <PlacementsOverview />

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-ink flex items-center gap-2"><Gem className="size-4.5 text-pink-500" /> Biens</h2>
        <Money value={d.totals.assets} currency={d.base} className="text-sm font-semibold text-ink-2" />
      </div>
      {assets.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Gem} title="Aucun bien" text="Ajoute ton immobilier, ta voiture, ton matériel informatique ou tes objets de valeur. Astuce : en saisissant un gros achat dans les sorties, coche « Ajouter à mon patrimoine »." action={<Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'asset' })}>Ajouter un bien</Button>} />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {assets.map((a) => {
            const m = ASSET_CATEGORIES[a.category]
            const v = d.assetValue(a)
            const lost = a.purchaseValue ? v / a.purchaseValue - 1 : 0
            const age = yearsBetween(a.purchaseDate, today())
            return (
              <Card key={a.id} className={cx('p-5', a.sold && 'opacity-60')} onClick={() => openModal({ type: 'asset', id: a.id })}>
                <div className="flex items-start gap-3">
                  <IconChip icon={m.icon} color={col('yellow')} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink truncate">{a.name}</div>
                    <div className="text-xs text-muted">{m.label} · acheté {dateLabel(a.purchaseDate, { month: 'short', year: 'numeric' })}</div>
                  </div>
                  {a.scope === 'pro' && <Badge tone="brand">Pro</Badge>}
                </div>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <Money value={v} currency={a.currency} className="text-xl font-bold text-ink" />
                    <div className="text-xs text-muted">sur <Money value={a.purchaseValue} currency={a.currency} /> à l'achat</div>
                  </div>
                  {lost !== 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2">
                      <TrendingDown className="size-3.5" /> {formatPct(lost)}
                    </span>
                  )}
                </div>
                {a.depreciationYears ? (
                  <div className="mt-3">
                    <Progress value={Math.min(1, age / a.depreciationYears)} color={col('yellow')} />
                    <div className="text-[11px] text-muted mt-1">Amorti sur {a.depreciationYears} ans · {formatPct(Math.min(1, age / a.depreciationYears), false)} écoulé</div>
                  </div>
                ) : null}
                {a.sold && <Badge className="mt-3">Vendu</Badge>}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
